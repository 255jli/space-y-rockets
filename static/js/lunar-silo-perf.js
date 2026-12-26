/**
 * SpaceY — WebGL performance helpers for lunar silo scene
 * Apply after modules A–D load, or import patterns into them.
 */
(function () {
  const IS_MOBILE = /Mobi|Android/i.test(navigator.userAgent);
  const DPR_CAP = IS_MOBILE ? 1.25 : 1.5;

  window.__spaceYPerf = {
    IS_MOBILE,
    DPR_CAP,
    /** Cap device pixel ratio for fill-rate limited GPUs */
    applyRendererCaps(renderer) {
      if (!renderer) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
      // Avoid unnecessary clears / stencil
      renderer.autoClear = true;
      if (renderer.info) renderer.info.autoReset = true;
    },
    /** Share materials across rocket clones to cut program switches */
    shareMaterials(root) {
      if (!root) return;
      const cache = new Map();
      root.traverse(obj => {
        if (!obj.isMesh || !obj.material) return;
        obj.frustumCulled = true;
        obj.matrixAutoUpdate = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const next = mats.map(m => {
          const key = m.uuid;
          if (!cache.has(key)) cache.set(key, m);
          return cache.get(key);
        });
        obj.material = Array.isArray(obj.material) ? next : next[0];
      });
    },
    /** Recommended geometry segment counts */
    segments: {
      moon: IS_MOBILE ? 48 : 64,
      moonDetail: IS_MOBILE ? 32 : 48,
      earth: IS_MOBILE ? 48 : 64,
      stars: IS_MOBILE ? 1200 : 2200,
      dust: IS_MOBILE ? 400 : 700,
      trail: IS_MOBILE ? 20 : 32
    },
    /** Throttle trail buffer uploads: only every N frames */
    trailUpdateEvery: IS_MOBILE ? 2 : 1
  };
})();
