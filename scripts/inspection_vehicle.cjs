// Project two narrow lines onto the visible vehicle surfaces in world space.
// Both the projector origin and its aim come from the inspection robot.
function instrument(material, uniforms) {
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':profile-scan';
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 measuredPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n measuredPoint = (modelMatrix * vec4(transformed, 1.)).xyz;');
    shader.fragmentShader = `
      varying vec3 measuredPoint;
      uniform vec3 lens[2], aim[2];
      uniform vec2 power;
      vec3 illuminate(vec3 rgb, vec3 eye, vec3 target, float intensity) {
        vec3 ray = measuredPoint - eye;
        vec3 axis = normalize(target - eye);
        vec3 across = normalize(cross(axis, vec3(0., 1., 0.)));
        vec3 up = cross(across, axis);
        float range = dot(ray, axis);
        float side = dot(ray, across);
        float d = dot(ray, up) - .31 * sign(eye.x) * side;
        float field = smoothstep(.08,.16,range) * (1.-smoothstep(.14,.30,abs(side)));
        field *= 1. - smoothstep(.30,.75,abs(range-distance(target,eye)));

        float gap = abs(d);
        float aa = clamp(fwidth(d), .001, .016);
        float stripe = 1. - smoothstep(.003, .007 + aa, gap);
        float scatter = exp(-gap * 52.);
        vec3 reflected = rgb + vec3(.39,.02,.01)*scatter;
        vec3 line = vec3(1.,.028,.015) + vec3(.0,.17,.07)*stripe;
        return mix(rgb, mix(reflected, line, stripe), intensity * field);
      }
    ` + shader.fragmentShader.replace('#include <colorspace_fragment>', `
      #include <colorspace_fragment>
      gl_FragColor.rgb *= .94;
      gl_FragColor.rgb = illuminate(gl_FragColor.rgb, lens[0], aim[0], power.x);
      gl_FragColor.rgb = illuminate(gl_FragColor.rgb, lens[1], aim[1], power.y);
    `);
  };
}

function createVehicle(THREE, buildVehicle, kit, scene, z) {
  const vehicle = buildVehicle(kit);
  vehicle.update(10, 1);
  const {car} = vehicle;
  scene.add(car);
  car.rotation.y = Math.PI;
  const vectors = () => ({value: [new THREE.Vector3(), new THREE.Vector3()]});
  const uniforms = {lens: vectors(), aim: vectors(), power: {value: new THREE.Vector2()}};
  const materials = new Set();
  let lamp;
  car.traverse(node => {
    if (!node.isMesh) return;
    materials.add(node.material);
    if (node.parent.name === 'Headlights' && node.material.isMeshBasicMaterial) lamp = node.material;
  });
  for (const material of materials) instrument(material, uniforms);
  const off = new THREE.Color(0x354458), on = new THREE.Color(0xf6fdff);
  const cores = vehicle.gauges.finished[1];
  const centre = cores.a.clone().lerp(cores.b, .5);
  return (probes, lights, travel) => {
    car.position.set(0, .66, z - travel);
    vehicle.roll(travel);
    lamp.color.lerpColors(off, on, lights);
    for (const [i, probe] of probes.entries()) {
      uniforms.lens.value[i].copy(probe.eye);
      uniforms.aim.value[i].copy(probe.target);
      uniforms.power.value.setComponent(i, probe.power);
    }
    return car.localToWorld(centre.clone());
  };
}
module.exports = {createVehicle};
