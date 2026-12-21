import * as THREE from 'three';

function seededRand(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Realistic weathered Mediterranean asphalt texture with aggregate grain, dashed centerline & edge lines */
function createAsphaltTextures() {
  const rand = seededRand(606);
  const w = 512;
  const h = 512;
  const cCol = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cCol.width = cBump.width = w;
  cCol.height = cBump.height = h;
  const ctx = cCol.getContext('2d');
  const bCtx = cBump.getContext('2d');

  // Base warm-charcoal asphalt
  ctx.fillStyle = '#3b3e42';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Subtle tire-wear tracks (slightly darker smoother bands)
  for (const tx of [125, 195, 317, 387]) {
    const grad = ctx.createLinearGradient(tx - 24, 0, tx + 24, 0);
    grad.addColorStop(0, 'rgba(30,32,35,0)');
    grad.addColorStop(0.5, 'rgba(26,28,31,0.22)');
    grad.addColorStop(1, 'rgba(30,32,35,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(tx - 24, 0, 48, h);
  }

  // Fine stone aggregate speckle (fast startup!)
  for (let i = 0; i < 12000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 1.2 + rand() * 2.2;
    const v = 42 + Math.floor(rand() * 54);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.58)`;
    ctx.fillRect(x, y, s, s);

    const bv = 95 + Math.floor(rand() * 70);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, s, s);
  }

  // Crisp weathered white shoulder edge lines (U = 0.06 & 0.94)
  ctx.fillStyle = 'rgba(232, 229, 222, 0.78)';
  ctx.fillRect(28, 0, 10, h);
  ctx.fillRect(w - 38, 0, 10, h);

  // Subtle dashed centerline
  ctx.fillStyle = 'rgba(235, 228, 212, 0.72)';
  ctx.fillRect(w / 2 - 4, 42, 8, 175);
  ctx.fillRect(w / 2 - 4, 298, 8, 175);

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 14);
    t.anisotropy = 8;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/** Light Mediterranean crushed-gravel / cobblestone driveway texture */
function createDrivewayTextures() {
  const rand = seededRand(707);
  const size = 256;
  const cCol = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cCol.width = cBump.width = size;
  cCol.height = cBump.height = size;
  const ctx = cCol.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.4;
    const v = 165 + Math.floor(rand() * 52);
    ctx.fillStyle = `rgb(${v}, ${v - 7}, ${v - 18})`;
    ctx.fillRect(x, y, s, s);
    const bv = 90 + Math.floor(rand() * 88);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, s, s);
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 8);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/** Builds a terrain-hugging curved road ribbon with curbs and downward skirt so zero edges float */
function buildRoadRibbon(curve, width, segments, terrainHeight, yOffset = 0.08) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const pL = pt.clone().addScaledVector(right, -width * 0.5);
    const pR = pt.clone().addScaledVector(right, width * 0.5);
    const yL = terrainHeight(pL.x, pL.z) + yOffset;
    const yR = terrainHeight(pR.x, pR.z) + yOffset;
    const yC = (yL + yR) * 0.5 + 0.03; // subtle road crown for drainage

    positions.push(pL.x, yL, pL.z);
    positions.push(pt.x, yC, pt.z);
    positions.push(pR.x, yR, pR.z);

    uvs.push(0.0, t);
    uvs.push(0.5, t);
    uvs.push(1.0, t);

    if (i < segments) {
      const a = i * 3;
      const b = (i + 1) * 3;
      // Upward-facing (+Y) winding: (right x tan) = +Y
      indices.push(a, a + 1, b, a + 1, b + 1, b);
      indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a clean extruded curb strip hugging one side of a curve */
function buildCurbRibbon(curve, offsetFromCenter, curbWidth, curbHeight, segments, terrainHeight) {
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const inner = pt.clone().addScaledVector(right, offsetFromCenter - curbWidth * 0.5);
    const outer = pt.clone().addScaledVector(right, offsetFromCenter + curbWidth * 0.5);
    const yBase = Math.min(terrainHeight(inner.x, inner.z), terrainHeight(outer.x, outer.z)) - 0.14;
    const yTop = Math.max(terrainHeight(inner.x, inner.z), terrainHeight(outer.x, outer.z)) + curbHeight;

    // 4 verts: inner-bottom, inner-top, outer-top, outer-bottom
    positions.push(inner.x, yBase, inner.z);
    positions.push(inner.x, yTop, inner.z);
    positions.push(outer.x, yTop, outer.z);
    positions.push(outer.x, yBase, outer.z);

    if (i < segments) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // Inner vertical face
      indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
      // Top face (facing +Y: right x tan = +Y)
      indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      // Outer vertical face
      indices.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds:
 * 1. Gently sweeping scenic coastal asphalt road below the infinity pool
 * 2. Curved warm gravel arrival driveway connecting the main road to the villa's left side
 * 3. Pale limestone curb borders, minimalist stone entry gate pillars & warm street lamps
 */
export function createRoadAndDriveway(terrainHeight) {
  const group = new THREE.Group();
  group.name = 'coastal_road_and_driveway';

  const asphalt = createAsphaltTextures();
  const drivewayTex = createDrivewayTextures();

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.03,
  });

  const driveMat = new THREE.MeshStandardMaterial({
    map: drivewayTex.map,
    bumpMap: drivewayTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.94,
    metalness: 0.0,
  });

  const curbMat = new THREE.MeshStandardMaterial({
    color: '#d8d0c2',
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const poleMat = new THREE.MeshStandardMaterial({
    color: '#25282c',
    roughness: 0.38,
    metalness: 0.72,
  });

  const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#e6e0d4' });
  const roadLights = [];

  // === 1. SCENIC SWEEPING COASTAL ROAD (in front below the infinity pool slope) ===
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-92, 0, 29.0),
    new THREE.Vector3(-56, 0, 26.8),
    new THREE.Vector3(-28, 0, 26.0),
    new THREE.Vector3(0, 0, 27.6),
    new THREE.Vector3(30, 0, 29.8),
    new THREE.Vector3(62, 0, 28.2),
    new THREE.Vector3(92, 0, 25.5),
  ]);

  const mainRoad = new THREE.Mesh(
    buildRoadRibbon(mainCurve, 6.4, 96, terrainHeight, 0.14),
    roadMat
  );
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(
      buildCurbRibbon(mainCurve, side * 3.36, 0.34, 0.24, 96, terrainHeight),
      curbMat
    );
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  }

  // === 2. CURVED GRAVEL ARRIVAL DRIVEWAY (branching off left flank up to villa) ===
  const driveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-37.0, 0, 25.2),
    new THREE.Vector3(-33.5, 0, 18.0),
    new THREE.Vector3(-29.5, 0, 9.8),
    new THREE.Vector3(-24.2, 0, 3.2),
    new THREE.Vector3(-17.2, 0, 1.4),
  ]);

  const driveway = new THREE.Mesh(
    buildRoadRibbon(driveCurve, 3.6, 52, terrainHeight, 0.11),
    driveMat
  );
  driveway.receiveShadow = true;
  group.add(driveway);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(
      buildCurbRibbon(driveCurve, side * 1.92, 0.24, 0.17, 52, terrainHeight),
      curbMat
    );
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Minimalist limestone entry gate pillars framing the driveway turn-in
  const gatePt = driveCurve.getPoint(0.26);
  const gateTan = driveCurve.getTangent(0.26).normalize();
  const gateRight = new THREE.Vector3(-gateTan.z, 0, gateTan.x).normalize();
  for (const side of [-1, 1]) {
    const gp = gatePt.clone().addScaledVector(gateRight, side * 2.35);
    const gy = terrainHeight(gp.x, gp.z);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.65, 0.68), curbMat);
    pillar.position.set(gp.x, gy + 0.80, gp.z);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.10, 0.78), poleMat);
    cap.position.set(gp.x, gy + 1.67, gp.z);
    group.add(cap);

    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), lampGlowMat);
    beacon.position.set(gp.x, gy + 1.80, gp.z);
    group.add(beacon);
  }

  // === 3. MODERN ARCHITECTURAL ROAD STREET LAMPS (even count so none block Hero center dock!) ===
  const lampCount = 6;
  for (let i = 0; i < lampCount; i++) {
    const t = 0.16 + (i / (lampCount - 1)) * 0.68;
    const pt = mainCurve.getPoint(t);
    const tan = mainCurve.getTangent(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const lp = pt.clone().addScaledVector(right, 3.85);
    const ly = terrainHeight(lp.x, lp.z);

    const lamp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 3.8, 10), poleMat);
    post.position.y = 1.9;
    post.castShadow = true;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.09), poleMat);
    arm.position.set(-0.42, 3.78, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.18), lampGlowMat);
    head.position.set(-0.74, 3.72, 0);

    lamp.add(post, arm, head);
    lamp.position.set(lp.x, ly, lp.z);
    lamp.rotation.y = Math.atan2(right.x, right.z) + Math.PI / 2;
    group.add(lamp);

    // Real warm point lights on middle 3 poles for Twilight ambiance
    if (i === 2 || i === 3 || i === 4) {
      const pl = new THREE.PointLight('#ffcf8a', 0.0, 18, 1.7);
      pl.position.set(lp.x - right.x * 0.7, ly + 3.4, lp.z - right.z * 0.7);
      group.add(pl);
      roadLights.push(pl);
    }
  }

  function setMood(moodKey) {
    if (moodKey === 'midday') {
      lampGlowMat.color.set('#e2ddd4');
      roadLights.forEach((l) => { l.intensity = 0.0; });
    } else if (moodKey === 'sunset') {
      lampGlowMat.color.set('#ffdfa8');
      roadLights.forEach((l) => { l.intensity = 1.6; });
    } else {
      lampGlowMat.color.set('#ffd58c');
      roadLights.forEach((l) => { l.intensity = 4.5; });
    }
  }

  return { group, setMood, mainCurve };
}
