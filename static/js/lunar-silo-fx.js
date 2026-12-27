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
        const burning = !!rocket.root?.visible && rocket.progress < 0.92;
        if (!burning) {
          if (rocket.engine) rocket.engine.intensity = 0;
          if (rocket.plume) rocket.plume.visible = false;
          return;
        }
        const p = rocket.progress || 0;
        const flicker = 0.94 + 0.06 * Math.sin(elapsed * 37 + rocket.flamePhase);
        if (rocket.engine) {
          rocket.engine.intensity = (2.1 + (1 - p) * 2.2) * flicker;
        }
        if (rocket.plume) {
          rocket.plume.visible = true;
          rocket.plume.scale.z = 0.96 + 0.08 * Math.sin(elapsed * 23 + rocket.flamePhase);
          rocket.exhaustMaterials?.forEach(layer => {
            layer.material.uniforms.uTime.value = elapsed;
            layer.material.uniforms.uOpacity.value =
              layer.opacity * (1 - p * 0.48) * flicker;
          });
        }
        if (rocket.trail?.material) {
          rocket.trail.material.opacity = 0.06 + (1 - p) * 0.3;
          rocket.trail.material.color.setHex(0xff8a50);
        }
      });
    };
  }

  function createExhaustLayer(modelLength, length, nozzleRadius, tipRadius, color, opacity, phase) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: opacity },
        uColor: { value: new THREE.Color(color) },
        uPhase: { value: phase }
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vFacing;
        void main() {
          vUv = uv;
          vec3 point = position;
          float wave = sin(uTime * 28.0 + uv.y * 47.0 + uv.x * 6.28318) * 0.018;
          point.x += cos(uv.x * 6.28318) * wave * uv.y;
          point.z += sin(uv.x * 6.28318) * wave * uv.y;
          vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
          vec3 viewNormal = normalize(normalMatrix * normal);
          vFacing = abs(dot(viewNormal, normalize(-viewPosition.xyz)));
          gl_Position = projectionMatrix * viewPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uPhase;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying float vFacing;
        void main() {
          float axial = sin(3.14159265 * clamp(vUv.y, 0.0, 1.0));
          float edge = smoothstep(0.015, 0.48, vFacing);
          float flicker = 0.88 + 0.12 * sin(uTime * 34.0 + vUv.y * 61.0 + uPhase);
          float alpha = pow(max(axial, 0.0), 0.7) * edge * uOpacity * flicker;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const geometry = new THREE.CylinderGeometry(
      tipRadius * modelLength,
      nozzleRadius * modelLength,
      length * modelLength,
      16,
      8,
      true
    );
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.z = -length * modelLength * 0.5;
    return { mesh, material, opacity };
  }

  if (typeof makeSquadron === 'function') {
    const prevMk = makeSquadron;
    makeSquadron = async function makeSquadronCinematic(rocketGltf, quantity, thisRunId) {
      await prevMk(rocketGltf, quantity, thisRunId);
      (rockets || []).forEach(rocket => {
        if (rocket.engine || !rocket.root) return;
        const engine = new THREE.PointLight(0xff9a40, 0, 2.4, 2);
        engine.position.set(0, 0, rocket.exhaustZ || -0.35);
        rocket.root.add(engine);
        rocket.engine = engine;
      });
      if (thisRunId !== runId || disposed) return;
      (rockets || []).forEach((rocket, index) => {
        if (!rocket.root || rocket.plume) return;
        rocket.flamePhase = index * 1.73;
        rocket.plume = new THREE.Group();
        rocket.plume.position.z = rocket.exhaustZ || -0.35;
        rocket.root.add(rocket.plume);
        rocket.exhaustMaterials = [
          createExhaustLayer(rocket.modelLength || 1, 1.45, 0.025, 0.3, 0xff542b, 0.32, rocket.flamePhase),
          createExhaustLayer(rocket.modelLength || 1, 0.72, 0.008, 0.055, 0xffe2b4, 0.72, rocket.flamePhase + 2.1)
        ];
        rocket.exhaustMaterials.forEach(layer => rocket.plume.add(layer.mesh));
        rocket.plume.visible = false;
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
