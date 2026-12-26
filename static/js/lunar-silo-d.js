function updateHatch(elapsed) {
  const open = smoothstep01(elapsed / HATCH_OPEN_SECONDS);
  const slide = open * (HATCH_HALF + 0.22);
  hatchDoorLeft.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.07 + open * 0.1).addScaledVector(HATCH_RIGHT, -HATCH_HALF * 0.5 - slide);
  hatchDoorRight.position.copy(HATCH_POSITION).addScaledVector(HATCH_NORMAL, 0.07 + open * 0.1).addScaledVector(HATCH_RIGHT, HATCH_HALF * 0.5 + slide);
  if (hatchRing) { hatchRing.scale.setScalar(1 + open * 0.07); hatchRing.material.opacity = 0.45 - open * 0.2; }
  hatchLights.forEach((obj, i) => {
    if (obj.isLight) obj.intensity = 1.0 + 0.8 * Math.sin(elapsed * 5.5 + i);
    else if (obj.material?.emissiveIntensity !== undefined) obj.material.emissiveIntensity = 2.0 + 1.4 * Math.sin(elapsed * 5.5 + i);
  });
}

function updateSquadron(elapsed) {
  rockets.forEach(rocket => {
    const t = elapsed - HATCH_OPEN_SECONDS - rocket.delay;
    if (t < 0) { rocket.root.visible = false; rocket.trail.visible = false; return; }
    rocket.root.visible = true; rocket.trail.visible = true;
    const progress = THREE.MathUtils.clamp(t * rocket.speed / FLIGHT_SECONDS, 0, 1);
    const travel = smoothstep01(progress);
    const lateral = HATCH_RIGHT.clone().multiplyScalar(rocket.col * 0.4).add(HATCH_UP.clone().multiplyScalar(rocket.row * 0.34));
    const start = HATCH_POSITION.clone().add(lateral).addScaledVector(HATCH_NORMAL, 0.2);
    rocket.root.position.copy(start).addScaledVector(EARTH_DIRECTION, travel * 27).addScaledVector(HATCH_UP, Math.sin(travel * Math.PI) * 0.5);
    const dir = EARTH_DIRECTION.clone().normalize();
    rocket.root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    rocket.root.rotateZ(rocket.roll);
    rocket.history.unshift(rocket.root.position.clone());
    const n = rocket.trailPos.length / 3;
    if (rocket.history.length > n) rocket.history.pop();
    for (let i = 0; i < n; i++) {
      const sample = rocket.history[Math.min(i, rocket.history.length - 1)] || rocket.root.position;
      const back = dir.clone().multiplyScalar(-i * 0.08);
      rocket.trailPos[i * 3] = sample.x + back.x;
      rocket.trailPos[i * 3 + 1] = sample.y + back.y;
      rocket.trailPos[i * 3 + 2] = sample.z + back.z;
    }
    rocket.trail.geometry.attributes.position.needsUpdate = true;
    rocket.trail.material.opacity = 0.12 + (1 - progress) * 0.7;
  });
}

function updateOverlays(elapsed) {
  const whiteout = activeContainer.querySelector('.cinema-whiteout');
  const blackout = activeContainer.querySelector('.cinema-blackout');
  const endCard = activeContainer.querySelector('.cinema-end-card');
  const white = smoothstep01((elapsed - HATCH_OPEN_SECONDS - FLIGHT_SECONDS - 0.12) / 1.3);
  if (whiteout) whiteout.style.opacity = String(white);
  if (white > 0.28 && explosionAudio && !explosionTriggered) {
    explosionTriggered = true;
    explosionAudio.currentTime = 0;
    explosionAudio.play().catch(() => {});
    try { launchAudio?.pause(); } catch (_) {}
  }
  if (blackout) blackout.style.opacity = String(smoothstep01((elapsed - BLACKOUT_START) / 1));
  if (elapsed >= END_CARD_START) endCard?.classList.add('is-visible');
}

function renderFrame() {
  if (disposed || !renderer) return;
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  updateHatch(elapsed);
  updateSquadron(elapsed);
  updateOverlays(elapsed);
  if (earth) earth.rotation.y += delta * 0.012;
  if (earthClouds) earthClouds.rotation.y += delta * 0.016;
  moonDetailLayers.forEach((l, i) => { l.rotation.y += delta * (0.0025 + i * 0.0012); });
  if (stationRoot) stationRoot.position.applyAxisAngle(HATCH_UP, delta * 0.035);
  if (dustParticles) dustParticles.material.opacity = 0.3 + 0.15 * Math.sin(elapsed * 0.8);
  camera.position.copy(ORBIT_CAMERA_POSITION).addScaledVector(HATCH_RIGHT, Math.sin(elapsed * 0.32) * 0.1);
  camera.lookAt(ORBIT_CAMERA_TARGET);
  renderer.render(scene, camera);
  if (elapsed < END_CARD_START + 2.5) animationFrame = requestAnimationFrame(renderFrame);
}

function resize() {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

async function initBackupAnimation(containerId) {
  const thisRunId = ++runId;
  currentRunId = thisRunId;
  disposed = false;
  explosionTriggered = false;
  activeContainer = document.getElementById(containerId);
  if (!activeContainer) throw new Error('Container not found');
  activeContainer.style.display = 'block';
  document.body.style.overflow = 'hidden';
  activeContainer.querySelector('.cinema-end-card')?.classList.remove('is-visible');
  const wo = activeContainer.querySelector('.cinema-whiteout');
  const bo = activeContainer.querySelector('.cinema-blackout');
  if (wo) wo.style.opacity = '0';
  if (bo) bo.style.opacity = '0';
  const quantity = Number(activeContainer.dataset.quantity);
  const safeQuantity = Number.isInteger(quantity) ? THREE.MathUtils.clamp(quantity, 1, 10) : SQUADRON_COUNT;
  setupRenderer(activeContainer);
  const assets = await preload(activeContainer);
  if (thisRunId !== runId) return;
  makeEnhancedMoon(assets.moonTexture);
  makeSiloHatch();
  makeEarth(assets.earthTexture, assets.earthCloudTexture);
  placeOrbitalStation(assets.stationGltf);
  makeSquadron(assets.rocketGltf, safeQuantity);
  makeHatchDust();
  setupAudio();
  activeContainer.querySelector('.cinema-loading')?.classList.remove('is-visible');
  launchAudio?.play().catch(() => {});
  clock = new THREE.Clock();
  resizeHandler = () => resize();
  window.addEventListener('resize', resizeHandler);
  animationFrame = requestAnimationFrame(renderFrame);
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
  scene = camera = moon = stationRoot = earth = earthClouds = dustParticles = null;
  moonDetailLayers = []; hatchLights = []; rockets = [];
  hatchDoorLeft = hatchDoorRight = hatchFrame = hatchPad = hatchRing = null;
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
    const err = c.querySelector('.cinema-loading-error');
    if (err) { err.hidden = false; err.textContent = 'Лунная шахта не загрузилась.'; }
  });
};
window.stopRocketAnimation = stopBackupAnimation;
