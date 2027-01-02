"""Rebuild the profile banner with the portfolio's Inter font and logo.

Install fonttools[woff] and uharfbuzz. Run python scripts/blueprint/render.py
with fortex66.github.io alongside this checkout, or pass its assets directory.
Outputs are self-contained SVG images. No script or web font runs on GitHub.
"""
from io import BytesIO
from math import acos, atan2, cos, degrees, hypot, sin
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PORTFOLIO = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'fortex66.github.io/assets'
ARM = (HERE / 'arm.svg').read_text()
MARK = (PORTFOLIO / 'mark.svg').read_text().split('>', 1)[1].split('</svg>')[0]
PALETTES = {
    'dark': dict(paper='#0b1119', text='#f3f7fb', sub='#b4c4d3', accent='#79e6d4',
                 label='#0a292d', ink='#b5c9df', tool='#7893a9', metal='#172a3b',
                 dot='#658097', tint='#13313b', edge='#273644'),
    'light': dict(paper='#ffffff', text='#102135', sub='#354d62', accent='#006e68',
                  label='#ffffff', ink='#335976', tool='#6d8caa', metal='#e3eff8',
                  dot='#91abc1', tint='#dcf6f1', edge='#cbdce4'),
}

# Shape the caption at the same variable weights as the site, then trace the
# short phrases to keep their layout independent of the visitor's local fonts.
inter = TTFont(PORTFOLIO / 'inter-latin.woff2')
inter.flavor = None
font_bytes = BytesIO()
inter.save(font_bytes)
face = hb.Face(font_bytes.getvalue())


def fmt(v):
    return str(round(v, 2)).removesuffix('.0') if abs(v) >= .005 else '0'


def phrase(words, x, baseline, size, weight, tracking, color, *, center=False):
    font = hb.Font(face)
    font.set_variations({'wght': weight})
    glyphs = inter.getGlyphSet(location={'wght': weight})
    buf = hb.Buffer()
    buf.add_str(words)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    scale = size / face.upem
    extra = tracking * size
    spread = size * .11 if '·' in words else 0
    if center:
        x -= (sum(p.x_advance * scale + extra for p in buf.glyph_positions) + spread * 2) / 2
    body, dot = [], []
    for g, p in zip(buf.glyph_infos, buf.glyph_positions):
        char = words[g.cluster]
        if char == '·':
            x += spread
        pen = SVGPathPen(glyphs, ntos=fmt)
        offset = x + p.x_offset * scale, baseline - p.y_offset * scale
        glyphs[inter.getGlyphName(g.codepoint)].draw(
            TransformPen(pen, (scale, 0, 0, -scale, *offset)))
        (dot if char == '.' else body).append(pen.getCommands())
        x += p.x_advance * scale + extra
        if char == '·':
            x += spread
    path = f'<path fill="var(--{color})" d="{"".join(body)}"/>'
    if dot:
        path += f'<path fill="var(--accent)" d="{"".join(dot)}"/>'
    return f'<!-- {words} -->\n{path}'


def step(t, start, finish):
    v = max(0, min(1, (t - start) / (finish - start)))
    return v * v * (3 - 2 * v)


def pose(t):
    """Solve both arm angles from the tool tip. The jaws stay vertical."""
    def ease(a, b):
        return step(t, a, b)

    x = 248 + 65 * (ease(.24, .56) - ease(.715, .995))
    lift = 22 * (1 - ease(0, .09) + ease(.162, .3) - ease(.5, .615) + ease(.708, .8))
    dx, dy = x - 31 - 111, -45 - lift
    a, b, distance = hypot(40, 70), hypot(100, 25), hypot(dx, dy)
    shoulder = atan2(dy, dx) - acos((distance**2 + a**2 - b**2) / (2 * distance * a))
    ex, ey = 111 + a * cos(shoulder), 100 + a * sin(shoulder)
    elbow = atan2(55 - lift - ey, x - 31 - ex)
    gap = 3.25 - 6 * (ease(.094, .158) - ease(.634, .703))

    # Wait for the part to settle before the jaws open and the rollers run.
    held = .14 <= t <= .682
    if held:
        part = x
    elif t < .14:
        part = 228 + 20 * ease(0, .09)
    else:
        part = 313 + 96 * ease(.71, 1)

    def move(x, y):
        return f'translate({fmt(x)}px,{fmt(y)}px)'

    def rotate(radians):
        return f'rotate({fmt(degrees(radians))}deg)'

    return {
        'first': f'{move(111, 100)} {rotate(shoulder - atan2(-70, 40))} {move(-111, -100)}',
        'second': f'{move(ex, ey)} {rotate(elbow - atan2(25, 100))} {move(-151, -30)}',
        'wrist': move(x - 282, -lift),
        'left': move(-gap, 0),
        'right': move(gap, 0),
        'piece': move(part - 282, -lift if held else 0) + ';opacity:' + fmt(ease(0, .06) - ease(.934, 1))
    }


def animations():
    # Sample the curved trajectory; browsers interpolate between the samples.
    # Use a mid-lift pose for non-animating readers and the first rendered frame.
    start = pose(.391)
    frames = [pose(i / 100) for i in range(101)]
    rules = ['[data-part]{animation:var(--duration) linear calc(var(--duration) * -.391) infinite}']
    for name, initial in start.items():
        rules.append(f'[data-part="{name}"]{{transform:{initial};animation-name:{name}}}')
        rules.append(f'@keyframes {name}{{')
        for i, frame in enumerate(frames):
            value = frame[name]
            if 0 < i < 100 and frames[i - 1][name] == value == frames[i + 1][name]:
                continue
            rules.append(f'{i}%{{transform:{value}}}')
        rules.append('}')
    return '\n'.join(rules)


def palette(theme):
    return ';'.join(f'--{k}:{v}' for k, v in PALETTES[theme].items())


def banner(mobile):
    w, h = (360, 362) if mobile else (960, 296)
    mark_x, mark_y, mark_w = (98.4, 21.9, 22.3) if mobile else (41.47, 43.88, 26.88)
    x, y, width, height, radius = (97.28, 138.56, 165.42, 40.86, 5.47) if mobile else (41.47, 207.48, 180.08, 44.63, 6.24)
    ax, ay, aw = (16.2, 190.94, 327.59) if mobile else (483.36, 45.28, 474.23)
    corner = 9.72 if mobile else 12
    illustration = ARM.split('>', 1)[1].rsplit('</svg>', 1)[0]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc">
<title id="title">AI for Manufacturing — View portfolio</title>
<desc id="desc">Research interests in PLC code verification and virtual commissioning. A robot picks up a part and places it farther along a conveyor.</desc>
<style>
/* The embedding page supplies color-scheme, including GitHub's manual theme. */
:root{{{palette('light')};--duration:6.45s;--wash:.51}}
@media (prefers-color-scheme: dark){{:root{{{palette('dark')};--wash:.56}}}}
@media (prefers-reduced-motion: reduce){{:root{{--duration:15s}}}}
{animations()}
</style>
<defs>
  <radialGradient id="wash" cx=".94" cy=".2" r=".55" gradientTransform="translate(0 .2) scale(1 2.545) translate(0 -.2)">
    <stop stop-color="var(--tint)" stop-opacity="var(--wash)"/>
    <stop offset="1" stop-color="var(--tint)" stop-opacity="0"/>
  </radialGradient>
  <clipPath id="bounds"><rect width="{w}" height="{h}" rx="{corner}"/></clipPath>
</defs>
<g clip-path="url(#bounds)">
  <rect width="{w}" height="{h}" fill="var(--paper)"/>
  <rect width="{w}" height="{h}" fill="url(#wash)"/>
  <g transform="translate({ax} {ay}) scale({aw / 435:.6f}) translate(-11 29)" fill="none">{illustration}</g>
  <g transform="translate({mark_x} {mark_y}) scale({mark_w / 38:.5f})" fill="var(--accent)">{MARK}</g>
  {phrase('Research Interests', 128.97 if mobile else 79.09, 38 if mobile else 63, 15.62 if mobile else 17.76, 530, -.024, 'accent')}
  {phrase('AI for Manufacturing.', 180 if mobile else 39.27, 86.92 if mobile else 133.28, 29.59 if mobile else 41.95, 645, -.056 if mobile else -.059, 'text', center=mobile)}
  {phrase('PLC code verification · Virtual commissioning', 180 if mobile else 41.47, 115.11 if mobile else 169.86, 15.19 if mobile else 19.2, 416, -.026, 'sub', center=mobile)}
  <rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{radius}" fill="var(--accent)"/>
  {phrase('View portfolio', 114.73 if mobile else 60.08, 164.25 if mobile else 235.53, 15.48 if mobile else 16.51, 645, -.018, 'label')}
  <path transform="translate({227.25 if mobile else 183.17} {149.98 if mobile else 219.91}) scale({.75 if mobile else .824})" d="M5.5 18.5 18.5 5.5M6 5.5h12.5V18" fill="none" stroke="var(--label)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
</g>
<rect x=".5" y=".5" width="{w-1}" height="{h-1}" rx="{corner-.5}" stroke="var(--edge)" fill="none"/>
</svg>
'''


if __name__ == '__main__':
    for mobile in (False, True):
        image = banner(mobile)
        ET.fromstring(image)
        variant = '-mobile' if mobile else ''
        target = ROOT / 'assets' / f'blueprint{variant}.svg'
        target.write_text(image, encoding='utf-8')
        print(target.name, target.stat().st_size)
