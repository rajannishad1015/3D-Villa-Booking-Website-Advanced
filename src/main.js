import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  createStuccoTextures,
  createTravertineTextures,
  createPoolSlateTextures,
  createStoneWallTextures,
} from './textures.js';
import { createTerrain, terrainHeight, createPolishedFoliage } from './landscape.js';
import { createPhysicalSky } from './sky.js';
import { createRealisticPool } from './pool.js';
import { createVillaDetails } from './villaDetails.js';
import { createLuxuryFurniture } from './furniture.js';
import { createGroundDetails } from './groundDetails.js';
import { createRoadAndDriveway } from './road.js';
import { createInteractiveFeatures } from './interactive.js';
import { createRooftopSpa } from './rooftopSpa.js';
import { initBooking } from './booking.js';

const canvas = document.querySelector('#scene');
const loaderEl = document.querySelector('#loader');
const loaderFill = document.querySelector('#loader-fill');
const loaderStatus = document.querySelector('#loader-status');

// Smart DPR cap for butter-smooth 60 FPS on Retina/4K/laptop GPUs
const MAX_DPR = window.innerWidth < 900 ? 1.25 : 1.5;
const isLowEnd = (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 900;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Cache static architectural shadows — only re-render when sun, mood, or doors change!
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// Scene & Camera
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#b8d7f0', 95, 290);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 560);
camera.position.set(0.0, 12.6, 46.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 3.0, 2.0);
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 4.0;
controls.maxDistance = 85.0;
controls.update();

// Physically Based Atmospheric Sky (Rayleigh + Mie + Volumetric Clouds + Stars & Moon)
const physicalSky = createPhysicalSky();
const sky = physicalSky.mesh;
scene.add(sky);

// Selective Cinematic Bloom with WebGL2 MSAA (adaptive sample count for silky 60 FPS!)
const curDpr = Math.min(window.devicePixelRatio, MAX_DPR);
const rtWidth = Math.max(1, Math.floor(window.innerWidth * curDpr));
const rtHeight = Math.max(1, Math.floor(window.innerHeight * curDpr));
const msaaTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
  type: THREE.HalfFloatType,
  samples: isLowEnd ? 0 : 2,
});
const composer = new EffectComposer(renderer, msaaTarget);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5)),
  0.06, // crisp subtle glow — zero hazy washout
  0.32, // tight clean halo
  1.05  // only true bright lights bloom
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
let useComposer = !isLowEnd;
scene.add(createTerrain());
const foliage = createPolishedFoliage(terrainHeight);
scene.add(foliage.group);
const villaDetails = createVillaDetails();
scene.add(villaDetails.group);
const luxuryFurniture = createLuxuryFurniture();
scene.add(luxuryFurniture.group);
const rooftopSpa = createRooftopSpa();
scene.add(rooftopSpa.group);
scene.add(createGroundDetails(terrainHeight));
const roadSystem = createRoadAndDriveway(terrainHeight);
scene.add(roadSystem.group);

const hsCard = document.querySelector('#hotspot-card');
const hsTitle = document.querySelector('#hs-title');
const hsMeta = document.querySelector('#hs-meta');
const hsDesc = document.querySelector('#hs-desc');
document.querySelector('#hs-close').addEventListener('click', () => {
  hsCard.classList.remove('is-open');
  hsCard.setAttribute('aria-hidden', 'true');
});

const interactive = createInteractiveFeatures(scene, roadSystem.mainCurve, terrainHeight, (hs) => {
  hsTitle.textContent = hs.title;
  hsMeta.textContent = hs.meta;
  hsDesc.textContent = hs.desc;
  hsCard.classList.add('is-open');
  hsCard.setAttribute('aria-hidden', 'false');
  if (hs.view) flyTo(hs.view);
});

// Procedural Sky Environment Map so glass doors, balustrades & dark aluminum frames reflect the real Riviera sky!
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
let currentEnvTarget = null;
function bakeSkyEnvironment() {
  const envScene = new THREE.Scene();
  const envSky = sky.clone();
  envSky.material = sky.material;
  envScene.add(envSky);
  const nextTarget = pmremGenerator.fromScene(envScene, 0.02);
  if (currentEnvTarget) currentEnvTarget.dispose();
  currentEnvTarget = nextTarget;
  scene.environment = nextTarget.texture;
}

// Lighting Rig
const hemiLight = new THREE.HemisphereLight('#c8e4ff', '#6d7a58', 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff6e5', 2.8);
sunLight.position.set(-18, 28, 30);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isLowEnd ? 1024 : 2048, isLowEnd ? 1024 : 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 110;
const d = 34;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.025;
sunLight.shadow.radius = 2.5;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#b7d2f2', 0.55);
fillLight.position.set(22, 12, -16);
scene.add(fillLight);

// Practical architectural & mood lights (boosted at Sunset & Twilight)
const fireLight = new THREE.PointLight('#ff8f3a', 1.8, 12, 1.8);
fireLight.position.set(15.7, 0.9, 15.2);
scene.add(fireLight);

const jacuzziLight = new THREE.PointLight('#2ee2f5', 1.2, 9, 1.6);
jacuzziLight.position.set(0.0, 5.1, 2.15);
scene.add(jacuzziLight);

const interiorLights = [
  { pos: [-8.5, 2.4, 1.2], color: '#ffcf8f', i: 0.6 },
  { pos: [-1.4, 2.4, 2.2], color: '#ffd49b', i: 0.7 },
  { pos: [6.2, 2.4, 0.8], color: '#ffd49b', i: 0.7 },
  { pos: [-6.0, 5.8, 0.4], color: '#ffcb86', i: 0.5 },
  { pos: [6.0, 5.8, 0.4], color: '#ffcb86', i: 0.5 },
  { pos: [0.0, 5.8, -1.6], color: '#ffd9a8', i: 0.5 },
  { pos: [0.0, 0.6, 15.4], color: '#29b8d1', i: 0.5 },
].map((l) => {
  const pl = new THREE.PointLight(l.color, l.i, 16, 1.7);
  pl.position.set(l.pos[0], l.pos[1], l.pos[2]);
  pl.userData.baseIntensity = l.i;
  scene.add(pl);
  return pl;
});

// Realistic Infinity Pool System (planar reflection + Voronoi caustics + infinity weir cascade)
const realisticPool = createRealisticPool(scene, renderer, { waterY: 0.175 });

// Material upgrade map using procedural canvas textures
const stuccoTex = createStuccoTextures();
const travertineTex = createTravertineTextures();
const slateTex = createPoolSlateTextures();
const stoneTex = createStoneWallTextures();
const emissiveMaterials = [];

const REPLACED_FURNITURE_NAMES = new Set([
  'pool_loungers',
  'pool_tables',
  'right_alcove_loungers',
  'right_alcove_table',
  'dining_chairs',
  'dining_table',
  'loggia_sofa',
  'loggia_table',
  'interior_furniture',
  'upper_balcony_furniture',
  'upper_balcony_tables',
  'firepit_sofa',
  'firepit_table',
  'firepit_glow',
  'accent_cushions',
  'jacuzzi_shell',
  'jacuzzi_water',
]);

function upgradeMaterials(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const objName = (obj.name || '').toLowerCase();
    const parentName = (obj.parent?.name || '').toLowerCase();
    if (REPLACED_FURNITURE_NAMES.has(objName) || REPLACED_FURNITURE_NAMES.has(parentName)) {
      obj.visible = false;
      return;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;

    const mat = obj.material;
    const name = (mat?.name || obj.name || '').toLowerCase();

    if (name.includes('pool_water')) {
      // Replaced by realisticPool planar-reflection + caustics water surface
      obj.visible = false;
      return;
    }

    if (name.includes('jacuzzi_water')) {
      obj.material = realisticPool.jacuzziMaterial;
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }

    if (name.includes('glass_rail')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: '#b8dbe2',
        roughness: 0.04,
        metalness: 0.12,
        transparent: true,
        opacity: 0.30,
        reflectivity: 1.0,
        envMapIntensity: 1.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
      });
      obj.castShadow = false;
      return;
    }

    if (name.includes('glass_clear')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: '#82aeb8',
        roughness: 0.03,
        metalness: 0.22,
        transparent: true,
        opacity: 0.42,
        reflectivity: 1.0,
        envMapIntensity: 1.65,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        depthWrite: false,
      });
      obj.castShadow = false;
      return;
    }

    if (name.includes('stucco_cream')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: '#f8f3eb',
        map: stuccoTex.map,
        bumpMap: stuccoTex.bumpMap,
        bumpScale: 0.012,
        roughness: 0.80,
        metalness: 0.0,
        envMapIntensity: 0.45,
      });
      return;
    }

    if (name.includes('mullion_dark') || name.includes('coping_dark')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: name.includes('mullion') ? '#202327' : '#35383c',
        roughness: name.includes('mullion') ? 0.32 : 0.40,
        metalness: 0.72,
        envMapIntensity: 1.15,
      });
      return;
    }

    if (name.includes('terrace_stone')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: '#f6f2ea',
        map: travertineTex.map,
        bumpMap: travertineTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.65,
        metalness: 0.02,
      });
      return;
    }

    if (name.includes('pool_slate')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: '#4e5b63',
        map: slateTex.map,
        bumpMap: slateTex.bumpMap,
        bumpScale: 0.025,
        roughness: 0.38,
        metalness: 0.14,
      });
      return;
    }

    if (name.includes('stone_wall')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: '#c9b18b',
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.055,
        roughness: 0.92,
        metalness: 0.0,
      });
      return;
    }

    if (name.includes('fire_glow')) {
      const m = new THREE.MeshStandardMaterial({
        color: '#ff9638',
        emissive: new THREE.Color('#ff731c'),
        emissiveIntensity: 2.2,
        roughness: 0.3,
      });
      obj.material = m;
      emissiveMaterials.push(m);
    }
  });
}

let isDirectorActive = false;
let modelLoaded = false;

// Load Sculta-exported GLB
const gltfLoader = new GLTFLoader();
gltfLoader.load(
  '/models/villa.glb',
  (gltf) => {
    upgradeMaterials(gltf.scene);
    scene.add(gltf.scene);
    modelLoaded = true;
    // Bake static shadows once the villa GLB is mounted
    renderer.shadowMap.needsUpdate = true;
    loaderFill.style.width = '100%';
    loaderStatus.textContent = 'Ready';
    setTimeout(() => loaderEl.classList.add('is-hidden'), 260);
  },
  (xhr) => {
    if (xhr.total) {
      const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 100));
      loaderFill.style.width = `${Math.max(20, pct)}%`;
      loaderStatus.textContent = `Loading Sculta GLB (${pct}%)…`;
    }
  },
  (err) => {
    console.error('Failed to load villa.glb:', err);
    loaderStatus.textContent = 'Error loading /models/villa.glb';
  }
);

// Camera Presets
const CAMERA_PRESETS = {
  hero: { pos: [0.0, 12.6, 46.5], target: [0.0, 3.0, 2.0] },
  pool: { pos: [-11.5, 2.7, 23.8], target: [2.2, 1.4, 7.2] },
  loggia: { pos: [-16.2, 2.2, 8.8], target: [-6.8, 1.5, 1.0] },
  jacuzzi: { pos: [3.85, 6.45, 5.95], target: [0.0, 4.78, 2.20] },
  firepit: { pos: [21.8, 3.6, 20.6], target: [13.5, 0.7, 13.8] },
  aerial: { pos: [24.0, 26.0, 32.0], target: [0.0, 1.5, 5.0] },
};

let camAnim = null;
let autoOrbit = false;

function flyTo(presetKey) {
  const p = CAMERA_PRESETS[presetKey];
  if (!p) return;
  autoOrbit = false;
  orbitBtn.classList.remove('is-active');
  controls.autoRotate = false;

  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...p.pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...p.target),
    elapsed: 0,
    duration: 1.25,
  };

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === presetKey);
  });
}

// Lighting Moods
const MOODS = {
  midday: {
    top: '#2570c4',
    horizon: '#b8d7f0',
    ground: '#4a6e32',
    fog: '#b8d7f0',
    sunPos: [-18, 28, 30],
    sunColor: '#fff6e5',
    sunIntensity: 2.85,
    sunGlow: 0.24,
    hemiSky: '#cce6ff',
    hemiGround: '#6f7e58',
    hemiIntensity: 0.88,
    fillIntensity: 0.55,
    exposure: 1.04,
    stars: 0.0,
    interiorMult: 0.18,
    fireBase: 0.9,
    jacBase: 0.8,
  },
  sunset: {
    top: '#324873',
    horizon: '#f2a46f',
    ground: '#3c3a2b',
    fog: '#d89b72',
    sunPos: [-32, 9.5, 22],
    sunColor: '#ffbe7d',
    sunIntensity: 2.4,
    sunGlow: 0.58,
    hemiSky: '#f0b893',
    hemiGround: '#4a4332',
    hemiIntensity: 0.65,
    fillIntensity: 0.35,
    exposure: 0.98,
    stars: 0.08,
    interiorMult: 1.8,
    fireBase: 3.4,
    jacBase: 2.6,
  },
  night: {
    top: '#0c162b',
    horizon: '#1c2f4f',
    ground: '#0e1410',
    fog: '#14233d',
    sunPos: [18, 22, -18],
    sunColor: '#8fb4e8',
    sunIntensity: 0.45,
    sunGlow: 0.14,
    hemiSky: '#3b5785',
    hemiGround: '#1a241b',
    hemiIntensity: 0.32,
    fillIntensity: 0.18,
    exposure: 0.88,
    stars: 1.0,
    interiorMult: 4.2,
    fireBase: 6.5,
    jacBase: 4.8,
  },
};

let currentMood = 'midday';
function applyMood(key) {
  const m = MOODS[key];
  if (!m) return;
  currentMood = key;

  // Update physically based sky scattering & cloud lighting from real solar elevation
  const skySunMap = {
    midday: [-18, 28, 30],
    sunset: [-32, 3.8, 22],
    night: [-22, -16, -24],
  };
  physicalSky.setSunDir(...skySunMap[key]);
  physicalSky.setCloudCover(key === 'midday' ? 0.44 : key === 'sunset' ? 0.54 : 0.34);

  scene.fog.color.set(m.fog);
  sunLight.position.set(...m.sunPos);
  sunLight.color.set(m.sunColor);
  sunLight.intensity = m.sunIntensity;
  hemiLight.color.set(m.hemiSky);
  hemiLight.groundColor.set(m.hemiGround);
  hemiLight.intensity = m.hemiIntensity;
  fillLight.intensity = m.fillIntensity;
  renderer.toneMappingExposure = m.exposure;

  realisticPool.setMood(key, m.sunPos, m.sunColor);
  villaDetails.setMood(key);
  rooftopSpa.setMood(key);
  foliage.setMood(key);
  roadSystem.setMood(key);
  interactive.setMood(key);
  // Tune selective Bloom cleanly per lighting mood (keep stucco & shadows spotless!)
  if (key === 'midday') {
    bloomPass.strength = 0.05;
    bloomPass.threshold = 1.08;
  } else if (key === 'sunset') {
    bloomPass.strength = 0.14;
    bloomPass.threshold = 0.86;
  } else {
    bloomPass.strength = 0.22;
    bloomPass.threshold = 0.78;
  }
  bakeSkyEnvironment();
  renderer.shadowMap.needsUpdate = true;

  interiorLights.forEach((pl) => {
    pl.intensity = pl.userData.baseIntensity * m.interiorMult;
  });
  jacuzziLight.intensity = m.jacBase;
  emissiveMaterials.forEach((em) => {
    em.emissiveIntensity = key === 'night' ? 4.2 : key === 'sunset' ? 3.2 : 1.6;
  });

  document.querySelectorAll('.pill[data-mood]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mood === key);
  });
}

applyMood('midday');

// UI Events
document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => flyTo(btn.dataset.view));
});

document.querySelectorAll('.pill[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => applyMood(btn.dataset.mood));
});

const orbitBtn = document.querySelector('#orbit-toggle');
orbitBtn.addEventListener('click', () => {
  autoOrbit = !autoOrbit;
  controls.autoRotate = autoOrbit;
  controls.autoRotateSpeed = 0.55;
  orbitBtn.classList.toggle('is-active', autoOrbit);
  if (autoOrbit) camAnim = null;
});

controls.addEventListener('start', () => {
  camAnim = null;
});

const infoPanel = document.querySelector('#info-panel');
document.querySelector('#info-toggle').addEventListener('click', () => {
  const open = infoPanel.classList.toggle('is-open');
  infoPanel.setAttribute('aria-hidden', String(!open));
});
document.querySelector('#info-close').addEventListener('click', () => {
  infoPanel.classList.remove('is-open');
  infoPanel.setAttribute('aria-hidden', 'true');
});

// Interactive feature toggles
let pinsOn = true;
const pinsBtn = document.querySelector('#pins-toggle');
pinsBtn.addEventListener('click', () => {
  pinsOn = !pinsOn;
  pinsBtn.classList.toggle('is-active', pinsOn);
  interactive.setPinsVisible(pinsOn);
});

let doorsOpen = false;
const doorsBtn = document.querySelector('#doors-toggle');
doorsBtn.addEventListener('click', () => {
  doorsOpen = !doorsOpen;
  doorsBtn.classList.toggle('is-active', doorsOpen);
  interactive.setDoorsOpen(doorsOpen);
  renderer.shadowMap.needsUpdate = true;
});

let carOn = true;
const carBtn = document.querySelector('#car-toggle');
carBtn.addEventListener('click', () => {
  carOn = !carOn;
  carBtn.classList.toggle('is-active', carOn);
  interactive.setCarEnabled(carOn);
});

// Continuous Sun Time-of-Day Scrubber (06:00 .. 21:00)
const sunSlider = document.querySelector('#sun-slider');
const sunTimeLabel = document.querySelector('#sun-time-label');
function applySunHour(hour) {
  const hh = Math.floor(hour);
  const mm = Math.round((hour - hh) * 60);
  sunTimeLabel.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  // Daylight arc from east (+X) through zenith to west (-X)
  const dayFrac = THREE.MathUtils.clamp((hour - 6) / 13, 0, 1);
  const az = THREE.MathUtils.lerp(Math.PI * 0.15, Math.PI * 0.92, dayFrac);
  const elev = Math.sin(dayFrac * Math.PI) * 0.95 + 0.08;
  const sunPos = [Math.cos(az) * 38, Math.max(4.5, elev * 34), Math.sin(az) * 28];

  const isNight = hour >= 19.6 || hour <= 6.2;
  const isGolden = !isNight && (hour >= 17.0 || hour <= 8.2);
  const key = isNight ? 'night' : isGolden ? 'sunset' : 'midday';
  if (key !== currentMood) {
    applyMood(key);
  }
  sunLight.position.set(...sunPos);
  // Real physical sun elevation (drops below 0 at twilight/night for authentic scattering!)
  const sunElevPhys = isNight ? -0.26 : THREE.MathUtils.lerp(-0.02, 0.72, Math.sin(dayFrac * Math.PI));
  physicalSky.setSunDir(sunPos[0], sunElevPhys * 46, sunPos[2]);
  realisticPool.setMood(key, sunPos, isGolden ? '#ffbe7d' : isNight ? '#8fb4e8' : '#fff6e5');
  renderer.shadowMap.needsUpdate = true;
}
sunSlider.addEventListener('input', (e) => applySunHour(parseFloat(e.target.value)));

const booking = initBooking();

// Keyboard shortcuts 1–6, P (pins), D (doors), B (book), Space (orbit), R (reset)
const viewKeys = ['hero', 'pool', 'loggia', 'jacuzzi', 'firepit', 'aerial'];
window.addEventListener('keydown', (e) => {
  // Don't steal shortcuts while typing inside booking inputs
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const idx = parseInt(e.key, 10) - 1;
  if (idx >= 0 && idx < viewKeys.length) {
    flyTo(viewKeys[idx]);
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'p') pinsBtn.click();
  else if (k === 'd') doorsBtn.click();
  else if (k === 'b') booking?.open();
  else if (k === 'r') flyTo('hero');
  else if (e.code === 'Space') {
    e.preventDefault();
    orbitBtn.click();
  }
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const dpr = Math.min(window.devicePixelRatio, MAX_DPR);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.resolution.set(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5));
});

// Pause rendering gracefully while tab is hidden (saves battery & prevents jump frames)
let isTabHidden = false;
document.addEventListener('visibilitychange', () => {
  isTabHidden = document.hidden;
  if (!isTabHidden) clock.getDelta();
});

// Render Loop with automatic adaptive performance fallback if a device drops below ~34 FPS
const clock = new THREE.Clock();
let frameCountPerf = 0;
let perfAccum = 0;
let qualityDropped = false;

function animate() {
  requestAnimationFrame(animate);
  if (isDirectorActive || isTabHidden) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // One-time adaptive smoothness guard for slower laptops / integrated GPUs
  if (!qualityDropped && t > 2.5) {
    frameCountPerf++;
    perfAccum += dt;
    if (perfAccum >= 2.0) {
      const avgFps = frameCountPerf / perfAccum;
      if (avgFps < 34) {
        qualityDropped = true;
        useComposer = false;
        renderer.setPixelRatio(1.0);
        renderer.setSize(window.innerWidth, window.innerHeight);
        realisticPool.setLowPowerMode(true);
      }
      frameCountPerf = 0;
      perfAccum = 0;
    }
  }

  // Subtle fire pit flicker
  const baseFire = MOODS[currentMood].fireBase;
  fireLight.intensity = baseFire * (0.88 + 0.14 * Math.sin(t * 9.5) + 0.08 * Math.cos(t * 17.3));

  // Smooth camera transition
  if (camAnim) {
    camAnim.elapsed += dt;
    const p = Math.min(camAnim.elapsed / camAnim.duration, 1);
    const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, e);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, e);
    if (p >= 1) camAnim = null;
  }

  controls.update();
  physicalSky.update(t);
  foliage.update(t);
  luxuryFurniture.update(t);
  rooftopSpa.update(t);
  realisticPool.update(t, camera);
  interactive.update(dt, t, camera);
  if (useComposer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// Deterministic Director API for offline high-resolution cinema video capture
window.__VILLA_DIRECTOR__ = {
  isReady: () => modelLoaded,
  start(width = 1280, height = 720) {
    isDirectorActive = true;
    document.querySelector('.hud-top').style.display = 'none';
    document.querySelector('.hud-bottom').style.display = 'none';
    document.querySelector('#info-panel').style.display = 'none';
    document.querySelector('#hotspot-card').style.display = 'none';
    loaderEl.classList.add('is-hidden');
    loaderEl.style.display = 'none';
    interactive.setPinsVisible(false);
    controls.enabled = false;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, true);
    composer.setSize(width, height);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  },
  getCarPosition() {
    const p = interactive.getCarPosition();
    return [p.x, p.y, p.z];
  },
  renderFrame({ t, pos, target, mood, sunPos, skySunDir, doorsOpen, carProgress, skipEnvBake }) {
    if (mood && mood !== currentMood) {
      applyMood(mood);
    }
    if (sunPos) {
      sunLight.position.set(sunPos[0], sunPos[1], sunPos[2]);
    }
    if (skySunDir) {
      physicalSky.setSunDir(skySunDir[0], skySunDir[1], skySunDir[2]);
      if (!skipEnvBake) bakeSkyEnvironment();
    }
    if (typeof doorsOpen === 'boolean') {
      interactive.setDoorsOpen(doorsOpen);
    }
    if (typeof carProgress === 'number') {
      interactive.setCarProgress(carProgress);
    }
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld();
    controls.target.set(target[0], target[1], target[2]);

    const baseFire = MOODS[currentMood].fireBase;
    fireLight.intensity = baseFire * (0.88 + 0.14 * Math.sin(t * 9.5) + 0.08 * Math.cos(t * 17.3));

    physicalSky.update(t);
    foliage.update(t);
    luxuryFurniture.update(t);
    rooftopSpa.update(t);
    interactive.update(0.033, t, camera);
    realisticPool.update(t, camera);
    composer.render();
    return canvas.toDataURL('image/png');
  },
};

animate();
