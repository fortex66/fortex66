// All distances are in the same station coordinates as the inspection heads.
function createFactory({THREE, kit, scene, z, buildVehicle, buildAuxiliaryArms, armSolver, ramp}) {
  const line = new THREE.Group();
  line.position.z = z;
  scene.add(line);
  const {box, steel, graphite, trim, aluminum, standard} = kit;
  const hazard = standard(0xf5a823, .38, .35);
  const signal = colour => new THREE.MeshBasicMaterial({color:colour,toneMapped:false});
  const lamp = signal(0xc9edff);
  const amber = signal(0xffbf4b);
  const frame = new THREE.Group();
  const cradle = new THREE.Group();
  line.add(frame, cradle);

  // Cross-aisle transfer. Wheels bear on two fixed rails and the shell
  // stays on a rigid four-post hanger all the way across the aisle.
  const bridge = 13.5;
  for (const s of [-1, 1]) {
    const rail = bridge + s * 1.21;
    box(frame, 23,.22,.19,graphite,0,5.91,rail);
    box(frame, 23,.062,.27,steel,0,6.05,rail);
    box(frame, 23,.052,.25,hazard,0,5.79,rail);
    box(frame, .24,7.25,.23,steel,s*7.4,3.625,rail);
    for (let i=-4; i<=4; i++) {
      box(frame,.08,1.82,.09,steel,i*2.52,6.96,rail);
      box(frame,1.52,.045,.12,lamp,i*2.52,5.74,rail);
    }
    box(cradle,5.02,.085,.16,graphite,0,3.40,s*.73);
    for (const e of [-1,1]) {
      const x = e*1.46, depth = s*1.21;
      box(cradle,.86,.26,.32,graphite,x,6.19,depth);
      box(cradle,.72,.16,.44,hazard,x,6.22,depth);
      box(cradle,.39,.22,.29,trim,x,5.67,depth);
      box(cradle,.18,.075,.05,amber,x,5.66,depth-.152);
      box(cradle,.086,2.22,.086,steel,x,4.49,depth);
      box(cradle,.12,.39,.11,hazard,x,3.63,depth);
      box(cradle,.24,.12,.5,trim,x,3.52,s*.71);
    }
    box(cradle,.13,.12,2.61,hazard,s*1.46,3.41,0);
    box(cradle,.17,.09,2.6,steel,s*1.46,6.27,0);
  }
  kit.batchStatic(cradle);
  const shell = buildVehicle(kit).car;
  shell.position.y = 3.6;
  shell.rotation.y = Math.PI / 2;
  cradle.add(shell);
  cradle.position.z = bridge;

  // A second body is being fixtured one bay behind the inspection deck.
  const rear = buildVehicle(kit).car;
  rear.position.set(0,.98,8.6);
  rear.rotation.y = Math.PI;
  line.add(rear);
  box(frame,2.49,.85,4.8,graphite,0,.45,8.6);
  box(frame,2.52,.093,4.82,hazard,0,.915,8.6);
  for (const s of [-1,1]) {
    for (const depth of [5.35,10.6]) {
      const x = s * 4.78;
      box(frame,.125,3.18,.135,steel,x,1.59,depth);
      box(frame,.3,.48,.26,trim,x,2.91,depth);
      box(frame,.22,.055,.28,amber,x,3.04,depth);
      box(frame,.22,.08,.28,lamp,x,2.91,depth);
      box(frame,.41,.35,.31,hazard,x,.19,depth);
    }
    box(frame,.11,.11,5.3,aluminum,s*4.78,2.43,7.98);
    box(frame,.045,.052,5.3,lamp,s*4.77,2.36,7.98);
  }
  kit.batchStatic(frame);

  // A second inspection pair works around the rear corners, independently
  // of the foreground pair. Each wrist must park before the car moves.
  const near = new THREE.Group();
  const far = new THREE.Group();
  line.add(near,far);
  buildAuxiliaryArms(near,kit,10);
  // Station 3 supplies a matched pair of clamps, one pair per end.
  for (let end=0; end<2; end++) buildAuxiliaryArms(far,kit,3);
  const rearHeads = near.children.map((mount,i) => {
    const s = Math.sign(mount.position.x);
    mount.position.set(s * 3.46,0,1.06);
    mount.scale.setScalar(.87);
    const head = mount.getObjectByName('Optical head');
    const solve = armSolver(THREE,mount,head);
    const led = head.getObjectByName('Stereo illuminators').children[0];
    led.material = led.material.clone();
    return (phase, gentle) => {
      const t = phase - i*.05;
      const raise = ramp(t,.01,.205) - ramp(t,.28,.46);
      const sweep = ramp(t,.15,.41);
      const park = ramp(t,.48,.595);
      const h = 1.52 + .99*raise + .32*park + .14*i;
      const depth = 1.65 + sweep*.85 - .76*park;
      solve(new THREE.Vector3(s*(1.89-.28*raise+.63*park),h,depth),
        new THREE.Vector3(s*.89, h-.45, depth-.4));
      led.material.color.set(park>.95?0x193546:gentle?0x5ab4ce:0x8fe2f8);
    };
  });

  // The inner cell continues through dispatch. Alternate the two pairs
  // between their fixtures and the roof aperture on offset cycles.
  const grippers = far.children.map((mount,i) => {
    const s = Math.sign(mount.position.x);
    const depth = i < 2 ? 10.45 : 6.9;
    mount.position.set(s * 3.36,0,depth);
    mount.scale.setScalar(.93);
    const solve = armSolver(THREE,mount,mount.getObjectByName('Locating jaws'));
    const cycle = i<2 ? 1 : 2;
    return t => {
      const a = t*cycle + [.18,.43,.53,.32][i];
      const u = .5 - .5*Math.cos(a*2*Math.PI);
      const lift = Math.sin(Math.PI*u);
      const x = 2.15 - 1.05*u;
      const y = 1.48 + 1.32*u + .49*lift;
      const p = depth + (i<2 ? -1 : 1) * (.37+.42*u);
      solve(new THREE.Vector3(s*x,y,p),new THREE.Vector3(s*(x-.48),y-.72,p));
    };
  });
  function update(t, gentle) {
    cradle.position.x = -4.55 + t*10.2;
    rearHeads.forEach(move => move(t,gentle));
    grippers.forEach(move => move(t));
  }
  return {update, mounts: [...near.children, ...far.children]};
}

module.exports = {createFactory};
