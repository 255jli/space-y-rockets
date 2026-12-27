function getFlightPosition(progress, lateral) {
  const approach = THREE.MathUtils.clamp(progress / routeApproachProgress, 0, 1);
  if (progress <= routeApproachProgress) {
    const position = HATCH_POSITION.clone()
      .addScaledVector(HATCH_NORMAL, 0.25)
      .lerp(EARTH_APPROACH_POINT, smoothstep01(approach));
    return position.addScaledVector(lateral, (1 - progress) * 0.7);
  }

  const arcProgress = (progress - routeApproachProgress) /
    (1 - routeApproachProgress);
  const arcRotation = new THREE.Quaternion().slerp(
    routeArcRotation,
    smoothstep01(arcProgress)
  );
  const radial = EARTH_APPROACH_NORMAL.clone()
    .applyQuaternion(arcRotation)
    .normalize();
  const altitude = APPROACH_ALTITUDE * (1 - smoothstep01(arcProgress));
  return EARTH_POSITION.clone()
    .addScaledVector(radial, EARTH_RADIUS + altitude)
    .addScaledVector(lateral, (1 - progress) * 0.7);
}

function updateScenePhase(elapsed) {
  const phase = elapsed < CHASE_START ? 0 : elapsed < APPROACH_START ? 1 : 2;
  if (phase === scenePhase) return;
  scenePhase = phase;

  const showLunarSurface = phase === 0;
  const showEarthApproach = phase === 2;
  if (moon) moon.visible = showLunarSurface;
  moonDetailLayers.forEach(layer => { layer.visible = showLunarSurface; });
  [hatchPad, hatchFrame, hatchDoorLeft, hatchDoorRight, hatchRing,
    hatchGlow, dustParticles].forEach(object => {
    if (object) object.visible = showLunarSurface;
  });
  hatchLights.forEach(object => { object.visible = showLunarSurface; });
  if (earth) earth.visible = showEarthApproach;
  earthClouds.forEach(layer => { layer.visible = showEarthApproach; });
  if (earthAtmosphere) earthAtmosphere.visible = showEarthApproach;
  if (landingMarker) landingMarker.visible = showEarthApproach;
  if (stationRoot) stationRoot.visible = showEarthApproach;
}

function updateHatch(elapsed) {
  if (!hatchDoorLeft || !hatchDoorRight) return;
  const open = smoothstep01(elapsed / HATCH_OPEN_SECONDS);
  const slide = open * (HATCH_HALF + 0.28);
  hatchDoorLeft.position.copy(HATCH_POSITION)
    .addScaledVector(HATCH_NORMAL, 0.08)
    .addScaledVector(HATCH_RIGHT, -HATCH_HALF * 0.5 - slide);
  hatchDoorRight.position.copy(HATCH_POSITION)
    .addScaledVector(HATCH_NORMAL, 0.08)
    .addScaledVector(HATCH_RIGHT, HATCH_HALF * 0.5 + slide);
  if (hatchQuat) {
    hatchDoorLeft.quaternion.copy(hatchQuat);
    hatchDoorRight.quaternion.copy(hatchQuat);
  }
  if (hatchRing) {
    hatchRing.scale.setScalar(1 + open * 0.06);
    hatchRing.material.opacity = 0.4 - open * 0.18;
  }
  hatchLights.forEach((obj, i) => {
    if (obj.isLight) obj.intensity = 0.9 + 0.7 * Math.sin(elapsed * 5 + i);
    else if (obj.material?.emissiveIntensity !== undefined) {
      obj.material.emissiveIntensity = 1.8 + 1.2 * Math.sin(elapsed * 5 + i);
    }
  });
}

function getSlowestRocket() {
  let slow = null;
  rockets.forEach(r => {
    if (!r.root.visible) return;
    if (!slow || r.progress < slow.progress) slow = r;
  });
  return slow;
}

function updateSquadron(elapsed) {
  rockets.forEach(rocket => {
    const t = elapsed - HATCH_OPEN_SECONDS - rocket.delay;
    if (t < 0) {
      rocket.root.visible = false;
      rocket.trail.visible = false;
      rocket.progress = 0;
      return;
    }
    rocket.root.visible = true;
    rocket.trail.visible = true;
    const progress = THREE.MathUtils.clamp(t * rocket.speed / FLIGHT_SECONDS, 0, 1);
    rocket.progress = progress;
    const travel = smoothstep01(progress);
    const lateral = HATCH_RIGHT.clone().multiplyScalar(rocket.col * 0.42)
      .add(HATCH_UP.clone().multiplyScalar(rocket.row * 0.36));
    rocket.root.position.copy(getFlightPosition(travel, lateral));
    const previousPosition = getFlightPosition(Math.max(0, travel - 0.008), lateral);
    const nextPosition = getFlightPosition(Math.min(1, travel + 0.008), lateral);
    const dir = nextPosition.sub(previousPosition).normalize();
    rocket.root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    rocket.root.rotateZ(rocket.roll);
    rocket.history.unshift(rocket.root.position.clone());
    const n = rocket.trailPos.length / 3;
    if (rocket.history.length > n) rocket.history.pop();
    for (let i = 0; i < n; i++) {
      const sample = rocket.history[Math.min(i, rocket.history.length - 1)] || rocket.root.position;
      const back = dir.clone().multiplyScalar(-i * 0.09);
      rocket.trailPos[i * 3] = sample.x + back.x;
      rocket.trailPos[i * 3 + 1] = sample.y + back.y;
      rocket.trailPos[i * 3 + 2] = sample.z + back.z;
    }
    rocket.trail.geometry.attributes.position.needsUpdate = true;
    rocket.trail.material.opacity = 0.1 + (1 - progress) * 0.7;
  });
}

function updateCamera(elapsed, delta) {
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  if (elapsed < CHASE_START) {
    targetPos.copy(ORBIT_CAMERA_POSITION);
    targetLook.copy(ORBIT_CAMERA_TARGET);
    camState.mode = 'orbit';
  } else if (elapsed < APPROACH_START) {
    camState.mode = 'chase';
    const active = rockets.filter(r => r.root.visible);
    const center = new THREE.Vector3();
    if (active.length) {
      active.forEach(r => center.add(r.root.position));
      center.multiplyScalar(1 / active.length);
    } else {
      center.copy(HATCH_POSITION).addScaledVector(EARTH_DIRECTION, 2);
    }
    targetPos.copy(center)
      .addScaledVector(EARTH_DIRECTION, -3.8)
      .addScaledVector(HATCH_UP, 1.2)
      .addScaledVector(HATCH_RIGHT, 0.65);
    targetLook.copy(center).addScaledVector(EARTH_DIRECTION, 4);
  } else {
    camState.mode = 'lock';
    const slow = getSlowestRocket();
    if (slow) {
      const p = slow.root.position;
      const forward = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(slow.root.quaternion)
        .normalize();
      targetPos.copy(p)
        .addScaledVector(forward, -2.4)
        .addScaledVector(HATCH_UP, 0.62)
        .addScaledVector(HATCH_RIGHT, 0.3);
      const lookProgress = smoothstep01(Math.min(1, slow.progress + 0.035));
      targetLook.copy(getFlightPosition(lookProgress, new THREE.Vector3()));
    } else {
      targetPos.copy(landingPoint).addScaledVector(landingNormal, 2.4);
      targetLook.copy(landingPoint);
    }
  }

  const lambda = camState.mode === 'lock' ? 5.2 : camState.mode === 'chase' ? 2.2 : 3.0;
  dampVec(camState.smoothPos, targetPos, lambda, delta);
  dampVec(camState.smoothLook, targetLook, lambda * 1.1, delta);
  camera.position.copy(camState.smoothPos);
  camera.lookAt(camState.smoothLook);
}

function playExplosionsSequentially(count) {
  if (explosionsPlayed >= count) return;
  const playOne = () => {
    if (disposed || explosionsPlayed >= count) return;
    explosionsPlayed += 1;
    if (explosionAudio) {
      try {
        const a = explosionAudio.cloneNode();
        a.volume = 0.32 + Math.random() * 0.12;
        a.play().catch(() => {});
      } catch (_) {
        explosionAudio.currentTime = 0;
        explosionAudio.play().catch(() => {});
      }
    }
    if (explosionsPlayed < count) setTimeout(playOne, 180 + Math.random() * 120);
  };
  playOne();
}

function updateOverlays(elapsed) {
  const whiteout = activeContainer.querySelector('.cinema-whiteout') || activeContainer.querySelector('#cinemaWhiteout');
  const blackout = activeContainer.querySelector('.cinema-blackout') || activeContainer.querySelector('#cinemaBlackout');
  const endCard = activeContainer.querySelector('.cinema-end-card');
  const white = smoothstep01((elapsed - WHITEOUT_START) / 1.1);
  if (whiteout) whiteout.style.opacity = String(white);
  if (white > 0.25 && !explosionTriggered) {
    explosionTriggered = true;
    try { launchAudio?.pause(); } catch (_) {}
    playExplosionsSequentially(rockets.length || SQUADRON_COUNT);
  }
  const black = smoothstep01((elapsed - BLACKOUT_START) / 0.9);
  if (blackout) blackout.style.opacity = String(black);
  if (elapsed >= END_CARD_START) endCard?.classList.add('is-visible');
}

function loadDeferredSceneAssets(thisRunId) {
  const textureLoader = new THREE.TextureLoader();
  loadTexture(
    textureLoader,
    ASSET_ROOT + '/images/earth/earth_clouds_1024.png'
  ).then(texture => {
    if (thisRunId !== runId || disposed || !scene) {
      texture.dispose();
      return;
    }
    addEarthClouds(texture);
  }).catch(error => {
    console.warn('[SpaceY Silo] Cloud texture unavailable', error);
  });

  loadGltf(
    new THREE.GLTFLoader(),
    ASSET_ROOT + '/models/station.glb'
  ).then(stationGltf => {
    if (thisRunId !== runId || disposed || !scene) return;
    placeOrbitalStation(stationGltf);
  }).catch(error => {
    console.warn('[SpaceY Silo] Station model unavailable', error);
  });
}

function renderFrame() {
  if (disposed || !renderer) return;
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  updateScenePhase(elapsed);
  updateHatch(elapsed);
  updateSquadron(elapsed);
  updateCamera(elapsed, delta);
  updateOverlays(elapsed);
  earthClouds.forEach(c => { c.rotation.y += delta * (c.userData.cloudSpeed || 0.012); });
  if (dustParticles) dustParticles.material.opacity = 0.28 + 0.12 * Math.sin(elapsed * 0.7);
  renderer.render(scene, camera);
  if (elapsed < REPLAY_READY + 4) animationFrame = requestAnimationFrame(renderFrame);
}

function resize() {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const dprCap = window.__spaceYPerf?.DPR_CAP || 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

async function initBackupAnimation(containerId) {
  const thisRunId = ++runId;
  currentRunId = thisRunId;
  disposed = false;
  explosionTriggered = false;
  explosionsPlayed = 0;
  activeContainer = document.getElementById(containerId);
  if (!activeContainer) throw new Error('Container not found');
  activeContainer.style.display = 'block';
  document.body.style.overflow = 'hidden';
  activeContainer.querySelector('.cinema-end-card')?.classList.remove('is-visible');
  const wo = activeContainer.querySelector('.cinema-whiteout') || activeContainer.querySelector('#cinemaWhiteout');
  const bo = activeContainer.querySelector('.cinema-blackout') || activeContainer.querySelector('#cinemaBlackout');
  if (wo) wo.style.opacity = '0';
  if (bo) bo.style.opacity = '0';
  const quantity = Number(activeContainer.dataset.quantity);
  const safeQuantity = Number.isInteger(quantity) ? THREE.MathUtils.clamp(quantity, 1, 10) : SQUADRON_COUNT;
  landingLatitude = Number(activeContainer.dataset.latitude);
  landingLongitude = Number(activeContainer.dataset.longitude);
  if (!Number.isFinite(landingLatitude) || landingLatitude < -90 || landingLatitude > 90 ||
      !Number.isFinite(landingLongitude) || landingLongitude < -180 || landingLongitude > 180) {
    throw new Error('Valid landing coordinates are required for the mission');
  }
  scenePhase = -1;
  setupRenderer(activeContainer);
  const assets = await preload(activeContainer);
  if (thisRunId !== runId) return;
  makeEnhancedMoon(assets.moonTexture);
  makeSiloHatch();
  makeEarth(assets.earthTexture);
  placeOrbitalStation(null);
  await makeSquadron(assets.rocketGltf, safeQuantity, thisRunId);
  if (thisRunId !== runId) return;
  makeHatchDust();
  setupAudio();
  setLoading(activeContainer, 100);
  activeContainer.querySelector('.cinema-loading')?.classList.remove('is-visible');
  launchAudio?.play().catch(() => {});
  clock = new THREE.Clock();
  resizeHandler = () => resize();
  window.addEventListener('resize', resizeHandler);
  animationFrame = requestAnimationFrame(renderFrame);
  loadDeferredSceneAssets(thisRunId);
}

function stopBackupAnimation() {
  disposed = true;
  runId += 1;
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  if (resizeHandler) { window.removeEventListener('resize', resizeHandler); resizeHandler = null; }
  stopAudio();
  launchAudio = explosionAudio = null;
  if (renderer) { renderer.dispose(); renderer = null; }
  scene = camera = moon = stationRoot = earth = earthAtmosphere = landingMarker = dustParticles = null;
  earthClouds = []; moonDetailLayers = []; hatchLights = []; rockets = [];
  hatchDoorLeft = hatchDoorRight = hatchFrame = hatchPad = hatchRing = hatchGlow = null;
  hatchQuat = null;
  scenePhase = -1;
  if (activeContainer) { activeContainer.style.display = 'none'; activeContainer = null; }
  document.body.style.overflow = '';
}

window.startRocketAnimation = () => {
  stopBackupAnimation();
  initBackupAnimation('animationContainer').catch(error => {
    console.error('[SpaceY Silo]', error);
    const c = document.getElementById('animationContainer');
    if (!c) return;
    c.querySelector('.cinema-loading')?.classList.add('is-visible');
  });
};
window.stopRocketAnimation = stopBackupAnimation;
