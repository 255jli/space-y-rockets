function makeStars() {
  const n = (window.__spaceYPerf?.segments?.stars) || 2800;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = EARTH_MOON_DISTANCE * (1.45 + Math.random() * 1.8);
    const th = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const ring = Math.sqrt(1 - z * z);
    pos[i * 3] = Math.cos(th) * ring * r;
    pos[i * 3 + 1] = z * r;
    pos[i * 3 + 2] = Math.sin(th) * ring * r - 8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xeef2ff, size: 0.07, sizeAttenuation: true,
    transparent: true, opacity: 0.95, depthWrite: false
  })));
}

function makeEnhancedMoon(moonTexture) {
  const moonSeg = (window.__spaceYPerf?.segments?.moon) || 64;
  moon = new THREE.Mesh(
    new THREE.SphereGeometry(MOON_RADIUS, moonSeg, Math.max(32, (moonSeg * 0.75) | 0)),
    new THREE.MeshStandardMaterial({
      map: moonTexture, color: moonTexture ? 0xffffff : 0x6a6a70, roughness: 0.97, metalness: 0.02
    })
  );
  moon.position.copy(MOON_POSITION);
  scene.add(moon);
  moonDetailLayers = [];
  if (!moonTexture) return;
  const moonDetail = (window.__spaceYPerf?.segments?.moonDetail) || 48;
  [[1.0012, 0.2, 0.17, 0.31, 0.4], [1.0025, 0.14, 0.55, 0.08, -0.7]].forEach((sp, i) => {
    const tex = moonTexture.clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.offset.set(sp[2], sp[3]);
    tex.rotation = sp[4];
    tex.center.set(0.5, 0.5);
    const layer = new THREE.Mesh(
      new THREE.SphereGeometry(MOON_RADIUS * sp[0], moonDetail, 32),
      new THREE.MeshStandardMaterial({
        map: tex, transparent: true, opacity: sp[1], depthWrite: false, roughness: 1,
        polygonOffset: true, polygonOffsetFactor: -1
      })
    );
    layer.position.copy(MOON_POSITION);
    scene.add(layer);
    moonDetailLayers.push(layer);
  });
}

function makeSiloHatch() {
  hatchQuat = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(HATCH_RIGHT, HATCH_UP, HATCH_NORMAL)
  );
  hatchPad = new THREE.Mesh(
    new THREE.PlaneGeometry(HATCH_HALF * 3.2, HATCH_HALF * 3.2),
    armorMat({ color: COL.scorch, roughness: 0.92, metalness: 0.2 })
  );
  hatchPad.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.008);
  hatchPad.quaternion.copy(hatchQuat);
  scene.add(hatchPad);

  hatchFrame = new THREE.Group();
  hatchFrame.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.04);
  hatchFrame.quaternion.copy(hatchQuat);
  const cm = armorMat({ color: COL.armor, roughness: 0.58, metalness: 0.9 });
  const ft = 0.12, outer = HATCH_HALF * 2 + ft * 2.4;
  [[[outer, ft, 0.14], [0, HATCH_HALF + ft * 0.55, 0]],
   [[outer, ft, 0.14], [0, -(HATCH_HALF + ft * 0.55), 0]],
   [[ft, HATCH_HALF * 2, 0.14], [HATCH_HALF + ft * 0.55, 0, 0]],
   [[ft, HATCH_HALF * 2, 0.14], [-(HATCH_HALF + ft * 0.55), 0, 0]]
  ].forEach(p => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(...p[0]), cm);
    e.position.set(...p[1]);
    hatchFrame.add(e);
  });
  scene.add(hatchFrame);

  hatchRing = new THREE.Mesh(
    new THREE.RingGeometry(HATCH_HALF * 1.35, HATCH_HALF * 1.6, 4),
    new THREE.MeshBasicMaterial({ color: COL.frame, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
  );
  hatchRing.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.025);
  hatchRing.quaternion.copy(hatchQuat);
  scene.add(hatchRing);

  const doorMat = armorMat({ color: COL.armor, roughness: 0.58, metalness: 0.86 });
  const doorGeo = new THREE.BoxGeometry(HATCH_HALF * 0.96, HATCH_HALF * 2.0, 0.1);
  hatchDoorLeft = new THREE.Mesh(doorGeo, doorMat.clone());
  hatchDoorRight = new THREE.Mesh(doorGeo, doorMat.clone());
  const hz = hazardMat();
  [hatchDoorLeft, hatchDoorRight].forEach((door, di) => {
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(HATCH_HALF * 0.85, 0.05, 0.04),
        armorMat({ color: 0x2a2d33, roughness: 0.5, metalness: 0.7 })
      );
      rib.position.set(0, (r - 1.5) * 0.35, 0.07);
      door.add(rib);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, HATCH_HALF * 1.95, 0.11), hz);
    strip.position.set(di === 0 ? 0.36 : -0.36, 0, 0.02);
    door.add(strip);
  });

  function placeDoor(door, sideSign) {
    door.quaternion.copy(hatchQuat);
    door.position.copy(HATCH_POSITION)
      .addScaledVector(HATCH_NORMAL, 0.08)
      .addScaledVector(HATCH_RIGHT, sideSign * HATCH_HALF * 0.5);
    scene.add(door);
  }
  placeDoor(hatchDoorLeft, -1);
  placeDoor(hatchDoorRight, 1);

  hatchLights = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: COL.beacon, emissive: COL.beacon, emissiveIntensity: 2.5, roughness: 0.35, metalness: 0.2 })
    );
    const local = new THREE.Vector3(sx * (HATCH_HALF + 0.2), sy * (HATCH_HALF + 0.2), 0.1);
    local.applyQuaternion(hatchQuat);
    beacon.position.copy(HATCH_POSITION).add(local).addScaledVector(HATCH_NORMAL, 0.05);
    scene.add(beacon);
    hatchLights.push(beacon);
    const pl = new THREE.PointLight(COL.beacon, 1.1, 3.2, 2);
    pl.position.copy(beacon.position);
    scene.add(pl);
    hatchLights.push(pl);
  }
  hatchGlow = new THREE.PointLight(0xff7305, 6, 5, 1.5);
  hatchGlow.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, -0.6);
  scene.add(hatchGlow);
}

function placeOrbitalStation(stationGltf) {
  if (stationRoot) {
    scene.remove(stationRoot);
    stationRoot.traverse(child => {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) child.material.forEach(material => material.dispose());
      else child.material?.dispose();
    });
  }

  if (stationGltf) {
    stationRoot = stationGltf.scene.clone(true);
    stationRoot.scale.setScalar(0.006);
    stationRoot.traverse(child => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(m => {
        if (m.color) m.color.setHex(0xd0d4dc);
        if (m.metalness !== undefined) m.metalness = Math.min(0.9, (m.metalness || 0.4) + 0.3);
      });
    });
  } else {
    stationRoot = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.9, 12),
      armorMat({ color: 0xe8eaee, roughness: 0.35, metalness: 0.7 })
    );
    body.rotation.z = Math.PI / 2;
    stationRoot.add(body);
  }
  const orbitNormal = EARTH_APPROACH_NORMAL.clone()
    .addScaledVector(HATCH_RIGHT, 0.7)
    .normalize();
  stationRoot.position.copy(EARTH_POSITION)
    .addScaledVector(orbitNormal, EARTH_RADIUS * 1.12);
  scene.add(stationRoot);
}

function addEarthClouds(cloudTexture) {
  if (!earth || !cloudTexture || earthClouds.length) return;
  const eSeg = (window.__spaceYPerf?.segments?.earth) || 64;
  cloudTexture.wrapS = cloudTexture.wrapT = THREE.RepeatWrapping;
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.015, Math.max(32, eSeg - 16), 40),
    new THREE.MeshLambertMaterial({
      map: cloudTexture, transparent: true, opacity: 0.48, depthWrite: false
    })
  );
  clouds.position.copy(EARTH_POSITION);
  clouds.userData.cloudSpeed = 0.012;
  scene.add(clouds);
  earthClouds.push(clouds);
}

function makeEarth(earthTexture) {
  const eSeg = (window.__spaceYPerf?.segments?.earth) || 64;
  earth = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS, eSeg, 48),
    new THREE.MeshStandardMaterial({ map: earthTexture, roughness: 1 })
  );
  earth.position.copy(EARTH_POSITION);
  scene.add(earth);

  const lat = THREE.MathUtils.degToRad(landingLatitude);
  const lon = THREE.MathUtils.degToRad(landingLongitude);
  landingNormal.set(
    Math.cos(lat) * Math.sin(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.cos(lon)
  ).normalize();
  landingPoint.copy(EARTH_POSITION).addScaledVector(landingNormal, EARTH_RADIUS);
  routeArcRotation.setFromUnitVectors(EARTH_APPROACH_NORMAL, landingNormal);
  const approachDistance = HATCH_POSITION.distanceTo(EARTH_APPROACH_POINT);
  const arcDistance = Math.acos(THREE.MathUtils.clamp(
    EARTH_APPROACH_NORMAL.dot(landingNormal),
    -1,
    1
  )) * EARTH_RADIUS;
  routeApproachProgress = THREE.MathUtils.clamp(
    approachDistance / (approachDistance + arcDistance),
    0.8,
    0.98
  );

  earthAtmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.055, 48, 32),
    new THREE.MeshBasicMaterial({
      color: 0x6ea8ff, transparent: true, opacity: 0.14,
      side: THREE.BackSide, depthWrite: false
    })
  );
  earthAtmosphere.position.copy(EARTH_POSITION);
  scene.add(earthAtmosphere);

  landingMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 12, 8),
    new THREE.MeshBasicMaterial({ color: COL.beacon, toneMapped: false })
  );
  landingMarker.position.copy(landingPoint)
    .addScaledVector(landingNormal, 0.055);
  scene.add(landingMarker);
}

function centerModel(source) {
  source.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source);
  source.position.sub(bounds.getCenter(new THREE.Vector3()));
  source.updateMatrixWorld(true);
  return bounds.getSize(new THREE.Vector3());
}
