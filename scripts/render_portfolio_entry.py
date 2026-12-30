"""Build the self-contained GitHub README banners from the portfolio's ROAD scene."""

from base64 import b64encode
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def image(filename):
    # Both passes use the final inspection bay at 7.24 s, with a 41° camera
    # at (0, 2, -6.2) aimed at (0, 1.36, 0) relative to the vehicle carrier.
    path = ASSETS / filename
    mime = path.suffix[1:]
    return f'data:image/{mime};base64,{b64encode(path.read_bytes()).decode("ascii")}'


def inspection():
    # A second pass with the car's visible edges. Move the mask and the
    # light together in the same 800 x 460 coordinate space as the render.
    return f'''
  <style>
    .scan {{ visibility: hidden }}
    @media (prefers-reduced-motion: no-preference) {{
      .scan {{ visibility: visible; animation: exposure 6s infinite }}
      .sweep {{ animation: traverse 6s ease-in-out infinite }}
      .lamps {{ animation: lights 6s infinite }}
    }}
    @keyframes traverse {{
      0% {{ transform: translateY(130px) }}
      68%, 100% {{ transform: translateY(406px) }}
    }}
    @keyframes exposure {{
      0%, 67%, 100% {{ opacity: 0 }}
      8%, 56% {{ opacity: 1 }}
    }}
    @keyframes lights {{
      0%, 57%, 96%, 100% {{ opacity: 0 }}
      70% {{ opacity: .9 }}
    }}
  </style>
  <defs>
    <linearGradient id="trail" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/>
      <stop offset=".75" stop-color="white" stop-opacity=".84"/>
      <stop offset="1" stop-color="white"/>
    </linearGradient>
    <mask id="slice" maskUnits="userSpaceOnUse" x="240" y="135" width="320" height="260">
      <rect class="sweep" x="240" y="-115" width="320" height="115" fill="url(#trail)"/>
    </mask>
    <radialGradient id="beam">
      <stop stop-color="#ceffff"/><stop offset=".24" stop-color="#36f6ff" stop-opacity=".72"/>
      <stop offset="1" stop-color="#00c7ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="laser">
      <stop stop-color="#38ffff" stop-opacity="0"/>
      <stop offset=".16" stop-color="#80ffff"/>
      <stop offset=".5" stop-color="white"/>
      <stop offset=".84" stop-color="#80ffff"/>
      <stop offset="1" stop-color="#38ffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g class="scan">
    <image width="800" height="460" xlink:href="{image('inspection-edges.png')}" mask="url(#slice)"/>
    <g class="sweep">
      <ellipse cx="400" rx="212" ry="13" fill="url(#beam)" opacity=".8"/>
      <path stroke="url(#laser)" stroke-width="2.8" d="M219 0H581"/>
    </g>
    <ellipse cx="246" cy="173" rx="22" ry="22" fill="url(#beam)"/>
    <ellipse cx="554" cy="173" rx="22" ry="22" fill="url(#beam)"/>
  </g>
  <g class="lamps" opacity="0" fill="url(#beam)">
    <ellipse cx="300" cy="296" rx="65" ry="22"/>
    <ellipse cx="500" cy="296" rx="65" ry="22"/>
    <ellipse cx="400" cy="285" rx="130" ry="12"/>
  </g>'''


def banner(mobile, still):
    width, height = (400, 364) if mobile else (960, 320)
    scene = 'scale(.5)' if mobile else 'translate(380 -7) scale(.725)'
    if mobile:
        shade = '''<linearGradient id="shade" x2="0" y2="1">
      <stop offset=".38" stop-color="#080f1c" stop-opacity="0"/>
      <stop offset=".51" stop-color="#080f1c" stop-opacity=".3"/>
      <stop offset=".63" stop-color="#080f1c"/>
    </linearGradient>'''
    else:
        shade = '''<linearGradient id="shade">
      <stop offset=".40" stop-color="#080f1c"/>
      <stop offset=".45" stop-color="#080f1c" stop-opacity=".73"/>
      <stop offset=".57" stop-color="#080f1c" stop-opacity="0"/>
    </linearGradient>'''
    mark = '' if mobile else '''
  <g transform="translate(44 54)">
    <path d="M0 0l6-15h6L6 0zm10 0 6-15h6L16 0zm10 0 6-15h6L26 0z" fill="#ffca38"/>
    <text x="44" y="-1" fill="#b8cbde" font-size="16" font-weight="bold" letter-spacing="3">FORTEX66</text>
  </g>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">
<title id="title">The Factory Road — View 3D Portfolio</title>
<desc id="desc">Industrial robots inspect a car on the assembly line. Smart Factory, Robotics and AI.</desc>
<defs>
  <clipPath id="frame"><rect width="{width}" height="{height}" rx="17"/></clipPath>
  {shade}
  <radialGradient id="vignette" r=".71">
    <stop offset=".4" stop-color="#061222" stop-opacity="0"/>
    <stop offset="1" stop-color="#030c1c" stop-opacity=".76"/>
  </radialGradient>
</defs>
<g clip-path="url(#frame)" font-family="Arial, Helvetica, sans-serif">
  <rect width="100%" height="100%" fill="#080f1c"/>
  <g transform="{scene}">
    <image width="800" height="460" xlink:href="{image('inspection-line.webp')}"/>
    <rect width="800" height="460" fill="url(#vignette)"/>{'' if still else inspection()}
  </g>
  <rect width="100%" height="100%" fill="url(#shade)"/>{mark}
  <g transform="translate({'200 240' if mobile else '43 137'})" text-anchor="{'middle' if mobile else 'start'}">
    <text fill="#f6faff" font-weight="bold" font-size="{36 if mobile else 46}" letter-spacing="-1.6">The Factory Road</text>
    <text y="{31 if mobile else 41}" fill="#bacddd" font-size="{18 if mobile else 22}">Smart Factory · Robotics · AI</text>
  </g>
  <g transform="translate({'90 293' if mobile else '44 223'})" fill="#07192b">
    <rect width="220" height="51" rx="25.5" fill="#8deaff"/>
    <path d="M26 20l10-5.5L46 20v11l-10 5.5L26 31zM26 20l10 5.5L46 20M36 25.5v11" stroke="#07192b" stroke-width="1.9" stroke-linejoin="round" fill="none"/>
    <text x="58" y="32" font-size="18" font-weight="bold">View 3D Portfolio</text>
  </g>
</g>
<rect x=".5" y=".5" width="{width-1}" height="{height-1}" rx="16.5" fill="none" stroke="#819abb" stroke-opacity=".36"/>
</svg>
'''


if __name__ == '__main__':
    for mobile in (False, True):
        for still in (False, True):
            suffix = ('-mobile' if mobile else '') + ('-still' if still else '')
            (ASSETS / f'factory-line{suffix}.svg').write_text(banner(mobile, still), encoding='utf-8')
