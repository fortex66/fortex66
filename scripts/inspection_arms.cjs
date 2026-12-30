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

const {createVehicle} = require('./inspection_vehicle.cjs');

// Times, paired wrist positions and surface targets in metres in the bay.
// Leave a small dwell for each exposure. The last waypoint parks both
// heads well clear of the mirrors before the headlights can switch on.
const stops = [
  [0,    .01,  [1.59, 2.31, -.83], [.664, 2.004, -.433]],
  [.124, .151, [1.65, 2.01,-1.34], [.781, 1.804, -.708]],
  [.23,  .24,  [1.58, 1.96,-2.08], [.667, 1.51, -1.424]],
  [.325, .36,  [1.56, 1.47,-2.92], [.661, 1.188,-2.298]],
  [.463, .51,  [1.61, 1.06,-2.85], [.772,  .925,-2.263]],
  [.646, 1,    [2.42, 1.65,-2.24], [1.43, 1.36, -1.65]]
];

function robotController(THREE, mount, i, z) {
  const head = mount.getObjectByName('Optical head');
  const shoulder = mount.getObjectByName('Shoulder');
  const elbow = mount.getObjectByName('Elbow');
  const pivot = shoulder.parent;
  const side = Math.sign(mount.position.x);
  const up = new THREE.Vector3(0,1,0);
  const led = head.getObjectByName('Stereo illuminators').children[0];
  led.material = led.material.clone();
  const lit = new THREE.Color(0xff5034);
  const mirrored = p => new THREE.Vector3(side*p[0], p[1], p[2]);

  return (phase, gentle) => {
    // Offset exposures slightly, like two independently triggered cameras.
    const t = phase - i*.018;
    const b = stops.findIndex((p, k) => k > 0 && t <= p[1]);
    const [,from, start, a] = stops[b-1];
    const [to,until, end, target] = stops[b];
    const u = ramp(t, from, to);
    const wrist = mirrored(start).lerp(mirrored(end), u);
    const mark = mirrored(a).lerp(mirrored(target), u);
    const direction = wrist.clone().sub(mark).normalize();

    // Solve the two rigid links in the local shoulder plane, with the
    // turntable mounted to a stationary plinth and both lenses level.
    head.position.copy(wrist).sub(mount.position).divideScalar(mount.scale.x);
    const {x,y,z:depth} = head.position;
    const run = Math.hypot(x,depth), rise = y - pivot.position.y;
    const d = Math.hypot(run,rise), upper = 1.82, lower = 2.24;
    const angle = Math.atan2(rise,run) + Math.acos((upper*upper+d*d-lower*lower)/(2*upper*d));
    pivot.rotation.y = Math.atan2(-depth,x);
    shoulder.rotation.z = angle;
    elbow.position.set(upper*Math.cos(angle),upper*Math.sin(angle),0);
    elbow.rotation.z = Math.atan2(rise-elbow.position.y,run-elbow.position.x);
    head.quaternion.setFromUnitVectors(up,direction);
    head.rotateY(Math.atan2(direction.x,direction.z));

    const capture = ramp(t,to-.021,to) * (1-ramp(t,to,until+.008));
    const power = (1-ramp(t,.487,.51)) * (gentle ? .54 : .8) * (.86+.32*capture);
    led.material.color.set(0x253b45).lerp(lit,power);
    const eye = head.localToWorld(new THREE.Vector3(0,-.675,0));
    mark.z += z;
    return {eye, target:mark, power};
  };
}

function cycle(t) {
  // A short, local dip to black joins successive vehicles without reversing.
  const fade = 1 - ramp(t, .925, .964) + ramp(t, .964, 1);
  const phase = t >= .964 ? 0 : t;
  return {
    phase, fade,
    lights: ramp(phase, .681, .725),
    travel: .62 * ramp(phase, .749, .914)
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
  const {buildVehicle} = await from('twin/bodywork.js');
  kit.hallFinish = hallFinish;
  kit.box = (parent, w, h, d, material, ...pos) =>
    kit.mesh(parent, new THREE.BoxGeometry(w,h,d), material, ...pos);
  kit.rounded = (parent, w, h, d, material, x, y, z, radius) => {
    const r = Math.min(radius, w/5, h/5, d/3);
    const outline = new THREE.Shape();
    const a = w/2-r, b = h/2-r;
    outline.moveTo(-a,-b-r);
    outline.lineTo(a,-b-r); outline.quadraticCurveTo(a+r,-b-r,a+r,-b);
    outline.lineTo(a+r,b); outline.quadraticCurveTo(a+r,b+r,a,b+r);
    outline.lineTo(-a,b+r); outline.quadraticCurveTo(-a-r,b+r,-a-r,b);
    outline.lineTo(-a-r,-b); outline.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
    const shape = new THREE.ExtrudeGeometry(outline, {depth:d-2*r, bevelThickness:r,
      bevelSize:.5*r, bevelSegments:2, curveSegments:5});
    return kit.mesh(parent, shape.translate(0,0,-d/2+r), material, x,y,z);
  };
  const scene = new THREE.Scene();
  const z = -101.9;
  const vehicle = createVehicle(THREE, buildVehicle, kit, scene, z);
  const pair = new THREE.Group();
  pair.position.z = z;
  scene.add(pair);
  buildAuxiliaryArms(pair, kit, 10);
  const robots = pair.children.map((mount, i) => robotController(THREE, mount, i, z));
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
    async frame(t, gentle) {
      const {phase, fade, lights, travel} = cycle(t);
      const probes = robots.map(position => position(phase, gentle));
      const lamp = vehicle(probes, lights, travel);
      renderer.render(scene, camera);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const assembly = await sharp(pixels, {raw: {width, height, channels: 4}})
        .flip().resize(800, 460).png().toBuffer();
      return {assembly, lights, travel, fade, lamp: project(lamp),
        lenses: probes.map(p => ({...project(p.eye), power: p.power}))};
    },
    close() { gl.destroy(); }
  };
}
module.exports = {createInspector};
