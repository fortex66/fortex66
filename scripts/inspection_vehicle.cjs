// Project two narrow lines onto the visible vehicle surfaces in world space.
// Both the projector origin and its aim come from the inspection robot.
function instrument(material, uniforms) {
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':profile-scan';
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    if (key === 'vehicle') shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Reuse hallFinish's roof intersection for the two pairs of strip lights.
      float stripGap = min(abs(xRoof-1.12),abs(xRoof-2.63));
      float rail = (1.-smoothstep(.016,.148+blur,stripGap))*smoothstep(.3,.8,R.y);
      rail *= .07+.93*smoothstep(.27,.53,abs(mod(roof.y,1.6)-.8));
      vec3 coat = outgoingLight * (.81 + .13 * N.y) + vec3(.36,.41,.46)*rail;
      coat += vec3(.05,.063,.078) * (1.-smoothstep(.05,.42,abs(abs(R.x)-.31)));
      // Project the view ray to the front headrests behind the tinted glass.
      vec3 ray = vHallPoint-cameraPosition;
      float h = smoothstep(1.52,2.11,vHallPoint.y);
      vec2 seat = vHallPoint.xy + ray.xy * mix(.96,.27,h)/max(.2,ray.z);
      vec2 gap = max(abs(vec2(abs(seat.x),seat.y)-vec2(.43,1.706))-vec2(.103,.055),0.);
      float shade = smoothstep(.034,.093,length(gap))*smoothstep(1.485,1.68,seat.y);
      vec3 tint = vec3(.013,.026,.047)*(.38+.42*shade+.9*h);
      tint *= 1.-.42*(1.-smoothstep(.112,.17,abs(seat.x)))*smoothstep(1.99,2.03,seat.y);
      tint += vec3(.37,.46,.53)*rail + vec3(.039,.056,.076)*smoothstep(1.57,2.85,xRoof);
      outgoingLight = mix(coat,tint,glossCoat);
      #include <opaque_fragment>
    `);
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

// A soft contact patch on the shared track, just above the tyre datum.
// It travels under the complete body, including the last visible axle.
function contactPatch(THREE) {
  const pixels = new Uint8Array(64*128*4);
  for (let row=0; row<128; row++) for (let col=0; col<64; col++) {
    const x = Math.abs((col+.5)/32 - 1);
    const y = Math.abs((row+.5)/64 - 1);
    const edge = Math.hypot(Math.max(0,x-.62)/.38, Math.max(0,y-.72)/.28);
    pixels.set([3,9,19,225*(1-THREE.MathUtils.smoothstep(edge,0,1))], (row*64+col)*4);
  }
  const map = new THREE.DataTexture(pixels,64,128);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.65,5.74),material);
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = -.171;
  return shadow;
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
  car.add(contactPatch(THREE));
  const off = new THREE.Color(0x354458), on = new THREE.Color(0xf6fdff);
  const cores = vehicle.gauges.finished[1];
  const centre = cores.a.clone().lerp(cores.b, .5);
  return (probes, lights, offset) => {
    car.position.set(0, .66, z + offset);
    // Index the wheel phase by track position so identical cars match at
    // both ends of the loop. The third car waits behind the feed door.
    vehicle.roll(-offset);
    car.visible = offset > -9.9;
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
