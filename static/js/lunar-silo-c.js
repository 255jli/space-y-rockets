async function makeSquadron(rocketGltf, quantity, thisRunId) {
  const template = rocketGltf.scene;
  const size = centerModel(template);
  const longLen = Math.max(size.z, size.y, 0.001);
  const exhaustZ = -Math.max(size.z, 0.001) * 0.52;
  const rocketScale = 0.88 / longLen;
  const count = THREE.MathUtils.clamp(quantity || SQUADRON_COUNT, 1, 10);
  rockets = [];
  for (let i = 0; i < count; i++) {
    if (thisRunId !== runId || disposed || !scene) return;
    const root = new THREE.Group();
    root.add(template.clone(true));
    root.scale.setScalar(rocketScale * (0.88 + (i % 3) * 0.05));
    root.position.copy(HATCH_POSITION);
    root.visible = false;
    scene.add(root);
    const trailCount = (window.__spaceYPerf?.segments?.trail) || 28;
    const trailPos = new Float32Array(trailCount * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({
      color: 0xffaa55, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    trail.visible = false;
    scene.add(trail);
    const engine = new THREE.PointLight(0xff9a40, 0, 2.4, 2);
    engine.position.set(0, 0, exhaustZ);
    root.add(engine);
    const speed = MIN_ROCKET_SPEED + (count > 1 ? i / (count - 1) * 0.36 : 0);
    rockets.push({
      root, trail, trailPos, history: [], engine, modelLength: longLen, exhaustZ,
      delay: FIRST_ROCKET_DELAY + i * 0.14,
      speed, col: (i % 3) - 1, row: Math.floor(i / 3) - 1,
      roll: (Math.random() - 0.5) * 0.3, progress: 0
    });
    if (i % 2 === 1 && i < count - 1) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
}

function makeHatchDust() {
  const n = (window.__spaceYPerf?.segments?.dust) || 550;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 0.25 + Math.random() * 2.0, th = Math.random() * Math.PI * 2, elev = (Math.random() - 0.25) * 0.7;
    const rx = Math.cos(th) * r, ry = Math.sin(th) * r * 0.55;
    pos[i * 3] = HATCH_POSITION.x + HATCH_RIGHT.x * rx + HATCH_UP.x * ry + HATCH_NORMAL.x * elev;
    pos[i * 3 + 1] = HATCH_POSITION.y + HATCH_RIGHT.y * rx + HATCH_UP.y * ry + HATCH_NORMAL.y * elev;
    pos[i * 3 + 2] = HATCH_POSITION.z + HATCH_RIGHT.z * rx + HATCH_UP.z * ry + HATCH_NORMAL.z * elev;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustParticles = new THREE.Points(geo, new THREE.PointsMaterial({
    color: COL.regolith, size: 0.02, transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: true
  }));
  scene.add(dustParticles);
}

function setupRenderer(container) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.00012);
  camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 2000);
  camera.position.copy(ORBIT_CAMERA_POSITION);
  camera.lookAt(ORBIT_CAMERA_TARGET);
  camState.smoothPos = ORBIT_CAMERA_POSITION.clone();
  camState.smoothLook = ORBIT_CAMERA_TARGET.clone();
  camState.fov = 38;
  const isMobile = !!(window.__spaceYPerf?.IS_MOBILE);
  renderer = new THREE.WebGLRenderer({
    canvas: container.querySelector('#globeCanvas'),
    antialias: !isMobile && (window.devicePixelRatio || 1) < 1.5,
    alpha: false, powerPreference: 'high-performance'
  });
  const dprCap = window.__spaceYPerf?.DPR_CAP || 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  if (window.__spaceYPerf?.applyRendererCaps) window.__spaceYPerf.applyRendererCaps(renderer);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight(0xa8b8d8, 0x08060a, 0.28));
  const sun = new THREE.DirectionalLight(0xfff4e6, 3.4);
  sun.position.set(-12, 18, 8);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6a90ff, 0.35);
  rim.position.set(8, -4, -10);
  scene.add(rim);
  makeStars();
}

function setupAudio() {
  launchAudio = new Audio(ASSET_ROOT + '/media/launch/crs34_launch_audio.m4a');
  launchAudio.loop = true; launchAudio.volume = 0.14; launchAudio.preload = 'auto';
  explosionAudio = new Audio(ASSET_ROOT + '/media/launch/DistantExplosion.mp3');
  explosionAudio.volume = 0.38; explosionAudio.preload = 'auto';
}

function stopAudio() {
  [launchAudio, explosionAudio].forEach(a => {
    if (!a) return;
    try { a.pause(); a.currentTime = 0; } catch (_) {}
  });
}

function smoothstep01(v) {
  const x = THREE.MathUtils.clamp(v, 0, 1);
  return x * x * (3 - 2 * x);
}

function dampVec(current, target, lambda, dt) {
  current.lerp(target, 1 - Math.exp(-lambda * dt));
}
