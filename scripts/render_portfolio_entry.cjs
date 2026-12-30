// The banner only needs the four WebPs. To regenerate, use Node 22+ with
// Arial or Liberation Sans and fortex66/fortex66.github.io at 120687b7bb11
// in a sibling directory (or set FACTORY_ROOT to that checkout).
// npm install --no-save --package-lock=false sharp@0.35.5 node-gles-webgl2@0.5.2
// node scripts/render_portfolio_entry.cjs
const path = require('node:path');
const sharp = require('sharp');
const {createInspector} = require('./inspection_arms.cjs');

const asset = name => path.join(__dirname, '..', 'assets', name);

// Glare is centred on the projected headlamp cores, even as the car rolls
// towards the camera. Ground contact follows the tyres on the carrier.
function inspection({assembly, reflection, lenses, lamp, lights, travel, fade}, gentle) {
  const magnification = (lamp.x - 400) / 100.64;
  const glow = lights * (gentle ? .63 : 1);
  const lamps = [lamp.x, 800 - lamp.x].map(x => `
    <g transform="translate(${x} ${lamp.y}) scale(${magnification})">
      <ellipse rx="70" ry="48" opacity=".29"/>
      <ellipse rx="42" ry="17" opacity=".64"/>
      <ellipse rx="81" ry="3" opacity=".33"/>
      <ellipse cx="-14" rx="10" ry="10"/><ellipse rx="10" ry="10"/><ellipse cx="14" rx="10" ry="10"/>
    </g>`).join('');
  const sensors = lenses.map(({x, y, power}) => `
    <circle cx="${x}" cy="${y}" r="11" opacity="${power * .66}" fill="url(#sensor)"/>`).join('');
  return `
  <defs>
    <clipPath id="aisles">
      <path d="M0 220H351L165 460H0Z M800 220H449L635 460H800Z"/>
    </clipPath>
    <radialGradient id="contact">
      <stop offset=".46" stop-color="#030913" stop-opacity=".95"/>
      <stop offset="1" stop-color="#020811" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glare">
      <stop stop-color="white"/><stop offset=".34" stop-color="#e3f4ff" stop-opacity=".65"/>
      <stop offset="1" stop-color="#b3dfff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sensor">
      <stop stop-color="#ff714a"/><stop offset="1" stop-color="#ff3517" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#aisles)">
    <image y="220" width="800" height="240" opacity=".41" xlink:href="data:image/png;base64,${reflection.toString('base64')}"/>
    <g fill="url(#contact)" opacity=".82">
      <ellipse cx="78" cy="434" rx="128" ry="38"/>
      <ellipse cx="722" cy="434" rx="128" ry="38"/>
      <ellipse cx="115" cy="334" rx="93" ry="26"/>
      <ellipse cx="685" cy="334" rx="93" ry="26"/>
    </g>
  </g>
  <ellipse cx="400" cy="${358 + 59*travel}" rx="${179*magnification}" ry="42" fill="url(#contact)"/>
  <ellipse cx="400" cy="${369 + 59*travel}" rx="${166*magnification}" ry="23" fill="url(#contact)"/>
  <g fill="url(#glare)" opacity="${glow * .28}">
    <ellipse cx="293" cy="422" rx="89" ry="28"/>
    <ellipse cx="507" cy="422" rx="89" ry="28"/>
  </g>
  <image width="800" height="460" xlink:href="data:image/png;base64,${assembly.toString('base64')}"/>
  ${sensors}
  <g fill="url(#glare)" opacity="${glow}">
    ${lamps}
    <ellipse cx="400" cy="${lamp.y - 11*magnification}" rx="${146*magnification}" ry="13" opacity=".28"/>
  </g>
  <rect width="800" height="460" fill="#070e1b" opacity="${1-fade}"/>`;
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
<desc id="desc">Robots inspect a car while an overhead carrier moves a body shell across the factory. Smart Factory, Robotics and AI.</desc>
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

async function render(inspector, mobile, gentle, line) {
  const density = mobile ? 144 : 99;
  const width = mobile ? 800 : 1320;
  const height = mobile ? 728 : 440;
  const count = 200;
  const delay = gentle ? 70 : 40;
  const frames = [];
  for (let i = 0; i < count; i++) {
    const pose = await inspector.frame(i / count, gentle);
    const svg = banner(mobile, line, inspection(pose, gentle));
    const frame = await sharp(Buffer.from(svg), {density}).ensureAlpha().raw().toBuffer();
    frames.push(frame);
  }
  const name = 'factory-floor' + (mobile ? '-mobile' : '') + (gentle ? '-gentle' : '') + '.webp';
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
  // Use PNG inside the SVG template for the stationary factory background.
  const line = (await sharp(asset('inspection-line.webp')).png().toBuffer()).toString('base64');
  const root = process.env.FACTORY_ROOT || path.resolve(__dirname, '../../fortex66.github.io');
  const inspector = await createInspector(root);
  try {
    for (const mobile of [false, true]) {
      await render(inspector, mobile, false, line);
      await render(inspector, mobile, true, line);
    }
  } finally {
    inspector.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
