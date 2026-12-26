const THREE = window.THREE;
const ASSET_ROOT = new URL('../', import.meta.url).href.replace(/\/$/, '');

const MOON_RADIUS = 4.5;
const HATCH_RADIUS = 1.25;
const HATCH_OPEN_SECONDS = 3.2;
const FLIGHT_SECONDS = 12;
const BLACKOUT_START = HATCH_OPEN_SECONDS + FLIGHT_SECONDS + 1.8;
const END_CARD_START = BLACKOUT_START + 1.2;

let renderer;
let scene;
let camera;
let clock;
let activeContainer;
let resizeHandler;
let animationFrame = 0;
let disposed = false;
let runId = 0;
let moon;
let hatch;
let hatchDoorLeft;
let hatchDoorRight;
let hatchRing;
let earth;
let earthClouds;
let rockets = [];
let launchAudio;
let explosionAudio;
let explosionTriggered = false;

const MOON_POSITION = new THREE.Vector3(0, 0, 0);
const EARTH_POSITION = new THREE.Vector3(-7.5, -3.2, -13);
const EARTH_DIRECTION = EARTH_POSITION.clone().sub(MOON_POSITION).normalize();
const HATCH_NORMAL = EARTH_DIRECTION.clone();
const HATCH_POSITION = MOON_POSITION.clone()
    .addScaledVector(HATCH_NORMAL, MOON_RADIUS + 0.035);
const HATCH_RIGHT = new THREE.Vector3(1, 0, 0)
    .cross(HATCH_NORMAL)
    .normalize();
if (HATCH_RIGHT.lengthSq() < 0.01) HATCH_RIGHT.set(1, 0, 0);
const HATCH_UP = new THREE.Vector3()
    .crossVectors(HATCH_NORMAL, HATCH_RIGHT)
    .normalize();
const FIXED_CAMERA_POSITION = HATCH_POSITION.clone()
    .addScaledVector(HATCH_RIGHT, 7)
    .addScaledVector(HATCH_UP, 2.2)
    .addScaledVector(HATCH_NORMAL, -2);
const FIXED_CAMERA_TARGET = MOON_POSITION.clone()
    .addScaledVector(EARTH_DIRECTION, 8);

function setLoading(container, text, progress) {
    const loading = container.querySelector('.cinema-loading');
    const loadingText = container.querySelector('.cinema-loading-text');
    const progressBar = container.querySelector('.cinema-loading-bar');
    const progressTrack = container.querySelector('.cinema-loading-track');
    loading?.classList.add('is-visible');
    if (loadingText) loadingText.textContent = text;
    if (progressBar) progressBar.style.width = `${progress}%`;
    progressTrack?.setAttribute('aria-valuenow', String(progress));
}

function loadGltf(loader, path) {
    return new Promise((resolve, reject) => {
        loader.load(path, resolve, undefined, error =>
            reject(new Error(`Failed to load ${path}`, { cause: error }))
        );
    });
}

function loadTexture(loader, path) {
    return new Promise((resolve, reject) => {
        loader.load(path, texture => {
            texture.encoding = THREE.sRGBEncoding;
            texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 1);
            resolve(texture);
        }, undefined, reject);
    });
}

async function preload(container) {
    setLoading(container, 'Preparing lunar hangar…', 5);
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_url, loaded, total) => {
        if (runId === currentRunId) {
            setLoading(container, 'Preparing lunar hangar…', 10 + Math.round((loaded / total) * 70));
        }
    };
    const gltfLoader = new THREE.GLTFLoader(manager);
    const textureLoader = new THREE.TextureLoader(manager);
    let moonTexture;
    try {
        moonTexture = await loadTexture(textureLoader, `${ASSET_ROOT}/images/earth/moon_1024.jpg`);
    } catch (_) {
        moonTexture = null;
    }
    const rocketGltf = await loadGltf(gltfLoader, `${ASSET_ROOT}/models/rocket.glb`);
    let earthTexture;
    let earthCloudTexture;
    try {
        earthTexture = await loadTexture(textureLoader, `${ASSET_ROOT}/images/earth/earth_atmos_4096-winter.jpg`);
    } catch (_) {
        earthTexture = await loadTexture(textureLoader, `${ASSET_ROOT}/images/earth/earth_atmos_2048-summer.jpg`);
    }
    try {
        earthCloudTexture = await loadTexture(textureLoader, `${ASSET_ROOT}/images/earth/earth_clouds_2048.png`);
    } catch (_) {
        earthCloudTexture = await loadTexture(textureLoader, `${ASSET_ROOT}/images/earth/earth_clouds_1024.png`);
    }
    setLoading(container, 'Preparing lunar hangar…', 95);
    return { moonTexture, earthTexture, earthCloudTexture, rocketGltf };
}

let currentRunId = 0;

function makeStars() {
    const count = 2600;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
        const radius = 30 + Math.random() * 90;
        const theta = Math.random() * Math.PI * 2;
        const z = Math.random() * 2 - 1;
        const ring = Math.sqrt(1 - z * z);
        positions[index * 3] = Math.cos(theta) * ring * radius;
        positions[index * 3 + 1] = z * radius;
        positions[index * 3 + 2] = Math.sin(theta) * ring * radius - 12;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    scene.add(new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
            color: 0xe4efff,
            size: 0.06,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.82
        })
    ));
}

function makeMoon(moonTexture) {
    moon = new THREE.Mesh(
        new THREE.SphereGeometry(MOON_RADIUS, 96, 64),
        new THREE.MeshStandardMaterial({
            map: moonTexture,
            color: moonTexture ? 0xffffff : 0x77777f,
            roughness: 1,
            metalness: 0
        })
    );
    moon.position.copy(MOON_POSITION);
    scene.add(moon);

    const hatchRotation = new THREE.Quaternion()
        .setFromUnitVectors(new THREE.Vector3(0, 0, 1), HATCH_NORMAL);

    const recess = new THREE.Mesh(
        new THREE.CircleGeometry(HATCH_RADIUS * 1.12, 64),
        new THREE.MeshBasicMaterial({ color: 0x02030a, side: THREE.DoubleSide })
    );
    recess.position.copy(HATCH_POSITION);
    recess.quaternion.copy(hatchRotation);
    scene.add(recess);

    hatch = recess;

    hatchRing = new THREE.Mesh(
        new THREE.RingGeometry(HATCH_RADIUS * 0.94, HATCH_RADIUS * 1.12, 64),
        new THREE.MeshBasicMaterial({
            color: 0xaeb1b8,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide
        })
    );
    hatchRing.position.copy(HATCH_POSITION)
        .addScaledVector(HATCH_NORMAL, 0.012);
    hatchRing.quaternion.copy(hatchRotation);
    scene.add(hatchRing);

    hatchDoorLeft = new THREE.Mesh(
        new THREE.CircleGeometry(HATCH_RADIUS * 0.92, 64, Math.PI / 2, Math.PI),
        new THREE.MeshStandardMaterial({
            color: 0x383a40,
            roughness: 0.72,
            metalness: 0.2,
            side: THREE.DoubleSide
        })
    );
    hatchDoorRight = hatchDoorLeft.clone();
    hatchDoorLeft.position.copy(HATCH_POSITION)
        .addScaledVector(HATCH_NORMAL, 0.04);
    hatchDoorRight.position.copy(HATCH_POSITION)
        .addScaledVector(HATCH_NORMAL, 0.04);
    hatchDoorLeft.quaternion.copy(hatchRotation);
    hatchDoorRight.quaternion.copy(hatchRotation);
    hatchDoorRight.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(HATCH_NORMAL, Math.PI)
    );
    scene.add(hatchDoorLeft, hatchDoorRight);
}

function makeEarth(earthTexture, earthCloudTexture) {
    earth = new THREE.Mesh(
        new THREE.SphereGeometry(2.15, 96, 64),
        new THREE.MeshStandardMaterial({ map: earthTexture, roughness: 1, metalness: 0 })
    );
    earth.position.copy(EARTH_POSITION);
    scene.add(earth);

    earthClouds = new THREE.Mesh(
        new THREE.SphereGeometry(2.18, 96, 64),
        new THREE.MeshLambertMaterial({
            map: earthCloudTexture,
            transparent: true,
            opacity: 0.62,
            depthWrite: false
        })
    );
    earthClouds.position.copy(EARTH_POSITION);
    scene.add(earthClouds);

    const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(2.27, 64, 48),
        new THREE.MeshBasicMaterial({
            color: 0x75aaff,
            transparent: true,
            opacity: 0.16,
            side: THREE.BackSide,
            depthWrite: false
        })
    );
    atmosphere.position.copy(EARTH_POSITION);
    scene.add(atmosphere);
}

function centerModel(source) {
    source.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(source);
    const center = bounds.getCenter(new THREE.Vector3());
    source.position.sub(center);
    source.updateMatrixWorld(true);
    return bounds.getSize(new THREE.Vector3());
}

function makeRockets(rocketGltf, quantity) {
    const template = rocketGltf.scene;
    const size = centerModel(template);
    // rocket.glb uses +Z for the nose and -Z for the engine end.
    const longitudinalLength = size.z;
    const rocketScale = longitudinalLength > 0 ? 1.55 / longitudinalLength : 0.2;

    for (let index = 0; index < quantity; index += 1) {
        const root = new THREE.Group();
        const model = template.clone(true);
        root.add(model);
        root.scale.setScalar(rocketScale);
        root.position.copy(HATCH_POSITION);
        root.visible = false;
        scene.add(root);
        rockets.push({
            root,
            delay: index * 0.16,
            speed: 0.82 + (quantity - index) * 0.012,
            spread: (index - (quantity - 1) / 2) * 0.16,
            height: (index % 3 - 1) * 0.12
        });
    }
}

function setupRenderer(container) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040a);
    scene.fog = new THREE.FogExp2(0x02040a, 0.0008);

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 180);
    camera.position.copy(FIXED_CAMERA_POSITION);
    camera.lookAt(FIXED_CAMERA_TARGET);

    const canvas = container.querySelector('#globeCanvas');
    renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: (window.devicePixelRatio || 1) < 2,
        alpha: false,
        powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x17151f, 0.8));
    const sunlight = new THREE.DirectionalLight(0xffedda, 2.4);
    sunlight.position.set(-5, 7, 9);
    scene.add(sunlight);
    makeStars();
}

function setupAudio() {
    launchAudio = new Audio(`${ASSET_ROOT}/media/launch/crs34_launch_audio.m4a`);
    launchAudio.loop = true;
    launchAudio.volume = 0.16;
    launchAudio.preload = 'auto';
    explosionAudio = new Audio(`${ASSET_ROOT}/media/launch/DistantExplosion.mp3`);
    explosionAudio.volume = 0.42;
    explosionAudio.preload = 'auto';
}

function stopAudio() {
    [launchAudio, explosionAudio].forEach(audio => {
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (_) {}
    });
}

function smoothstep01(value) {
    const x = THREE.MathUtils.clamp(value, 0, 1);
    return x * x * (3 - 2 * x);
}

function updateHatch(elapsed) {
    const open = smoothstep01(elapsed / HATCH_OPEN_SECONDS);
    const slide = open * HATCH_RADIUS * 1.08;
    hatchDoorLeft.position.copy(HATCH_POSITION)
        .addScaledVector(HATCH_NORMAL, 0.04)
        .addScaledVector(HATCH_RIGHT, -slide);
    hatchDoorRight.position.copy(HATCH_POSITION)
        .addScaledVector(HATCH_NORMAL, 0.04)
        .addScaledVector(HATCH_RIGHT, slide);
    hatchDoorLeft.material.opacity = 1 - open * 0.15;
    hatchDoorRight.material.opacity = 1 - open * 0.15;
    hatchDoorLeft.material.transparent = true;
    hatchDoorRight.material.transparent = true;
    hatchRing.scale.setScalar(1 + open * 0.08);
    hatchRing.material.opacity = 0.82 - open * 0.18;
}

function updateRockets(elapsed) {
    rockets.forEach((rocket, index) => {
        const localTime = elapsed - HATCH_OPEN_SECONDS - rocket.delay;
        if (localTime < 0) {
            rocket.root.visible = false;
            return;
        }
        rocket.root.visible = true;
        const progress = THREE.MathUtils.clamp(localTime * rocket.speed / FLIGHT_SECONDS, 0, 1);
        const travel = smoothstep01(progress);

        const lateralOffset = HATCH_RIGHT.clone()
            .multiplyScalar(rocket.spread)
            .add(HATCH_UP.clone().multiplyScalar(rocket.height));
        const start = HATCH_POSITION.clone()
            .add(lateralOffset);
        const launchDistance = travel * 24;
        rocket.root.position.copy(start)
            .addScaledVector(EARTH_DIRECTION, launchDistance);

        const direction = EARTH_DIRECTION.clone();
        rocket.root.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            direction
        );
    });
}

function updateOverlays(elapsed) {
    const whiteout = activeContainer.querySelector('.cinema-whiteout');
    const blackout = activeContainer.querySelector('.cinema-blackout');
    const endCard = activeContainer.querySelector('.cinema-end-card');
    const white = smoothstep01((elapsed - HATCH_OPEN_SECONDS - FLIGHT_SECONDS - 0.2) / 1.4);
    if (whiteout) whiteout.style.opacity = String(white);
    if (white > 0.3 && explosionAudio && !explosionTriggered) {
        explosionTriggered = true;
        explosionAudio.currentTime = 0;
        explosionAudio.play().catch(() => {});
    }
    const black = smoothstep01((elapsed - BLACKOUT_START) / 1);
    if (blackout) blackout.style.opacity = String(black);
    if (elapsed >= END_CARD_START) endCard?.classList.add('is-visible');
}

function renderFrame() {
    if (disposed || !renderer) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    updateHatch(elapsed);
    updateRockets(elapsed);
    updateOverlays(elapsed);
    if (earth) earth.rotation.y += delta * 0.014;
    if (earthClouds) earthClouds.rotation.y += delta * 0.018;
    camera.position.copy(FIXED_CAMERA_POSITION);
    camera.lookAt(FIXED_CAMERA_TARGET);
    renderer.render(scene, camera);
    if (elapsed < END_CARD_START + 2.5) animationFrame = requestAnimationFrame(renderFrame);
}

function resize() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
}

async function initBackupAnimation(containerId) {
    const thisRunId = ++runId;
    currentRunId = thisRunId;
    disposed = false;
    explosionTriggered = false;
    activeContainer = document.getElementById(containerId);
    if (!activeContainer) throw new Error(`Container #${containerId} not found`);

    activeContainer.style.display = 'block';
    document.body.style.overflow = 'hidden';
    const endCard = activeContainer.querySelector('.cinema-end-card');
    endCard?.classList.remove('is-visible');
    activeContainer.querySelector('.cinema-whiteout')?.style.setProperty('opacity', '0');
    activeContainer.querySelector('.cinema-blackout')?.style.setProperty('opacity', '0');

    const quantity = Number(activeContainer.dataset.quantity);
    const safeQuantity = Number.isInteger(quantity) ? THREE.MathUtils.clamp(quantity, 1, 10) : 1;
    const assets = await preload(activeContainer);
    if (thisRunId !== runId) return;

    setupRenderer(activeContainer);
    setupAudio();
    makeMoon(assets.moonTexture);
    makeEarth(assets.earthTexture, assets.earthCloudTexture);
    makeRockets(assets.rocketGltf, safeQuantity);

    activeContainer.querySelector('.cinema-loading')?.classList.remove('is-visible');
    clock = new THREE.Clock();
    resizeHandler = resize;
    window.addEventListener('resize', resizeHandler);
    launchAudio?.play().catch(() => {});
    animationFrame = requestAnimationFrame(renderFrame);
}

export function stopBackupAnimation() {
    disposed = true;
    runId += 1;
    currentRunId = runId;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
    stopAudio();
    launchAudio = null;
    explosionAudio = null;

    if (scene) {
        scene.traverse(object => {
            object.geometry?.dispose();
            if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
            else object.material?.dispose();
        });
        scene.clear();
    }
    renderer?.dispose();
    renderer = null;
    scene = null;
    camera = null;
    clock = null;
    activeContainer = null;
    moon = null;
    hatch = null;
    hatchDoorLeft = null;
    hatchDoorRight = null;
    hatchRing = null;
    earth = null;
    earthClouds = null;
    rockets = [];
}

window.startRocketAnimation = () => {
    initBackupAnimation('animationContainer').catch(error => {
        console.error('[SpaceY Backup] Не удалось подготовить запасную лунную сцену.', error);
        const container = document.getElementById('animationContainer');
        if (!container) return;
        const loadingError = container.querySelector('.cinema-loading-error');
        container.querySelector('.cinema-loading')?.classList.add('is-visible');
        if (loadingError) {
            loadingError.hidden = false;
            loadingError.textContent = 'Запасная лунная сцена не загрузилась.';
        }
    });
};

window.stopRocketAnimation = stopBackupAnimation;
