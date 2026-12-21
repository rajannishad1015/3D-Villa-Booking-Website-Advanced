import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Interactive architectural hotspot definitions (Three.js world space) */
export const HOTSPOTS = [
  {
    id: 'pool',
    title: 'Infinity Pool',
    meta: '16.4 × 6.8 m · Dark Slate Mosaic',
    desc: 'Heated saltwater basin with shallow Baja tanning shelf, wide entry steps, real-time sky reflections, and overflowing front weir.',
    pos: [0.0, 1.35, 15.6],
    view: 'pool',
  },
  {
    id: 'loggia',
    title: 'Dining Loggia',
    meta: '12-Seat Teak Pavilion',
    desc: 'Shaded cantilevered terrace with slatted pergola, modular Minotti-style L-sofa, ottomans, and styled travertine coffee table.',
    pos: [-8.6, 2.1, 1.8],
    view: 'loggia',
  },
  {
    id: 'jacuzzi',
    title: 'Rooftop Spa',
    meta: 'Heated Hydro-Jacuzzi Deck',
    desc: 'Private upper-level sanctuary tucked behind dark-coped parapets with bubbling jets, headrests, and panoramic valley views.',
    pos: [0.0, 5.55, 2.15],
    view: 'jacuzzi',
  },
  {
    id: 'firepit',
    title: 'Fire-Pit Lounge',
    meta: 'Lower-Right Sunken Terrace',
    desc: 'Intimate outdoor conversation pit with plush L-sectional cushions, cast-concrete lava-rock burner, and animated flames.',
    pos: [15.4, 1.35, 14.8],
    view: 'firepit',
  },
  {
    id: 'suite',
    title: 'Master Suite',
    meta: 'Cantilevered Glass Penthouse',
    desc: 'Floor-to-ceiling sliding glass corner opening onto a frameless balustrade terrace with designer club armchairs.',
    pos: [6.0, 5.65, -0.2],
    view: 'hero',
  },
];

/** Builds a sculpted Riviera Grand Tourer Spyder convertible cruising along the coastal road */
function createCruisingCar() {
  const car = new THREE.Group();
  car.name = 'coastal_grand_tourer';

  // Showroom automotive PBR materials
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#b52822', // Deep Riviera metallic garnet
    roughness: 0.20,
    metalness: 0.68,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.15,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#1b1d20',
    roughness: 0.42,
    metalness: 0.38,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#d8dde2',
    roughness: 0.16,
    metalness: 0.96,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#cfd4d9',
    roughness: 0.22,
    metalness: 0.90,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: '#e0a92b', // Sport gold brake calipers
    roughness: 0.35,
    metalness: 0.35,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: '#6b7075',
    roughness: 0.38,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#17191c',
    roughness: 0.92,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#c9a67d', // Cuoio saddle tan leather
    roughness: 0.72,
    metalness: 0.02,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    color: '#232629',
    roughness: 0.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1e303c',
    roughness: 0.04,
    metalness: 0.25,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1.0,
    envMapIntensity: 1.85,
  });
  const headMat = new THREE.MeshBasicMaterial({ color: '#fff9e6' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2b20' });

  // Soft dark contact shadow riding directly beneath the chassis on the asphalt
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 4.95), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  car.add(contactShadow);

  // === 1. SCULPTED SIDE-PROFILE BODY (ExtrudeGeometry with beveled edges -> long hood + ducktail!) ===
  // Shape X maps to car forward (+Z after rotateY), Shape Y maps to car height (+Y)
  const side = new THREE.Shape();
  side.moveTo(-2.16, 0.22);          // rear lower diffuser edge
  side.lineTo(-2.22, 0.62);          // rear bumper fascia
  side.quadraticCurveTo(-2.16, 0.88, -1.86, 0.91); // crisp ducktail lip
  side.lineTo(-0.88, 0.89);          // rear tonneau deck
  side.lineTo(-0.42, 0.70);          // open cockpit dip
  side.lineTo(0.45, 0.70);           // dash cowl bottom
  side.lineTo(0.68, 0.86);           // hood base
  side.quadraticCurveTo(1.52, 0.81, 2.08, 0.56); // long sweeping sculpted nose
  side.quadraticCurveTo(2.26, 0.46, 2.24, 0.26); // front nose lip
  side.lineTo(2.10, 0.19);           // front splitter bottom
  side.lineTo(-2.16, 0.22);          // flat underbody

  const bodyGeo = new THREE.ExtrudeGeometry(side, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.075,
    bevelSegments: 4,
    curveSegments: 16,
  });
  // Center extrusion on X=0 and align shape +X along car forward +Z!
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Muscular front & rear wheel-arch haunch fenders (gives wide exotic stance!)
  const haunchGeo = new RoundedBoxGeometry(2.04, 0.34, 1.18, 4, 0.14);
  for (const hz of [1.34, -1.32]) {
    const h = new THREE.Mesh(haunchGeo, bodyMat);
    h.position.set(0, 0.56, hz);
    h.castShadow = true;
    car.add(h);
  }

  // Dark carbon side skirts & recessed lower rocker blades
  for (const sx of [-0.94, 0.94]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 2.05), carbonMat);
    skirt.position.set(sx, 0.21, 0.02);
    car.add(skirt);
  }

  // Sculpted front carbon splitter, dark grille cavity & twin side air intakes
  const splitter = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.055, 0.28, 2, 0.02), carbonMat);
  splitter.position.set(0, 0.185, 2.16);
  const grille = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.20, 0.10, 2, 0.03), carbonMat);
  grille.position.set(0, 0.35, 2.22);
  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.022, 0.12), chromeMat);
  grilleBar.position.set(0, 0.35, 2.23);
  car.add(splitter, grille, grilleBar);

  // Rear carbon aero diffuser + 4 vertical strakes + quad chrome exhaust tips
  const diffuser = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.20, 0.16, 2, 0.03), carbonMat);
  diffuser.position.set(0, 0.26, -2.18);
  car.add(diffuser);
  for (const dx of [-0.46, -0.16, 0.16, 0.46]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.18), carbonMat);
    fin.position.set(dx, 0.25, -2.20);
    car.add(fin);
  }
  const exGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.18, 14);
  exGeo.rotateX(Math.PI / 2);
  for (const ex of [-0.66, -0.54, 0.54, 0.66]) {
    const pipe = new THREE.Mesh(exGeo, chromeMat);
    pipe.position.set(ex, 0.26, -2.23);
    car.add(pipe);
  }

  // === 2. SLOPED FRAMELESS WINDSHIELD, SIDE MIRRORS & LED LIGHT SIGNATURES ===
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.00, 0.60);
  wsGroup.rotation.x = -0.96;
  const wsPane = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.62, 0.04, 2, 0.02), glassMat);
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.04, 0.055), chromeMat);
  wsTop.position.y = 0.30;
  for (const ax of [-0.76, 0.76]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.64, 0.055), chromeMat);
    pillar.position.x = ax;
    wsGroup.add(pillar);
  }
  wsGroup.add(wsPane, wsTop);
  car.add(wsGroup);

  // Aerodynamic wing side mirrors
  for (const sideDir of [-1, 1]) {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.08), bodyMat);
    stem.position.set(sideDir * 0.96, 0.87, 0.58);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.11, 0.14, 3, 0.04), bodyMat);
    cap.position.set(sideDir * 1.06, 0.91, 0.54);
    car.add(stem, cap);
  }

  // Sleek recessed LED DRL blade headlights
  for (const hx of [-0.66, 0.66]) {
    const hlHousing = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.10, 0.22, 2, 0.03), carbonMat);
    hlHousing.position.set(hx, 0.56, 2.02);
    hlHousing.rotation.x = 0.34;
    const hlBlade = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.042, 0.24, 2, 0.015), headMat);
    hlBlade.position.set(hx, 0.57, 2.04);
    hlBlade.rotation.x = 0.34;
    car.add(hlHousing, hlBlade);
  }

  // Full-width smoked LED taillight bar spanning rear deck
  const tailHousing = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.11, 0.08, 2, 0.025), carbonMat);
  tailHousing.position.set(0, 0.72, -2.20);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.038, 0.095), tailMat);
  tailBar.position.set(0, 0.72, -2.21);
  car.add(tailHousing, tailBar);

  // Subtle front & rear license plates (crisp realism!)
  const plateMat = new THREE.MeshStandardMaterial({ color: '#ecece8', roughness: 0.5 });
  const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.02), plateMat);
  rPlate.position.set(0, 0.48, -2.245);
  car.add(rPlate);

  // === 3. DETAILED OPEN COCKPIT (Leather Bucket Seats, Roll Hoops, Dash & Steering Wheel) ===
  const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.32), dashMat);
  cockpitFloor.position.set(0, 0.62, -0.18);
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.50, 0.24, 0.48, 3, 0.06), dashMat);
  dash.position.set(0, 0.76, 0.32);
  const consoleMid = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.20, 1.10, 2, 0.04), leatherMat);
  consoleMid.position.set(0, 0.72, -0.18);
  car.add(cockpitFloor, dash, consoleMid);

  // Left & Right sculpted saddle-tan leather bucket seats
  for (const sx of [-0.38, 0.38]) {
    const sBack = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.54, 0.14, 3, 0.05), leatherMat);
    sBack.position.set(sx, 0.88, -0.58);
    sBack.rotation.x = -0.26;
    const sHead = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.18, 0.12, 3, 0.045), leatherMat);
    sHead.position.set(sx, 1.16, -0.68);
    // Brushed aluminum twin sport roll-hoops directly behind each headrest
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 16, Math.PI), chromeMat);
    hoop.position.set(sx, 0.94, -0.82);
    car.add(sBack, sHead, hoop);
  }

  // Sport steering wheel (left-hand drive European coupe!)
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 8, 20), dashMat);
  wheelRing.position.set(-0.38, 0.90, 0.08);
  wheelRing.rotation.x = -0.35;
  car.add(wheelRing);

  // Headlight beams (intensified at Sunset & Twilight)
  const headBeamL = new THREE.SpotLight('#fff0c4', 0, 30, Math.PI / 6.5, 0.65, 1.4);
  headBeamL.position.set(-0.62, 0.58, 2.3);
  headBeamL.target.position.set(-0.62, 0.0, 15.0);
  car.add(headBeamL, headBeamL.target);

  const headBeamR = new THREE.SpotLight('#fff0c4', 0, 30, Math.PI / 6.5, 0.65, 1.4);
  headBeamR.position.set(0.62, 0.58, 2.3);
  headBeamR.target.position.set(0.62, 0.0, 15.0);
  car.add(headBeamR, headBeamR.target);

  // === 4. MULTI-SPOKE ALLOY WHEELS, BRAKE ROTORS & GOLD CALIPERS ===
  const wheels = [];
  const wheelWellsGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.32, 18);
  wheelWellsGeo.rotateZ(Math.PI / 2);
  const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const rimBarrelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.26, 20);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.04, 18);
  rotorGeo.rotateZ(Math.PI / 2);

  for (const [wx, wz] of [
    [-0.96, 1.36], [0.96, 1.36],
    [-0.96, -1.32], [0.96, -1.32],
  ]) {
    const sideDir = wx < 0 ? -1 : 1;

    // Static recessed dark wheel well & gold brake caliper
    const well = new THREE.Mesh(wheelWellsGeo, carbonMat);
    well.position.set(wx * 0.88, 0.35, wz);
    const caliper = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.16, 0.10, 2, 0.02), caliperMat);
    caliper.position.set(wx + sideDir * 0.03, 0.36, wz - 0.12);
    car.add(well, caliper);

    // Spinning tire + alloy barrel + 5-twin-spoke rim face + drilled steel rotor
    const w = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const barrel = new THREE.Mesh(rimBarrelGeo, carbonMat);
    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = sideDir * 0.02;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12).rotateZ(Math.PI / 2), chromeMat);
    w.add(tire, barrel, rotor, hub);

    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      for (const offset of [-0.08, 0.08]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.024), rimMat);
        const ang = a + offset;
        spoke.position.set(sideDir * 0.115, Math.sin(ang) * 0.125, Math.cos(ang) * 0.125);
        spoke.rotation.x = -ang;
        w.add(spoke);
      }
    }

    w.position.set(wx, 0.34, wz);
    car.add(w);
    wheels.push(w);
  }

  return { car, wheels, headBeams: [headBeamL, headBeamR] };
}

/** Graceful soaring Mediterranean seabirds above the mountain ridge */
function createSoaringBirds(count = 7) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#eef2f5', side: THREE.DoubleSide });
  const birds = [];

  for (let i = 0; i < count; i++) {
    const bird = new THREE.Group();
    const wingGeo = new THREE.PlaneGeometry(0.55, 0.16);
    const left = new THREE.Mesh(wingGeo, mat);
    left.position.x = -0.27;
    left.rotation.x = Math.PI / 2;
    const right = new THREE.Mesh(wingGeo, mat);
    right.position.x = 0.27;
    right.rotation.x = Math.PI / 2;
    bird.add(left, right);

    const data = {
      bird,
      left,
      right,
      radiusX: 28 + (i % 3) * 14,
      radiusZ: 14 + (i % 2) * 10,
      height: 17 + (i % 4) * 4.5,
      speed: 0.11 + (i % 3) * 0.035,
      phase: i * 1.15,
      centerZ: -38 - (i % 3) * 12,
    };
    group.add(bird);
    birds.push(data);
  }

  function update(t) {
    for (const b of birds) {
      const a = t * b.speed + b.phase;
      const x = Math.cos(a) * b.radiusX;
      const z = b.centerZ + Math.sin(a) * b.radiusZ;
      const y = b.height + Math.sin(t * 0.8 + b.phase) * 1.1;
      b.bird.position.set(x, y, z);
      b.bird.rotation.y = -a;
      const flap = Math.sin(t * 4.6 + b.phase * 2.0) * 0.38;
      b.left.rotation.z = flap;
      b.right.rotation.z = -flap;
    }
  }

  return { group, update };
}

/** Generates a soft organic multi-puff steam sprite texture (zero square particle edges!) */
function createSteamSpriteTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Overlapping soft radial gaussians to form a natural feathery mist cloud
  const puffs = [
    [128, 128, 108, 0.34],
    [104, 114, 72, 0.24],
    [154, 118, 68, 0.22],
    [118, 152, 74, 0.20],
    [146, 144, 64, 0.18],
    [92, 140, 56, 0.14],
  ];
  for (const [x, y, r, a] of puffs) {
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0.0, `rgba(255, 255, 255, ${a})`);
    grad.addColorStop(0.45, `rgba(244, 250, 255, ${a * 0.55})`);
    grad.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic curling volumetric hydro-spa steam & backlit mist drifting off the rooftop jacuzzi */
function createJacuzziSteam() {
  const group = new THREE.Group();
  group.name = 'rooftop_spa_steam';
  const steamTex = createSteamSpriteTexture();

  const count = 34;
  const wisps = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: steamTex,
      color: '#eaf6fb',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    group.add(sprite);

    // Pseudo-random seeded placement across the exact 2.44x2.00 jacuzzi water surface
    const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const r3 = (Math.sin(i * 39.425) * 43758.5453) % 1;
    wisps.push({
      sprite,
      mat,
      ox: (Math.abs(r1) - 0.5) * 1.92,
      oz: 2.15 + (Math.abs(r2) - 0.5) * 1.52,
      phase: Math.abs(r3),
      speed: 0.14 + (i % 5) * 0.024,
      baseRot: Math.abs(r1) * Math.PI * 2,
      rotDir: i % 2 === 0 ? 1 : -1,
      driftSeed: i * 1.73,
    });
  }

  let peakOpacity = 0.24;
  const baseTint = new THREE.Color('#eef7fb');
  const glowTint = new THREE.Color('#a8eef8');

  function setMood(moodKey) {
    if (moodKey === 'midday') {
      peakOpacity = 0.20;
      baseTint.set('#f4f9fc');
      glowTint.set('#e2f3f8');
    } else if (moodKey === 'sunset') {
      peakOpacity = 0.30;
      baseTint.set('#ffe2c6');
      glowTint.set('#c4eef5');
    } else {
      peakOpacity = 0.36;
      baseTint.set('#c8e4f0');
      glowTint.set('#6ee6f8');
    }
  }

  function update(t) {
    for (const w of wisps) {
      const life = (t * w.speed + w.phase) % 1.0;

      // Smooth organic rise + lazy breeze drift rightward/back across the spa deck
      const swirlX = Math.sin(life * 4.2 + w.driftSeed) * (0.14 + life * 0.34) + life * 0.36;
      const swirlZ = Math.cos(life * 3.6 + w.driftSeed) * (0.12 + life * 0.28) - life * 0.14;
      const y = 4.94 + Math.pow(life, 0.88) * 1.55;
      w.sprite.position.set(w.ox + swirlX, y, w.oz + swirlZ);

      // Expand softly as warm vapor rises and mixes with cool air
      const size = 0.42 + Math.pow(life, 0.72) * 1.28;
      w.sprite.scale.set(size * 1.15, size * 0.92, 1.0);
      w.mat.rotation = w.baseRot + life * 0.65 * w.rotDir;

      // Fade in smoothly from water surface, dissolve seamlessly at top
      const fadeIn = THREE.MathUtils.smoothstep(life, 0.0, 0.20);
      const fadeOut = 1.0 - THREE.MathUtils.smoothstep(life, 0.42, 1.0);
      w.mat.opacity = fadeIn * fadeOut * peakOpacity;

      // Lower vapor catches cyan jacuzzi LED bounce; higher vapor blends into ambient sky tint
      w.mat.color.copy(glowTint).lerp(baseTint, THREE.MathUtils.smoothstep(life, 0.0, 0.52));
    }
  }

  setMood('midday');
  return { pts: group, setMood, update };
}

export function createInteractiveFeatures(scene, mainCurve, terrainHeight, onSelectHotspot) {
  const group = new THREE.Group();
  group.name = 'interactive_living_estate';
  scene.add(group);

  // 1. Cruising Mediterranean Grand Tourer Car
  const { car, wheels, headBeams } = createCruisingCar();
  group.add(car);
  let carEnabled = true;
  let carProgress = 0.22;

  // 2. Soaring Seabirds
  const birds = createSoaringBirds(7);
  group.add(birds.group);

  // 3. Rooftop Jacuzzi Steam Wisps
  const steam = createJacuzziSteam();
  group.add(steam.pts);

  // 4. Sliding Glass Door Overlay Panels (interactive open/close animation!)
  const glassDoorMat = new THREE.MeshPhysicalMaterial({
    color: '#88b6c2',
    roughness: 0.04,
    metalness: 0.25,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 1.8,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1f2326', roughness: 0.35, metalness: 0.78 });

  const makeDoorPanel = (w, h, closedX, y, z, openOffsetX) => {
    const d = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), glassDoorMat);
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.055, h, 0.07), frameMat);
    barL.position.x = -w * 0.5;
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.055, h, 0.07), frameMat);
    barR.position.x = w * 0.5;
    d.add(pane, barL, barR);
    d.position.set(closedX, y, z);
    d.userData = { closedX, openX: closedX + openOffsetX };
    group.add(d);
    return d;
  };

  const slidingDoors = [
    makeDoorPanel(1.38, 2.92, -2.05, 1.69, 4.56, 1.25),  // Center projecting bay door
    makeDoorPanel(1.85, 2.92, 5.20, 1.69, 3.56, 1.65),   // Right living pavilion door
    makeDoorPanel(1.75, 2.54, -6.00, 5.34, 1.30, -1.55), // Upper left suite door
    makeDoorPanel(1.75, 2.54, 6.00, 5.34, 1.30, 1.55),   // Upper right suite door
  ];
  let doorsOpen = false;
  let doorT = 0;

  // 5. Floating HTML Hotspot Pins (projected cleanly from 3D world coords each frame)
  const pinLayer = document.createElement('div');
  pinLayer.className = 'hotspot-layer';
  document.body.appendChild(pinLayer);

  const pinElements = HOTSPOTS.map((hs) => {
    const btn = document.createElement('button');
    btn.className = 'hotspot-pin';
    btn.title = hs.title;
    btn.innerHTML = `<span class="pin-pulse"></span><span class="pin-label">${hs.title}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectHotspot(hs);
    });
    pinLayer.appendChild(btn);
    return { hs, btn, vec: new THREE.Vector3(...hs.pos) };
  });

  let pinsVisible = true;
  const _projVec = new THREE.Vector3();
  const _carRight = new THREE.Vector3();
  const _carLanePt = new THREE.Vector3();

  function setMood(moodKey) {
    const night = moodKey === 'night';
    const sunset = moodKey === 'sunset';
    headBeams.forEach((b) => {
      b.intensity = night ? 18 : sunset ? 6 : 0;
    });
    steam.setMood(moodKey);
  }

  function setPinsVisible(v) {
    pinsVisible = v;
    pinLayer.classList.toggle('is-hidden', !v);
  }

  function setDoorsOpen(v) {
    doorsOpen = v;
  }

  function setCarEnabled(v) {
    carEnabled = v;
    car.visible = v;
  }

  function setCarProgress(p) {
    carProgress = ((p % 1.0) + 1.0) % 1.0;
  }

  function getCarPosition() {
    return car.position.clone();
  }

  function update(dt, t, camera) {
    // Animate grand tourer smoothly along mainCurve (zero per-frame allocations!)
    if (carEnabled && mainCurve) {
      carProgress = (carProgress + dt * 0.032) % 1.0;
      const pt = mainCurve.getPoint(carProgress);
      const tan = mainCurve.getTangent(carProgress).normalize();
      _carRight.set(-tan.z, 0, tan.x).normalize();
      _carLanePt.copy(pt).addScaledVector(_carRight, 1.55);
      const y = terrainHeight(_carLanePt.x, _carLanePt.z) + 0.16;

      car.position.set(_carLanePt.x, y, _carLanePt.z);
      car.rotation.y = Math.atan2(tan.x, tan.z);

      for (const w of wheels) {
        w.rotation.x += dt * 16.0;
      }
    }

    // Animate soaring seabirds & jacuzzi steam
    birds.update(t);
    steam.update(t);

    // Smooth sliding doors
    const targetDoor = doorsOpen ? 1 : 0;
    doorT += (targetDoor - doorT) * Math.min(1, dt * 4.5);
    for (const d of slidingDoors) {
      d.position.x = THREE.MathUtils.lerp(d.userData.closedX, d.userData.openX, doorT);
    }

    // Project 3D hotspot pins to screen space (reuse scratch vector -> zero per-frame GC pauses!)
    if (pinsVisible) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const p of pinElements) {
        _projVec.copy(p.vec).project(camera);
        const visible = _projVec.z >= -1 && _projVec.z <= 1 && _projVec.x > -1.05 && _projVec.x < 1.05 && _projVec.y > -1.05 && _projVec.y < 1.05;
        p.btn.style.opacity = visible ? '1' : '0';
        p.btn.style.pointerEvents = visible ? 'auto' : 'none';
        if (visible) {
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          p.btn.style.transform = `translate(-50%, -50%) translate(${sx}px, ${sy}px)`;
        }
      }
    }
  }

  return {
    group,
    setMood,
    setPinsVisible,
    setDoorsOpen,
    setCarEnabled,
    setCarProgress,
    getCarPosition,
    update,
  };
}
