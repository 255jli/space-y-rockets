/**
 * SpaceY silo — cinematic layer (post A–D)
 */
(function () {
  if (typeof THREE === 'undefined') return;

  if (typeof makeStars === 'function') {
    makeStars = function makeStarsCinematic() {
      const span = typeof EARTH_MOON_DISTANCE === 'number' ? EARTH_MOON_DISTANCE : 80;
      const n = (window.__spaceYPerf?.segments?.stars) || 4200;
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = span * (1.5 + Math.random() * 2.2);
        const th = Math.random() * Math.PI * 2;
        const z = Math.random() * 2 - 1;
        const ring = Math.sqrt(Math.max(0, 1 - z * z));
        pos[i * 3] = Math.cos(th) * ring * r;
        pos[i * 3 + 1] = z * r;
        pos[i * 3 + 2] = Math.sin(th) * ring * r;
        const t = Math.random();
        col[i * 3] = 0.88 + t * 0.12;
        col[i * 3 + 1] = 0.90 + t * 0.08;
        col[i * 3 + 2] = 0.95 + t * 0.05;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
        vertexColors: true, size: 0.09, sizeAttenuation: true,
        transparent: true, opacity: 0.92, depthWrite: false
      })));
    };
  }

  if (typeof setupRenderer === 'function') {
    const prevSetup = setupRenderer;
    setupRenderer = function setupRendererCinematic(container) {
      prevSetup(container);
      if (!scene || !renderer) return;
      scene.background = new THREE.Color(0x000000);
      scene.fog = new THREE.FogExp2(0x000000, 0.00012);
      renderer.toneMappingExposure = 1.05;
      if (camera) {
        camera.fov = 38;
        camera.far = 2000;
        camera.updateProjectionMatrix();
        if (camState) camState.fov = 38;
      }
    };
  }

  if (typeof updateCamera === 'function') {
    const prevCam = updateCamera;
    updateCamera = function updateCameraCinematic(elapsed, delta) {
      prevCam(elapsed, delta);
      if (!camera || !camState) return;
      const wantFov = camState.mode === 'orbit' ? 34 : camState.mode === 'chase' ? 42 : 36;
      camState.fov = camState.fov == null ? wantFov
        : camState.fov + (wantFov - camState.fov) * (1 - Math.exp(-2.2 * delta));
      if (Math.abs(camera.fov - camState.fov) > 0.05) {
        camera.fov = camState.fov;
        camera.updateProjectionMatrix();
      }
      if (elapsed > HATCH_OPEN_SECONDS * 0.55 && elapsed < CHASE_START + 1.2) {
        const shake = 0.016 * Math.sin(elapsed * 38)
          * (1 - Math.min(1, (elapsed - HATCH_OPEN_SECONDS) / 3));
        camera.position.x += shake * 0.6;
        camera.position.y += shake * 0.35;
      }
    };
  }

  if (typeof updateSquadron === 'function') {
    const prevSq = updateSquadron;
    updateSquadron = function updateSquadronCinematic(elapsed) {
      prevSq(elapsed);
      if (!rockets) return;
      rockets.forEach(rocket => {
        if (!rocket.root?.visible) {
          if (rocket.engine) rocket.engine.intensity = 0;
          return;
        }
        const p = rocket.progress || 0;
        if (rocket.engine) {
          rocket.engine.intensity = p < 0.92 ? 2.8 + (1 - p) * 3.5 : 0;
        }
        if (rocket.trail?.material) {
          rocket.trail.material.opacity = 0.12 + (1 - p) * 0.78;
          rocket.trail.material.color.setHex(0xffaa55);
        }
      });
    };
  }

  if (typeof makeSquadron === 'function') {
    const prevMk = makeSquadron;
    makeSquadron = async function makeSquadronCinematic(rocketGltf, quantity, thisRunId) {
      await prevMk(rocketGltf, quantity, thisRunId);
      (rockets || []).forEach(rocket => {
        if (rocket.engine || !rocket.root) return;
        const engine = new THREE.PointLight(0xff9a40, 0, 2.4, 2);
        engine.position.set(0, 0, -0.35);
        rocket.root.add(engine);
        rocket.engine = engine;
      });
    };
  }

  function ensureCinemaHud() {
    if (!activeContainer) return null;
    let hud = activeContainer.querySelector('.cinema-mission-hud');
    if (!hud) {
      hud = document.createElement('div');
      hud.className = 'cinema-mission-hud';
      hud.innerHTML = '<p class="cinema-mission-eyebrow"></p><p class="cinema-mission-line"></p>';
      activeContainer.appendChild(hud);
      if (!document.getElementById('cinemaHudStyle')) {
        const st = document.createElement('style');
        st.id = 'cinemaHudStyle';
        st.textContent = [
          '.cinema-mission-hud{position:absolute;left:clamp(1rem,3vw,2.5rem);bottom:clamp(1.4rem,4vh,3rem);z-index:6;pointer-events:none;max-width:min(28rem,70vw);opacity:0;transition:opacity .55s ease}',
          '.cinema-mission-hud.is-on{opacity:1}',
          '.cinema-mission-eyebrow{margin:0 0 .35rem;font:500 11px/1.2 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(240,240,250,.55)}',
          '.cinema-mission-line{margin:0;font:600 clamp(1.1rem,2.4vw,1.65rem)/1.15 Orbitron,Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#f0f0fa;text-shadow:0 0 24px rgba(0,0,0,.85)}',
          '.animation-container::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at center,transparent 42%,rgba(0,0,0,.58) 100%)}'
        ].join('');
        document.head.appendChild(st);
      }
    }
    return hud;
  }

  function updateMissionHud(elapsed) {
    const hud = ensureCinemaHud();
    if (!hud) return;
    const eye = hud.querySelector('.cinema-mission-eyebrow');
    const line = hud.querySelector('.cinema-mission-line');
    let text = 'HATCH SEQUENCE';
    if (elapsed >= WHITEOUT_START) text = 'ENTRY INTERFACE';
    else if (elapsed >= APPROACH_START) text = 'EARTH APPROACH';
    else if (elapsed >= CHASE_START) text = 'TRANS-LUNAR COAST';
    else if (elapsed >= HATCH_OPEN_SECONDS) text = 'IGNITION';
    if (eye) eye.textContent = 'SPACEY // LUNAR SILO';
    if (line) line.textContent = text;
    const show = elapsed < WHITEOUT_START && !mapsOpen;
    hud.classList.toggle('is-on', show);
  }

  if (typeof renderFrame === 'function') {
    const prevRender = renderFrame;
    renderFrame = function renderFrameCinematic() {
      const t = typeof clock !== 'undefined' && clock ? clock.elapsedTime : 0;
      prevRender();
      if (typeof mapsOpen !== 'undefined' && mapsOpen && animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
      try { updateMissionHud(t); } catch (_) {}
    };
  }
})();
