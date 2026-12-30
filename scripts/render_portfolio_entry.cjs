// The banner only needs the four WebPs. To regenerate, use Node 22+ with
// Arial or Liberation Sans and fortex66/fortex66.github.io at 120687b7bb11
// in a sibling directory (or set FACTORY_ROOT to that checkout).
// npm install --no-save --package-lock=false sharp@0.35.5 node-gles-webgl2@0.5.2
// node scripts/render_portfolio_entry.cjs
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const {createInspector} = require('./inspection_arms.cjs');

const asset = name => path.join(__dirname, '..', 'assets', name);

function inspection({arms, lenses, target, active, exposure}, gentle, edges) {
  const y = target.y;
  const scan = active * (gentle ? .6 : 1);
  const lamps = gentle ? .10 + .10 * exposure : .08 + .43 * exposure;
  const probes = lenses.map(lens => {
    // The station measures each pair together across the car's centreline.
    const x = lens.x > 400 ? target.x : 800 - target.x;
    return `
    <path d="M${lens.x} ${lens.y} L${x} ${y-8} V${y+8}Z" fill="#5feaff" opacity=".20"/>
    <path d="M${lens.x} ${lens.y} L${x} ${y}" stroke="#89faff" stroke-width="1.6" opacity=".82"/>
    <circle cx="${lens.x}" cy="${lens.y}" r="${17 + 8 * exposure}" fill="url(#beam)"/>
    <circle cx="${x}" cy="${y}" r="13" fill="url(#beam)"/>
    <circle cx="${x}" cy="${y}" r="${2 + 1.5 * exposure}" fill="#ecffff"/>`;
  }).join('');
  return `
  <image width="800" height="460" xlink:href="data:image/png;base64,${arms.toString('base64')}"/>
  <defs>
    <linearGradient id="trail" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/>
      <stop offset=".75" stop-color="white" stop-opacity=".84"/>
      <stop offset="1" stop-color="white"/>
    </linearGradient>
    <mask id="slice" maskUnits="userSpaceOnUse" x="240" y="135" width="320" height="260">
      <rect transform="translate(0 ${y})" x="240" y="-115" width="320" height="115" fill="url(#trail)"/>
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
  <g opacity="${scan}">
    <image width="800" height="460" xlink:href="data:image/png;base64,${edges}" mask="url(#slice)"/>
    <g transform="translate(0 ${y})">
      <ellipse cx="400" rx="212" ry="13" fill="url(#beam)" opacity=".8"/>
      <path stroke="url(#laser)" stroke-width="2.8" d="M219 0H581"/>
    </g>
    ${probes}
  </g>
  <g opacity="${lamps}" fill="url(#beam)">
    <ellipse cx="300" cy="296" rx="65" ry="22"/>
    <ellipse cx="500" cy="296" rx="65" ry="22"/>
    <ellipse cx="400" cy="285" rx="130" ry="12"/>
  </g>`;
}

function banner(mobile, line, effect) {
  const [width, height] = mobile ? [400, 364] : [960, 320];
  const scene = mobile ? 'scale(.5)' : 'translate(380 -7) scale(.725)';
  const shade = mobile ? `<linearGradient id="shade" x2="0" y2="1">
      <stop offset=".38" stop-color="#080f1c" stop-opacity="0"/>
      <stop offset=".51" stop-color="#080f1c" stop-opacity=".3"/>
      <stop offset=".63" stop-color="#080f1c"/>
    </linearGradient>` : `<linearGradient id="shade">
      <stop offset=".40" stop-color="#080f1c"/>
      <stop offset=".45" stop-color="#080f1c" stop-opacity=".73"/>
      <stop offset=".57" stop-color="#080f1c" stop-opacity="0"/>
    </linearGradient>`;
  const mark = mobile ? '' : `
  <g transform="translate(44 54)">
    <path d="M0 0l6-15h6L6 0zm10 0 6-15h6L16 0zm10 0 6-15h6L26 0z" fill="#ffca38"/>
    <text x="44" y="-1" fill="#b8cbde" font-size="16" font-weight="bold" letter-spacing="3">FORTEX66</text>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">The Factory Road — View 3D Portfolio</title>
<desc id="desc">Industrial robots inspect a car on the assembly line. Smart Factory, Robotics and AI.</desc>
<defs>
  <clipPath id="frame"><rect width="${width}" height="${height}" rx="17"/></clipPath>
  ${shade}
  <radialGradient id="vignette" r=".71">
    <stop offset=".4" stop-color="#061222" stop-opacity="0"/>
    <stop offset="1" stop-color="#030c1c" stop-opacity=".76"/>
  </radialGradient>
</defs>
<g clip-path="url(#frame)" font-family="Arial, Helvetica, sans-serif">
  <rect width="100%" height="100%" fill="#080f1c"/>
  <g transform="${scene}">
    <image width="800" height="460" xlink:href="data:image/png;base64,${line}"/>
    ${effect}
    <rect width="800" height="460" fill="url(#vignette)"/>
  </g>
  <rect width="100%" height="100%" fill="url(#shade)"/>${mark}
  <g transform="translate(${mobile ? '200 240' : '43 137'})" text-anchor="${mobile ? 'middle' : 'start'}">
    <text fill="#f6faff" font-weight="bold" font-size="${mobile ? 36 : 46}" letter-spacing="-1.6">The Factory Road</text>
    <text y="${mobile ? 31 : 41}" fill="#bacddd" font-size="${mobile ? 18 : 22}">Smart Factory · Robotics · AI</text>
  </g>
  <g transform="translate(${mobile ? '90 293' : '44 223'})" fill="#07192b">
    <rect width="220" height="51" rx="25.5" fill="#8deaff"/>
    <path d="M26 20l10-5.5L46 20v11l-10 5.5L26 31zM26 20l10 5.5L46 20M36 25.5v11" stroke="#07192b" stroke-width="1.9" stroke-linejoin="round" fill="none"/>
    <text x="58" y="32" font-size="18" font-weight="bold">View 3D Portfolio</text>
  </g>
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="16.5" fill="none" stroke="#819abb" stroke-opacity=".36"/>
</svg>`;
}

async function render(inspector, mobile, gentle, line, edges) {
  const density = mobile ? 144 : 99;
  const width = mobile ? 800 : 1320;
  const height = mobile ? 728 : 440;
  const count = gentle ? 160 : 120;
  const delay = gentle ? 65 : 50;
  const frames = [];
  for (let i = 0; i < count; i++) {
    const pose = await inspector.frame(i / count);
    const svg = banner(mobile, line, inspection(pose, gentle, edges));
    const frame = await sharp(Buffer.from(svg), {density}).ensureAlpha().raw().toBuffer();
    frames.push(frame);
  }
  const name = 'factory-inspection' + (mobile ? '-mobile' : '') + (gentle ? '-gentle' : '') + '.webp';
  const raw = {width, height: height * count, pageHeight: height, channels: 4};
  const output = await sharp(Buffer.concat(frames), {raw})
    .webp({loop: 0, delay: Array(count).fill(delay), quality: 81, effort: 4, mixed: true})
    .toFile(asset(name));
  // The encoder can merge identical frames. Check playback on the saved file.
  const info = await sharp(asset(name)).metadata();
  if (!(info.pages > 1) || info.loop !== 0 ||
      info.delay.reduce((sum, ms) => sum + ms, 0) !== count * delay) {
    throw new Error(`Unexpected animation timing in ${name}`);
  }
  console.log(name, info.pages, 'frames,', output.size, 'bytes');
}

async function main() {
  // Use PNG inside the SVG template so librsvg can decode both passes.
  const line = (await sharp(asset('inspection-line.webp')).png().toBuffer()).toString('base64');
  const edges = (await fs.readFile(asset('inspection-edges.png'))).toString('base64');
  const root = process.env.FACTORY_ROOT || path.resolve(__dirname, '../../fortex66.github.io');
  const inspector = await createInspector(root);
  try {
    for (const mobile of [false, true]) {
      await render(inspector, mobile, false, line, edges);
      await render(inspector, mobile, true, line, edges);
    }
  } finally {
    inspector.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
