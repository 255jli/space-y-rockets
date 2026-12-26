function makeStars() {
  const n = (window.__spaceYPerf?.segments?.stars)||2200, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 30 + Math.random() * 100, th = Math.random() * Math.PI * 2, z = Math.random() * 2 - 1, ring = Math.sqrt(1 - z * z);
    pos[i * 3] = Math.cos(th) * ring * r;
    pos[i * 3 + 1] = z * r;
    pos[i * 3 + 2] = Math.sin(th) * ring * r - 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8f0ff, size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false })));
}

function makeEnhancedMoon(moonTexture) {
  const moonSeg = (window.__spaceYPerf?.segments?.moon)||64;
  const moonDetail = (window.__spaceYPerf?.segments?.moonDetail)||48;
  moon = new THREE.Mesh(new THREE.SphereGeometry(MOON_RADIUS, moonSeg, Math.max(32, (moonSeg * 0.75)|0)), new THREE.MeshStandardMaterial({
    map: moonTexture, color: moonTexture ? 0xffffff : 0x6a6a70, roughness: 0.97, metalness: 0.02
  }));
  moon.position.copy(MOON_POSITION);
  scene.add(moon);
  moonDetailLayers = [];
  if (!moonTexture) return;
  [[1.0012, 0.22, 0.17, 0.31, 0.4], [1.0025, 0.15, 0.55, 0.08, -0.7], [1.0038, 0.1, 0.33, 0.62, 1.1]].forEach((sp, i) => {
    const tex = moonTexture.clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.offset.set(sp[2], sp[3]);
    tex.rotation = sp[4];
    tex.center.set(0.5, 0.5);
    tex.repeat.set(1.08, 1.06);
    const layer = new THREE.Mesh(new THREE.SphereGeometry(MOON_RADIUS * sp[0], moonDetail, 32), new THREE.MeshStandardMaterial({
      map: tex, transparent: true, opacity: sp[1], depthWrite: false, roughness: 1,
      polygonOffset: true, polygonOffsetFactor: -1
    }));
    layer.position.copy(MOON_POSITION);
    layer.rotation.y = i * 0.12;
    scene.add(layer);
    moonDetailLayers.push(layer);
  });
}

function makeSiloHatch() {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), HATCH_NORMAL);
  hatchPad = new THREE.Mesh(new THREE.PlaneGeometry(HATCH_HALF * 3.2, HATCH_HALF * 3.2), armorMat({ color: COL.scorch, roughness: 0.92, metalness: 0.2 }));
  hatchPad.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.008);
  hatchPad.quaternion.copy(q);
  scene.add(hatchPad);

  hatchFrame = new THREE.Group();
  hatchFrame.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.04);
  hatchFrame.quaternion.copy(q);
  const cm = armorMat({ color: COL.armor, roughness: 0.58, metalness: 0.9 });
  const ft = 0.12, outer = HATCH_HALF * 2 + ft * 2.4;
  [[[outer, ft, 0.14], [0, HATCH_HALF + ft * 0.55, 0]], [[outer, ft, 0.14], [0, -(HATCH_HALF + ft * 0.55), 0]],
   [[ft, HATCH_HALF * 2, 0.14], [HATCH_HALF + ft * 0.55, 0, 0]], [[ft, HATCH_HALF * 2, 0.14], [-(HATCH_HALF + ft * 0.55), 0, 0]]
  ].forEach(p => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(...p[0]), cm);
    e.position.set(...p[1]);
    hatchFrame.add(e);
  });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), armorMat({ color: COL.chip, roughness: 0.28, metalness: 0.95 }));
    chip.position.set(sx * (HATCH_HALF + 0.02), sy * (HATCH_HALF + 0.02), 0.06);
    hatchFrame.add(chip);
  }
  scene.add(hatchFrame);

  hatchRing = new THREE.Mesh(new THREE.RingGeometry(HATCH_HALF * 1.4, HATCH_HALF * 1.65, 4),
    new THREE.MeshBasicMaterial({ color: COL.frame, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  hatchRing.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.025);
  hatchRing.quaternion.copy(q);
  scene.add(hatchRing);

  const doorMat = armorMat({ color: COL.armor, roughness: 0.58, metalness: 0.86 });
  const doorGeo = new THREE.BoxGeometry(HATCH_HALF * 0.98, HATCH_HALF * 2.05, 0.12);
  hatchDoorLeft = new THREE.Mesh(doorGeo, doorMat.clone());
  hatchDoorRight = new THREE.Mesh(doorGeo, doorMat.clone());
  const hz = hazardMat();
  [hatchDoorLeft, hatchDoorRight].forEach((door, di) => {
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(HATCH_HALF * 0.88, 0.06, 0.05), armorMat({ color: 0x2a2d33, roughness: 0.5, metalness: 0.7 }));
      rib.position.set(0, (r - 2) * 0.32, 0.08);
      door.add(rib);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, HATCH_HALF * 2.0, 0.13), hz);
    strip.position.set(di === 0 ? 0.38 : -0.38, 0, 0.02);
    door.add(strip);
  });
  function place(door, side) {
    door.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.07).addScaledVector(HATCH_RIGHT, side * HATCH_HALF * 0.5);
    door.quaternion.copy(q);
    scene.add(door);
  }
  place(hatchDoorLeft, -1);
  place(hatchDoorRight, 1);

  hatchLights = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: COL.beacon, emissive: COL.beacon, emissiveIntensity: 2.8, roughness: 0.35, metalness: 0.2 }));
    const local = new THREE.Vector3(sx * (HATCH_HALF + 0.22), sy * (HATCH_HALF + 0.22), 0.12);
    local.applyQuaternion(q);
    beacon.position.copy(HATCH_POSITION).add(local).addScaledVector(HATCH_NORMAL, 0.06);
    scene.add(beacon);
    hatchLights.push(beacon);
    const pl = new THREE.PointLight(COL.beacon, 1.4, 3.5, 2);
    pl.position.copy(beacon.position);
    scene.add(pl);
    hatchLights.push(pl);
  }
  const siloGlow = new THREE.PointLight(0xff7305, 8, 6, 1.5);
  siloGlow.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, -0.8);
  scene.add(siloGlow);
}

function placeOrbitalStation(stationGltf) {
  if (stationGltf) {
    stationRoot = stationGltf.scene.clone(true);
    stationRoot.scale.setScalar(STATION_SCALE);
    stationRoot.traverse(child => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(m => {
        if (m.color) m.color.setHex(0xd8dce2);
        if (m.metalness !== undefined) m.metalness = Math.min(0.92, (m.metalness || 0.4) + 0.35);
        if (m.roughness !== undefined) m.roughness = Math.max(0.32, Math.min(0.7, m.roughness || 0.5));
      });
    });
    if (window.__spaceYPerf?.shareMaterials) window.__spaceYPerf.shareMaterials(stationRoot);
  } else {
    stationRoot = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 16), armorMat({ color: 0xe8eaee, roughness: 0.35, metalness: 0.7 }));
    body.rotation.z = Math.PI / 2;
    stationRoot.add(body);
  }
  const a = -0.55;
  stationRoot.position.copy(MOON_POSITION)
    .addScaledVector(HATCH_RIGHT, Math.sin(a) * STATION_ORBIT_RADIUS)
    .addScaledVector(HATCH_UP, Math.cos(a) * STATION_ORBIT_RADIUS * 0.32)
    .addScaledVector(HATCH_NORMAL, STATION_ORBIT_RADIUS * 0.58);
  scene.add(stationRoot);
}

function makeEarth(earthTexture, earthCloudTexture) {
  const eSeg = (window.__spaceYPerf?.segments?.earth)||64;
  earth = new THREE.Mesh(new THREE.SphereGeometry(2.25, eSeg, 48), new THREE.MeshStandardMaterial({ map: earthTexture, roughness: 1 }));
  earth.position.copy(EARTH_POSITION);
  scene.add(earth);
  earthClouds = new THREE.Mesh(new THREE.SphereGeometry(2.28, eSeg, 48), new THREE.MeshLambertMaterial({ map: earthCloudTexture, transparent: true, opacity: 0.55, depthWrite: false }));
  earthClouds.position.copy(EARTH_POSITION);
  scene.add(earthClouds);
}

function centerModel(source) {
  source.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source);
  source.position.sub(bounds.getCenter(new THREE.Vector3()));
  source.updateMatrixWorld(true);
  return bounds.getSize(new THREE.Vector3());
}
