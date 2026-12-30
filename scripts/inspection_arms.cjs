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

const {createFactory} = require('./factory_background.cjs');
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

function armSolver(THREE, mount, head) {
  const shoulder = mount.getObjectByName('Shoulder');
  const elbow = mount.getObjectByName('Elbow');
  const pivot = shoulder.parent;
  const up = new THREE.Vector3(0,1,0);
  return (wrist, mark) => {
    const direction = wrist.clone().sub(mark).normalize();
    // Solve the two rigid links in the local shoulder plane, with the
    // turntable mounted to a stationary plinth and both lenses level.
    head.position.copy(wrist).sub(mount.position).divideScalar(mount.scale.x);
    const {x,y,z:depth} = head.position;
    const run = Math.hypot(x,depth), rise = y - pivot.position.y;
    const d = Math.hypot(run,rise), upper = 1.82, lower = 2.24;
    if (!(d >= Math.abs(upper-lower) && d <= upper+lower)) {
      throw new RangeError(`Unreachable ${head.name} at ${d} m`);
    }
    const angle = Math.atan2(rise,run) + Math.acos((upper*upper+d*d-lower*lower)/(2*upper*d));
    pivot.rotation.y = Math.atan2(-depth,x);
    shoulder.rotation.z = angle;
    elbow.position.set(upper*Math.cos(angle),upper*Math.sin(angle),0);
    elbow.rotation.z = Math.atan2(rise-elbow.position.y,run-elbow.position.x);
    head.quaternion.setFromUnitVectors(up,direction);
    head.rotateY(Math.atan2(direction.x,direction.z));
  };
}

function robotController(THREE, mount, i, z) {
  const side = Math.sign(mount.position.x);
  const head = mount.getObjectByName('Optical head');
  const solve = armSolver(THREE, mount, head);
  const led = head.getObjectByName('Stereo illuminators').children[0];
  led.material = led.material.clone();
  const lit = new THREE.Color(0xff5034);
  const mirrored = p => new THREE.Vector3(side*p[0], p[1], p[2]);

  return ({phase, returnStroke, exposure}, gentle) => {
    // Offset exposures slightly, like two independently triggered cameras.
    const t = phase - i*.018;
    const b = stops.findIndex((p, k) => k > 0 && t <= p[1]);
    const [,from, start, a] = stops[b-1];
    const [to,until, end, target] = stops[b];
    const u = ramp(t, from, to);
    const wrist = mirrored(start).lerp(mirrored(end), u);
    const mark = mirrored(a).lerp(mirrored(target), u);
    if (returnStroke > 0) {
      // Bow around the shoulder axis. A straight path above the pedestal
      // forces the base to spin abruptly as the wrist crosses its centre.
      const arc = 2 * returnStroke * (1-returnStroke);
      wrist.lerp(mirrored(stops[0][2]), returnStroke);
      mark.lerp(mirrored(stops[0][3]), returnStroke);
      const bend = mirrored([-.63,.42,-.88]).multiplyScalar(arc);
      wrist.add(bend);
      mark.add(bend);
    }
    solve(wrist, mark);
    const capture = b === stops.length-1 ? 0 : ramp(t,to-.021,to) * (1-ramp(t,to,until+.008));
    const power = (1-ramp(t,.487,.51)+exposure) * (gentle ? .54 : .8) * (.86+.32*capture);
    led.material.color.set(0x253b45).lerp(lit,power);
    const eye = head.localToWorld(new THREE.Vector3(0,-.675,0));
    mark.z += z;
    return {eye, target:mark, power};
  };
}

const pitch = 8.6;
function cycle(t) {
  // The finished car accelerates out of shot. The queue starts slightly
  // later and eases to a complete stop one station farther down the line.
  const u = Math.max(0, t - .524);
  const accelerationTime = .132;
  const exit = 32 * (u < accelerationTime ? u*u/(2*accelerationTime) : u-accelerationTime/2);
  const advance = pitch * ramp(t,.566,.888);
  return {
    t, phase: Math.min(1, t/.7),
    lights: ramp(t,.473,.513),
    positions: [-exit, pitch-advance, 2*pitch-advance],
    returnStroke: ramp(t,.9,.988),
    exposure: ramp(t,.989,.999)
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
  // Two side lights inside the inspection booth. The reflection travels
  // around the castings and turned edges as each joint rotates.
  const lightHall = paint.onBeforeCompile;
  paint.onBeforeCompile = shader => {
    lightHall(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 sideLight = normalize(vec3(-sign(vHallPoint.x)*.72,.54,-.45));
      float lobe = max(0.,dot(R,sideLight));
      float booth = 1.-smoothstep(-100.,-96.,vHallPoint.z);
      float highlight = .52*pow(lobe,36.)+.16*pow(lobe,6.);
      vec3 edgeLight = vec3(.71,.86,1.)*gloss*(highlight+.22*rim);
      outgoingLight += booth*(edgeLight + .24*base*max(0.,dot(N,sideLight)));
      #include <opaque_fragment>
    `);
  };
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
  const cars = Array.from({length:3}, () => createVehicle(THREE, buildVehicle, kit, scene, z));
  const pair = new THREE.Group();
  pair.position.z = z;
  scene.add(pair);
  buildAuxiliaryArms(pair, kit, 10);
  const robots = pair.children.map((mount, i) => robotController(THREE, mount, i, z));
  const factory = createFactory({THREE, kit, scene, z, pitch, buildVehicle, buildAuxiliaryArms, armSolver, ramp});
  scene.fog = new THREE.FogExp2(0x40516a, .026);
  // Match the open inspection bay in inspection-line.webp. Raise the
  // sightline over the finished roof to show the body on the next jig.
  const aimHeight = 1.72;
  const camera = new THREE.PerspectiveCamera(44.5, 800/460, .16, 196);
  camera.position.set(0, 3.5, z - 7.45);
  camera.lookAt(0, aimHeight, z);
  camera.updateMatrixWorld();
  // Mirror the camera across the floor. Only the lower portion of the
  // image needs a second pass, at half resolution for the brushed finish.
  const mirror = camera.clone();
  mirror.position.y = -camera.position.y;
  mirror.lookAt(0, -aimHeight, z);
  const floor = {width:400, height:120, channels:4};
  const reflected = Buffer.alloc(floor.width * floor.height * floor.channels);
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
  // Keep contact shadows attached to the plinths.
  const bases = [...pair.children, ...factory.mounts].map(mount => {
    const foot = mount.getWorldPosition(new THREE.Vector3());
    const {x,y} = project(foot.clone());
    const radius = 1.24 * mount.scale.x;
    const rx = x - project(foot.clone().setX(foot.x+radius)).x;
    const ry = y - project(foot.clone().setZ(foot.z+radius)).y;
    return {x,y,rx,ry};
  });
  return {
    async frame(t, gentle) {
      const state = cycle(t);
      factory.update(state, gentle);
      const probes = robots.map(position => position(state, gentle));
      const {positions, lights} = state;
      const lamps = cars.map((move,i) => move(probes, i === 0 ? lights : 0, positions[i]));
      // Discard the flare when the lamp has passed below the frame. Its
      // perspective projection would reverse after passing the camera.
      const lamp = positions[0] > -3 ? project(lamps[0]) : null;
      renderer.render(scene, camera);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      renderer.setViewport(0, 0, 400, 230);
      renderer.setScissor(0, 110, floor.width, floor.height);
      renderer.setScissorTest(true);
      renderer.render(scene, mirror);
      gl.readPixels(0, 110, floor.width, floor.height, gl.RGBA, gl.UNSIGNED_BYTE, reflected);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      // WebGL returns rows bottom-up, already in reflection order.
      const [assembly, reflection] = await Promise.all([
        sharp(pixels, {raw: {width, height, channels: 4}}).flip().resize(800, 460).png().toBuffer(),
        sharp(reflected, {raw: floor}).blur(1.7).png().toBuffer()
      ]);
      return {assembly, reflection, lights, lamp, bases,
        lenses: probes.map(p => ({...project(p.eye), power: p.power}))};
    },
    close() { gl.destroy(); }
  };
}
module.exports = {createInspector};
