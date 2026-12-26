/**
 * SpaceY — lunar silo scene A (constants, materials, preload)
 */
const THREE = window.THREE;
const ASSET_ROOT = window.__SPACEY_ASSET_ROOT || '/static';

const MOON_RADIUS = 4.6;
const HATCH_HALF = 0.78;
const HATCH_OPEN_SECONDS = 2.8;
const SQUADRON_COUNT = 9;
const FLIGHT_SECONDS = 14;
const CAM_LOCK_BEFORE_END = 2.2;
const WHITEOUT_START = HATCH_OPEN_SECONDS + FLIGHT_SECONDS - 0.4;
const BLACKOUT_START = WHITEOUT_START + 2.4;
const END_CARD_START = BLACKOUT_START + 1.0;
const REPLAY_READY = END_CARD_START + 2.0;

let renderer, scene, camera, clock, activeContainer, resizeHandler;
let animationFrame = 0, disposed = false, runId = 0, currentRunId = 0;
let moon, moonDetailLayers = [], hatchPad, hatchFrame, hatchDoorLeft, hatchDoorRight, hatchRing;
let hatchLights = [], stationRoot, earth, earthClouds = [], rockets = [], dustParticles;
let launchAudio, explosionAudio, explosionTriggered = false, explosionsPlayed = 0;
let camState = { mode: 'orbit', smoothPos: null, smoothLook: null };
let hatchQuat = null;

const MOON_POSITION = new THREE.Vector3(0, 0, 0);
const EARTH_POSITION = new THREE.Vector3(-9.5, -1.8, -16.5);
const EARTH_DIRECTION = EARTH_POSITION.clone().sub(MOON_POSITION).normalize();
const HATCH_NORMAL = EARTH_DIRECTION.clone();
const HATCH_POSITION = MOON_POSITION.clone().addScaledVector(HATCH_NORMAL, MOON_RADIUS + 0.045);
const HATCH_RIGHT = new THREE.Vector3(1, 0, 0).cross(HATCH_NORMAL).normalize();
if (HATCH_RIGHT.lengthSq() < 0.01) HATCH_RIGHT.set(1, 0, 0);
const HATCH_UP = new THREE.Vector3().crossVectors(HATCH_NORMAL, HATCH_RIGHT).normalize();

const ORBIT_CAMERA_POSITION = HATCH_POSITION.clone()
  .addScaledVector(HATCH_NORMAL, 5.5).addScaledVector(HATCH_RIGHT, 2.8).addScaledVector(HATCH_UP, 2.6);
const ORBIT_CAMERA_TARGET = HATCH_POSITION.clone().addScaledVector(HATCH_NORMAL, 0.5);

const COL = { armor: 0x34383f, scorch: 0x121315, chip: 0x8c9299, regolith: 0x5c5c61, beacon: 0xff7305, frame: 0xc5c9d0 };

function setLoading(container, text, progress) {
  const loading = container.querySelector('.cinema-loading');
  const loadingText = container.querySelector('.cinema-loading-text');
  const progressBar = container.querySelector('.cinema-loading-bar');
  const progressTrack = container.querySelector('.cinema-loading-track');
  loading?.classList.add('is-visible');
  if (loadingText) loadingText.textContent = text;
  if (progressBar) progressBar.style.width = progress + '%';
  progressTrack?.setAttribute('aria-valuenow', String(progress));
}

function loadGltf(loader, path) {
  return new Promise((resolve, reject) => {
    loader.load(path, resolve, undefined, err => reject(new Error('Failed ' + path, { cause: err })));
  });
}

function loadTexture(loader, path) {
  return new Promise((resolve, reject) => {
    loader.load(path, tex => {
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 1);
      resolve(tex);
    }, undefined, reject);
  });
}

function armorMat(o) {
  o = o || {};
  return new THREE.MeshStandardMaterial({
    color: o.color !== undefined ? o.color : COL.armor,
    roughness: o.roughness !== undefined ? o.roughness : 0.62,
    metalness: o.metalness !== undefined ? o.metalness : 0.88
  });
}

function hazardMat() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = ((x / 32) % 2 === 0) ? '#0a0a0a' : '#d98c05';
    ctx.fillRect(x, 0, 32, 64);
  }
  ctx.fillStyle = '#474b52';
  for (let i = 0; i < 30; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 64, 1 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.35 });
}

async function preload(container) {
  setLoading(container, 'Подготовка лунной шахты…', 5);
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => {
    if (runId === currentRunId) setLoading(container, 'Подготовка лунной шахты…', 8 + Math.round((loaded / total) * 75));
  };
  const gltfLoader = new THREE.GLTFLoader(manager);
  const textureLoader = new THREE.TextureLoader(manager);
  let moonTexture = null;
  try { moonTexture = await loadTexture(textureLoader, ASSET_ROOT + '/images/earth/moon_1024.jpg'); } catch (_) {}
  let stationGltf = null;
  try { stationGltf = await loadGltf(gltfLoader, ASSET_ROOT + '/models/station.glb'); } catch (e) { console.warn(e); }
  const rocketGltf = await loadGltf(gltfLoader, ASSET_ROOT + '/models/rocket.glb');
  let earthTexture;
  try { earthTexture = await loadTexture(textureLoader, ASSET_ROOT + '/images/earth/earth_atmos_4096-winter.jpg'); }
  catch (_) { earthTexture = await loadTexture(textureLoader, ASSET_ROOT + '/images/earth/earth_atmos_2048-summer.jpg'); }
  let cloudA = null, cloudB = null;
  try { cloudA = await loadTexture(textureLoader, ASSET_ROOT + '/images/earth/earth_clouds_2048.png'); } catch (_) {}
  try { cloudB = await loadTexture(textureLoader, ASSET_ROOT + '/images/earth/earth_clouds_1024.png'); } catch (_) { cloudB = cloudA; }
  setLoading(container, 'Подготовка лунной шахты…', 96);
  return { moonTexture, earthTexture, cloudA, cloudB, rocketGltf, stationGltf };
}
