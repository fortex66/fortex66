"""Generate the GitHub profile banner in wide, narrow and still variants."""
from pathlib import Path

assets = Path(__file__).resolve().parents[1] / 'assets'

# The small inspection robot rides a pair of illuminated conveyor plates.
robot = '''
<ellipse cx="130" cy="202" rx="108" ry="19" fill="#090b24"/>
<path d="M14 163 130 216 246 163v12L130 229 14 175Z" fill="url(#edge)" stroke="#7161db"/>
<path d="M14 163 130 110 246 163 130 216Z" fill="#272461" stroke="#ab92ff"/>
<path d="M20 169 130 220 240 169" fill="none" stroke="#ae72ff" stroke-width="2" filter="url(#glow)"/>
<path d="M23 149 130 199 237 149v10L130 209 23 159Z" fill="url(#edge)" stroke="#5692ff"/>
<path d="M23 149 130 101 237 149 130 199Z" fill="url(#plate)" stroke="#76deff" stroke-width="1.6"/>
<path d="M24 154 130 204 236 154" fill="none" stroke="#56dfff" stroke-width="2" filter="url(#glow)"/>
<path class="flow" d="M24 154 130 204 236 154" fill="none" stroke="#fff" stroke-width="2"/>
<g transform="translate(130 150) scale(1 .43)" fill="none">
  <circle r="68" stroke="#7fbbff" stroke-width="2"/>
  <circle r="76" stroke="#68faff" stroke-dasharray="45 8 6 8" stroke-width="3"/>
  <circle r="57" fill="#0d1c42"/>
</g>
<ellipse cx="127" cy="154" rx="42" ry="12" fill="#020920"/>
<g fill="url(#gold)" stroke="#a85d1a">
  <rect x="98" y="144" width="26" height="15" rx="6"/>
  <rect x="132" y="144" width="26" height="15" rx="6"/>
</g>
<g class="float">
  <rect x="96" y="91" width="69" height="59" rx="28" fill="url(#shell)" stroke="#98bfff"/>
  <rect x="114" y="123" width="29" height="17" rx="6" fill="#233660"/>
  <rect x="122" y="130" width="12" height="3" rx="1.5" fill="#72efff"/>
  <ellipse cx="94" cy="124" rx="10" ry="18" transform="rotate(22 94 124)" fill="url(#shell)"/>
  <g class="wave">
    <circle cx="163" cy="118" r="9" fill="#2e4070"/>
    <path d="M163 115Q182 88 189 100T176 128Q162 131 163 115" fill="url(#shell)"/>
  </g>
  <g transform="rotate(-6 130 77)">
    <path d="M131 42V23" stroke="#788db9" stroke-width="5"/>
    <circle cx="131" cy="21" r="6" fill="#7bfaff" filter="url(#glow)"/>
    <rect x="76" y="34" width="108" height="82" rx="40" fill="url(#shell)" stroke="#b9d8ff"/>
    <path d="M91 52Q111 28 155 43" fill="none" stroke="white" stroke-linecap="round" stroke-width="3"/>
    <rect x="81" y="57" width="91" height="46" rx="21" fill="url(#visor)" stroke="#526a97" stroke-width="3"/>
    <path d="M89 73Q95 60 112 62H146" fill="none" stroke="#6d9cd9" stroke-width="2" stroke-linecap="round"/>
    <g class="eyes" fill="#8effff" filter="url(#glow)">
      <rect x="103" y="71" width="9" height="18" rx="4.5"/>
      <rect x="140" y="71" width="9" height="18" rx="4.5"/>
    </g>
    <ellipse cx="126" cy="101" rx="16" ry="8" fill="#e38a26"/>
    <ellipse cx="126" cy="99" rx="17" ry="7" fill="url(#gold)"/>
    <path d="M117 97Q122 94 130 95" fill="none" stroke="#fff5b1" stroke-width="2" stroke-linecap="round"/>
  </g>
</g>
<g fill="none" stroke="#8cecff" stroke-width="1.6" stroke-linecap="round">
  <path d="M53 68v14M46 75h14M211 117v10M206 122h10"/>
  <path d="M188 40l6-9m2 15 11-5" stroke="#b6a0ff" stroke-width="3"/>
</g>'''

motion = '''
.float{animation:bob 4s ease-in-out infinite}
.eyes{transform-origin:126px 80px;animation:blink 5s infinite}
.wave{transform-origin:164px 117px;animation:wave 6s ease-in-out infinite}
.flow{stroke-dasharray:32 204;animation:stream 3.5s linear infinite}
@keyframes stream{to{stroke-dashoffset:-236}}
@keyframes bob{50%{transform:translateY(-4px)}}
@keyframes blink{0%,70%,74%,100%{transform:scaleY(1)}72%{transform:scaleY(.08)}}
@keyframes wave{0%,60%,80%,100%{transform:rotate(0)}65%,75%{transform:rotate(-32deg)}70%{transform:rotate(4deg)}}
@media(prefers-reduced-motion:reduce){.float,.eyes,.wave,.flow{animation:none}}
'''

def banner(mobile, still):
    width, height = (420, 208) if mobile else (800, 248)
    x, y = (20, 38) if mobile else (42, 49)
    art = 'translate(250 27) scale(.65)' if mobile else 'translate(499 2)'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">
<title id="title">The Factory Road — View 3D Portfolio</title>
<desc id="desc">An inspection robot on an illuminated conveyor. Smart Factory, Robotics and AI.</desc>
<defs>
  <linearGradient id="bg" x2="1" y2=".4"><stop stop-color="#080f21"/><stop offset="1" stop-color="#121637"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#5958ff" stop-opacity=".55"/><stop offset="1" stop-color="#394ed8" stop-opacity="0"/></radialGradient>
  <radialGradient id="shell" cx=".34" cy=".26" r=".75"><stop stop-color="white"/><stop offset=".5" stop-color="#e4f1ff"/><stop offset=".84" stop-color="#9ab4e2"/><stop offset="1" stop-color="#5868ae"/></radialGradient>
  <linearGradient id="visor" x2=".25" y2="1"><stop stop-color="#263964"/><stop offset=".65" stop-color="#030b24"/><stop offset="1" stop-color="#102047"/></linearGradient>
  <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe791"/><stop offset="1" stop-color="#ffac31"/></linearGradient>
  <linearGradient id="plate" x2=".9" y2="1"><stop stop-color="#4c92ff"/><stop offset=".55" stop-color="#172859"/><stop offset="1" stop-color="#4486ff"/></linearGradient>
  <linearGradient id="edge"><stop stop-color="#13163b"/><stop offset=".5" stop-color="#384c99"/><stop offset=".5" stop-color="#0b1232"/><stop offset="1" stop-color="#2d2772"/></linearGradient>
  <pattern id="grid" width="64" height="30" patternUnits="userSpaceOnUse"><path d="M0 0 64 30M0 30 64 0" fill="none" stroke="#8496fc" stroke-opacity=".17"/></pattern>
  <linearGradient id="fade"><stop offset=".26"/><stop offset=".82" stop-color="white"/></linearGradient>
  <mask id="reveal"><rect width="100%" height="100%" fill="url(#fade)"/></mask>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<style>text{{font-family:Arial,Helvetica,sans-serif}}{'.flow{opacity:0}' if still else motion}</style>
<rect width="{width}" height="{height}" rx="16" fill="url(#bg)"/>
<rect width="{width}" height="{height}" rx="16" fill="url(#grid)" mask="url(#reveal)"/>
<g transform="{art}">
  <ellipse cx="130" cy="118" rx="195" ry="158" fill="url(#halo)"/>
{robot}
</g>
<g transform="translate({x} {y})">
  <g transform="translate(0 -15) scale(.46)">
    <path fill="#85ebff" d="M1 12 22 1l21 11-21 11z"/>
    <path fill="#60adff" d="m1 18 21 11 21-11v7L22 36 1 25z"/>
    <path fill="#ac99ff" d="m1 30 21 11 21-11v3L22 44 1 33z"/>
  </g>
  <text x="31" fill="#95eaff" font-size="13" letter-spacing="2" font-weight="600">FORTEX66</text>
  <text y="{48 if mobile else 61}" fill="#f3f8ff" font-size="{28 if mobile else 46}" letter-spacing="-1" font-weight="bold">The Factory Road</text>
  <text y="{78 if mobile else 94}" fill="#c3d2ee" font-size="{15 if mobile else 20}">Smart Factory · Robotics · AI</text>
  <g transform="translate(0 {104 if mobile else 120})">
    <rect width="187" height="44" rx="22" fill="#88e7ff"/>
    <text x="93.5" y="28" font-size="16" text-anchor="middle" font-weight="bold" fill="#061324">View 3D Portfolio</text>
  </g>
</g>
</svg>
'''

if __name__ == '__main__':
    for mobile in (False, True):
        for still in (False, True):
            suffix = ('-mobile' if mobile else '') + ('-still' if still else '')
            (assets / f'portfolio-cyberpunk{suffix}.svg').write_text(banner(mobile, still), encoding='utf-8')
