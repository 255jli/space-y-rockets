/**
 * SpaceY — scale FX for the backup lunar station scene.
 * Polyhaven CDN PBR (CC0) + microscopic ice/dust particles.
 */
(function () {
  const POLYHAVEN = {
    hullDiff: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_diff_1k.jpg',
    hullRough: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_rough_1k.jpg',
    hullNor: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_nor_gl_1k.jpg',
    hullMetal: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_metal_1k.jpg',
    hullAO: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate/metal_plate_ao_1k.jpg',
    darkDiff: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_diff_1k.jpg',
    darkRough: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_rough_1k.jpg',
    darkNor: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_nor_gl_1k.jpg',
    darkMetal: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/metal_plate_02/metal_plate_02_metal_1k.jpg',
    rustDiff: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rusty_metal/rusty_metal_diff_1k.jpg',
    rustRough: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rusty_metal/rusty_metal_rough_1k.jpg',
    rustNor: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rusty_metal/rusty_metal_nor_gl_1k.jpg'
  };

  function loadTex(THREE, loader, url, color) {
    return new Promise((resolve) => {
      loader.load(url, (t) => {
        if (color) t.encoding = THREE.sRGBEncoding;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(5, 5);
        resolve(t);
      }, undefined, (error) => {
        console.warn('[SpaceY] Station scale texture could not be loaded:', url, error);
        resolve(null);
      });
    });
  }

  async function applyStationScaleFx(THREE, stationRoot, renderer, stationScale) {
    if (!THREE || !stationRoot) return { update() {} };
    const loader = new THREE.TextureLoader();
    const keys = Object.keys(POLYHAVEN);
    const maps = {};
    await Promise.all(keys.map(async (k) => {
      maps[k] = await loadTex(THREE, loader, POLYHAVEN[k], /Diff$/i.test(k));
    }));
    const maxAniso = Math.min(8, (renderer && renderer.capabilities.getMaxAnisotropy()) || 1);
    Object.values(maps).forEach((t) => { if (t) t.anisotropy = maxAniso; });

    const hullMat = new THREE.MeshStandardMaterial({
      map: maps.hullDiff, roughnessMap: maps.hullRough, normalMap: maps.hullNor,
      metalnessMap: maps.hullMetal, aoMap: maps.hullAO, metalness: 0.85, roughness: 0.45
    });
    const darkMat = new THREE.MeshStandardMaterial({
      map: maps.darkDiff, roughnessMap: maps.darkRough, normalMap: maps.darkNor,
      metalnessMap: maps.darkMetal, metalness: 0.7, roughness: 0.55
    });
    const rustMat = new THREE.MeshStandardMaterial({
      map: maps.rustDiff, roughnessMap: maps.rustRough, normalMap: maps.rustNor,
      metalness: 0.55, roughness: 0.72
    });

    stationRoot.traverse((child) => {
      if (!child.isMesh) return;
      const name = (child.name || '').toLowerCase();
      if (child.geometry && !child.geometry.attributes.uv2 && child.geometry.attributes.uv) {
        child.geometry.setAttribute('uv2', child.geometry.attributes.uv);
      }
      if (/hull|door|cap/.test(name)) child.material = hullMat;
      else if (/radiator|truss|stringer|ring/.test(name)) child.material = darkMat;
      else if (/claw|actuator|barrel|hinge/.test(name)) child.material = rustMat;
    });

    const count = 2800;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const bounds = new THREE.Box3().setFromObject(stationRoot);
    const radius = Math.max(
      bounds.getSize(new THREE.Vector3()).length() * 0.22,
      (stationScale || 0.012) * 55
    );
    const dustCenter = stationRoot.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < count; i++) {
      const r = radius * (0.15 + Math.pow(Math.random(), 0.55) * 0.85);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      velocities[i * 3] = (Math.random() - 0.5) * 0.004;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.004;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.004;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xc8d4e8, size: 0.006, transparent: true, opacity: 0.55,
      depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending
    });
    const dust = new THREE.Points(geo, mat);
    dust.position.copy(dustCenter);
    stationRoot.parent.add(dust);

    return {
      update(delta) {
        const pos = geo.attributes.position.array;
        const n = pos.length / 3;
        const dt = Math.min(delta || 0.016, 0.05);
        for (let i = 0; i < n; i++) {
          pos[i * 3] += velocities[i * 3] * dt;
          pos[i * 3 + 1] += velocities[i * 3 + 1] * dt;
          pos[i * 3 + 2] += velocities[i * 3 + 2] * dt;
          const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          const d = Math.sqrt(x * x + y * y + z * z) || 1;
          if (d > radius) {
            const s = (radius * 0.2) / d;
            pos[i * 3] *= s; pos[i * 3 + 1] *= s; pos[i * 3 + 2] *= s;
          }
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = 0.42 + 0.18 * Math.sin(performance.now() * 0.0007);
      },
      dispose() {
        dust.removeFromParent();
        geo.dispose();
        mat.dispose();
        Object.values(maps).forEach((texture) => texture && texture.dispose());
      }
    };
  }

  window.__spaceYApplyStationScaleFx = applyStationScaleFx;
})();
