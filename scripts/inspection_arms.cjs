// Offline only. Render the same articulated optical heads as the portfolio's
// final inspection bay, without loading the website or running code on GitHub.
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {createWebGLRenderingContext} = require('node-gles-webgl2');
const sharp = require('sharp');

const ramp = (t, start, end) => {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
};

// Follow the car from roof to sill, travelling backwards through the station's
// four inspection poses. Hold the wrists still while the cameras expose.
function sample(t) {
  const [index, start, end] = t < .21 ? [3, .015, .18]
    : t < .54 ? [2, .21, .47]
    : t < .725 ? [1, .54, .68]
    : [0, .725, .985];
  const capture = (a, b, c) => ramp(t, a, b) * (1 - ramp(t, b, c));
  return {
    index, move: 1 - ramp(t, start, end),
    exposure: capture(.14,.184,.23) + capture(.435,.49,.55) + capture(.63,.69,.73),
    active: 1 - ramp(t,.68,.74) + ramp(t,.94,1)
  };
}

async function createInspector(root) {
  const from = file => import(pathToFileURL(path.join(root, file)).href);
  const THREE = await from('vendor/three.module.min.js');
  const {buildAuxiliaryArms} = await from('twin/line-arms.js');
  const {studioPaint, hallFinish} = await from('twin/lighting.js');
  const {batchEnamel, batchStatic} = await from('twin/batch.js');
  const standard = studioPaint();
  const paint = hallFinish(standard(0xffffff,.35,.32).clone());
  paint.vertexColors = true;
  const kit = {
    standard, batchStatic,
    batchEnamel: (group, cast) => batchEnamel(group, paint, cast),
    geom: (_, make) => make(),
    mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x,y,z);
      parent.add(m);
      return m;
    },
    steel: standard(0xaebcc6,.9,.26), aluminum: standard(0xc5d1d8,.75,.32),
    black: standard(0x0a121b,.3,.65), graphite: standard(0x25313c,.7,.38),
    trim: standard(0x152133,.31,.42)
  };
  const scene = new THREE.Scene();
  const pair = new THREE.Group();
  const inspect = buildAuxiliaryArms(pair, kit, 10);
  const heads = pair.children.map(arm => arm.getObjectByName('Optical head'));
  // Match the camera and the world-space reflections of inspection-line.webp.
  const z = -101.9;
  pair.position.z = z;
  scene.add(pair);
  scene.fog = new THREE.FogExp2(0x40516a, .009);
  const camera = new THREE.PerspectiveCamera(41, 800/460, .16, 196);
  camera.position.set(0, 2, z - 6.2);
  camera.lookAt(0, 1.36, z);
  const width = 1600, height = 920;
  const gl = createWebGLRenderingContext({width, height, majorVersion: 3});
  const canvas = {width, height, style: {}, addEventListener() {}, removeEventListener() {}};
  gl.canvas = canvas;
  const renderer = new THREE.WebGLRenderer({canvas, context: gl, alpha: true});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  const pixels = Buffer.alloc(width * height * 4);
  function project(p) {
    p.project(camera);
    return {x: (1 + p.x) * 400, y: (1 - p.y) * 230};
  }
  return {
    async frame(t) {
      const {index, move, active, exposure} = sample(t);
      inspect(0, 0, 0, {index, move, intensity: active * (.36 + .64 * exposure)});
      renderer.render(scene, camera);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const arms = await sharp(pixels, {raw: {width, height, channels: 4}})
        .flip().resize(800, 460).png().toBuffer();
      const lenses = heads.map(head => project(head.localToWorld(new THREE.Vector3(0,-.675,0))));
      const target = project(pair.localToWorld(pair.userData.view.target.clone()));
      return {arms, lenses, target, active, exposure};
    },
    close() { gl.destroy(); }
  };
}
module.exports = {createInspector};
