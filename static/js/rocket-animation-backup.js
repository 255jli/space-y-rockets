/**
 * SpaceY silo scene bootstrap.
 * Three.js is NOT on the mission page critical path: the order form must be
 * clickable before the 3D stack downloads. The stack preloads on idle and is
 * awaited if the user hits Pay first.
 */
const __siloScriptUrl = import.meta.url;
const __siloBase = new URL('./', __siloScriptUrl).href;
const THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const GLTF_SRC = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';

window.__SPACEY_ASSET_ROOT = new URL('../', __siloScriptUrl).href.replace(/\/$/, '');

function loadText(path) {
  return fetch(new URL(path, __siloBase).href).then(res => {
    if (!res.ok) throw new Error('load ' + path + ' ' + res.status);
    return res.text();
  });
}

function loadClassic(src) {
  return new Promise((resolve, reject) => {
    if (src === THREE_SRC && window.THREE) {
      resolve();
      return;
    }
    if (src === GLTF_SRC && window.THREE && window.THREE.GLTFLoader) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load ' + src));
    document.head.appendChild(script);
  });
}

function revealFlightShell() {
  const container = document.getElementById('animationContainer');
  if (!container) return;
  container.style.display = 'block';
  document.body.style.overflow = 'hidden';
  container.querySelector('.cinema-loading')?.classList.add('is-visible');
  startLoadingMessageRotation(container);
}

let bootPromise = null;
let loadingMessageTimer = null;

function stopLoadingMessageRotation() {
  if (loadingMessageTimer !== null) {
    clearInterval(loadingMessageTimer);
    loadingMessageTimer = null;
  }
}

function startLoadingMessageRotation(container) {
  stopLoadingMessageRotation();
  const message = container.querySelector('.cinema-loading-message');
  if (!message) return;

  const getMessages = () => window.SpaceY?.getMessages?.() || {
    loadingOrder: 'Loading your order',
    unloadingOrder: 'Unloading your order'
  };
  let showLoading = true;
  message.textContent = getMessages().loadingOrder;
  loadingMessageTimer = window.setInterval(() => {
    const loading = container.querySelector('.cinema-loading');
    if (container.style.display === 'none' || !loading?.classList.contains('is-visible')) {
      stopLoadingMessageRotation();
      return;
    }

    const messages = getMessages();
    message.textContent = showLoading ? messages.unloadingOrder : messages.loadingOrder;
    showLoading = !showLoading;
  }, 2000);
}

function bootScene() {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    await loadClassic(THREE_SRC);
    await loadClassic(GLTF_SRC);
    try {
      (0, eval)(await loadText('lunar-silo-perf.js'));
    } catch (error) {
      console.warn('[SpaceY Silo] perf helpers skipped', error);
    }
    const parts = [
      'lunar-silo-a.js',
      'lunar-silo-b.js',
      'lunar-silo-c.js',
      'lunar-silo-d.js',
      'lunar-silo-fx.js'
    ];
    let code = '';
    for (const part of parts) code += await loadText(part) + '\n';
    (0, eval)(code);
  })();
  return bootPromise;
}

function queuedStart() {
  revealFlightShell();
  bootScene().then(() => {
    const start = window.startRocketAnimation;
    if (typeof start === 'function' && start !== queuedStart) start();
  }).catch(error => {
    console.error('[SpaceY Silo] failed to assemble scene', error);
    stopLoadingMessageRotation();
    const container = document.getElementById('animationContainer');
    const message = container?.querySelector('.cinema-loading-message');
    const sceneError = window.SpaceY?.getMessages?.().sceneError;
    if (message) message.textContent = sceneError || 'The 3D scene could not be loaded.';
  });
}

window.startRocketAnimation = queuedStart;
window.stopRocketAnimation = window.stopRocketAnimation || function stopRocketAnimation() {};

const preloadScene = () => {
  bootScene().catch(error => console.warn('[SpaceY Silo] background preload failed', error));
};
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(preloadScene, { timeout: 1200 });
} else {
  setTimeout(preloadScene, 400);
}
