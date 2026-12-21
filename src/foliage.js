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

/**
 * Generates a dense, high-contrast botanical alpha-cutout leaf cluster texture.
 * Rich layered leaf shapes, fine perimeter serration, and warm sunlit tip variation.
 */
function createRichLeafTexture(palette, seed = 1, mode = 'oak') {
  const rand = seededRand(seed);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Subtle internal twigs for botanical realism
  ctx.strokeStyle = '#3b3022';
  ctx.lineCap = 'round';
  const branchCount = mode === 'pine' ? 9 : 7;
  for (let b = 0; b < branchCount; b++) {
    const a = (b / branchCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const len = 115 + rand() * 55;
    ctx.lineWidth = 3.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(256, 265);
    ctx.quadraticCurveTo(
      256 + Math.cos(a + 0.18) * len * 0.5,
      260 + Math.sin(a + 0.18) * len * 0.5,
      256 + Math.cos(a) * len,
      256 + Math.sin(a) * len
    );
    ctx.stroke();
  }

  // Dense organic leaf silhouette (more opaque core, airy lacy edge)
  const count = mode === 'pine' ? 680 : mode === 'olive' ? 520 : 460;
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.pow(rand(), 0.56) * (mode === 'pine' ? 218 : 210);
    const lx = 256 + Math.cos(a) * r;
    const ly = 256 + Math.sin(a) * r * (mode === 'pine' ? 0.84 : 0.94);

    // Sunlit outer rim + top bias, shaded interior
    const heightBias = 1.0 - (ly - 40) / 430;
    const rimBias = r / 220;
    const t = Math.min(0.999, Math.max(0.0, heightBias * 0.55 + rimBias * 0.32 + (rand() - 0.5) * 0.35));
    const idx = Math.min(palette.length - 1, Math.floor((1.0 - t) * palette.length));

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = palette[idx];

    if (mode === 'pine') {
      // Soft radiating pine needle fan
      for (let n = -2; n <= 2; n++) {
        ctx.save();
        ctx.rotate(n * 0.32);
        ctx.beginPath();
        ctx.ellipse(0, -13, 3.6, 19 + rand() * 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (mode === 'olive') {
      // Narrow silvery lance-shaped olive leaves
      const lw = 6.5 + rand() * 5;
      const lh = 22 + rand() * 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Lush rounded-oval Mediterranean oak/laurel leaf
      const lw = 9 + rand() * 9;
      const lh = 16 + rand() * 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Bleed olive-green RGB into transparent pixels so mipmaps NEVER create black comic outlines!
  const img = ctx.getImageData(0, 0, size, size);
  const px = img.data;
  const fallbackR = parseInt(palette[2].slice(1, 3), 16);
  const fallbackG = parseInt(palette[2].slice(3, 5), 16);
  const fallbackB = parseInt(palette[2].slice(5, 7), 16);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 24) {
      px[i] = fallbackR;
      px[i + 1] = fallbackG;
      px[i + 2] = fallbackB;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** High-detail pinnate palm frond texture with glossy midrib and fine leaflets */
function createPalmFrondTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Central rachis stem (warm yellow-green)
  const stemGrad = ctx.createLinearGradient(0, 512, 0, 0);
  stemGrad.addColorStop(0, '#5a6e2d');
  stemGrad.addColorStop(1, '#78963e');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 506);
  ctx.lineTo(128, 16);
  ctx.stroke();

  // Dense feather leaflets
  const pairs = 34;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = 486 - t * 452;
    const envelope = Math.sin(Math.pow(t, 0.68) * Math.PI);
    const len = 26 + envelope * 98;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(128, y);
      const angle = side * (1.16 - t * 0.48);
      ctx.rotate(angle);
      const g = Math.floor(88 + t * 34 + (i % 3) * 7);
      const r = Math.floor(g * 0.56);
      const b = Math.floor(g * 0.30);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.quadraticCurveTo(side * len * 0.45, -8.5, side * len, 0);
      ctx.quadraticCurveTo(side * len * 0.45, 7.5, 0, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Bleed palm-green RGB into transparent pixels so mipmaps NEVER create black outlines!
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 24) {
      px[i] = 66;
      px[i + 1] = 102;
      px[i + 2] = 40;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Smooth volumetric foliage cluster: layered curved cards with SPHERICAL normals! */
function createVolumetricFoliageClusterGeo(cardCount = 10, radius = 1.65) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vOffset = 0;

  // Slightly curved leaf-bough card
  const card = new THREE.PlaneGeometry(radius * 1.45, radius * 1.45, 2, 2);
  const cp = card.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    cp.setZ(i, -(x * x + y * y) * 0.12);
  }

  // Golden-angle Fibonacci distribution around a flattened organic dome
  const phi = Math.PI * (3 - Math.sqrt(5));
  const quat = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  for (let c = 0; c < cardCount; c++) {
    const y = 1 - (c / (cardCount - 1)) * 1.52; // mostly top & sides, slight skirt
    const r = Math.sqrt(Math.max(0.05, 1 - y * y));
    const theta = phi * c;
    dir.set(Math.cos(theta) * r, y * 0.72 + 0.15, Math.sin(theta) * r).normalize();

    quat.setFromUnitVectors(up, dir);
    // Twist slightly so cards never share aligned seams
    const twist = new THREE.Quaternion().setFromAxisAngle(dir, c * 1.25);
    quat.premultiply(twist);

    const offset = dir.clone().multiplyScalar(radius * 0.42);
    mat4.compose(offset, quat, new THREE.Vector3(1, 1, 1));

    const posA = card.attributes.position;
    const uvA = card.attributes.uv;
    const idxA = card.index;

    for (let i = 0; i < posA.count; i++) {
      v.fromBufferAttribute(posA, i).applyMatrix4(mat4);
      // AAA Foliage Trick: point vertex normals smoothly outward from crown center
      // (+ slight upward lift so midday sun paints soft lush volume across the whole tree!)
      n.copy(v).add(new THREE.Vector3(0, radius * 0.48, 0)).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(uvA.getX(i), uvA.getY(i));
    }
    for (let i = 0; i < idxA.count; i++) {
      indices.push(idxA.getX(i) + vOffset);
    }
    vOffset += posA.count;
  }

  card.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

/** Graceful curved woody trunk with forked upper branches (iconic Mediterranean Stone Pine / Oak) */
function createBranchingTrunkGeo(forkCount = 3, height = 3.2, spread = 1.45, thick = 0.22) {
  const parts = [];
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.10, height * 0.35, -0.06),
    new THREE.Vector3(-0.05, height * 0.72, 0.08),
    new THREE.Vector3(0.0, height, 0.0),
  ]);
  const stem = new THREE.TubeGeometry(mainCurve, 8, thick, 7, false);
  // Taper upward
  const sp = stem.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const t = Math.min(Math.max(sp.getY(i) / height, 0), 1);
    const c = mainCurve.getPoint(t);
    const s = 1.38 - t * 0.66;
    sp.setX(i, c.x + (sp.getX(i) - c.x) * s);
    sp.setZ(i, c.z + (sp.getZ(i) - c.z) * s);
  }
  parts.push(stem);

  // Forking angled boughs rising from 62% trunk height
  const forkY = height * 0.64;
  const forkStart = mainCurve.getPoint(0.64);
  for (let f = 0; f < forkCount; f++) {
    const ang = (f / forkCount) * Math.PI * 2 + 0.4;
    const end = new THREE.Vector3(
      Math.cos(ang) * spread,
      height + 0.65 + (f % 2) * 0.35,
      Math.sin(ang) * spread
    );
    const mid = new THREE.Vector3(
      forkStart.x + Math.cos(ang) * spread * 0.48,
      forkY + (end.y - forkY) * 0.56,
      forkStart.z + Math.sin(ang) * spread * 0.48
    );
    const limb = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([forkStart, mid, end]),
      5,
      thick * 0.44,
      5,
      false
    );
    parts.push(limb);
  }

  // Merge buffer geometries
  const positions = [];
  const normals = [];
  const indices = [];
  let offset = 0;
  for (const g of parts) {
    g.computeVertexNormals();
    const pA = g.attributes.position;
    const nA = g.attributes.normal;
    const iA = g.index;
    for (let i = 0; i < pA.count; i++) {
      positions.push(pA.getX(i), pA.getY(i), pA.getZ(i));
      normals.push(nA.getX(i), nA.getY(i), nA.getZ(i));
    }
    for (let i = 0; i < iA.count; i++) indices.push(iA.getX(i) + offset);
    offset += pA.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

/** Realistic foliage material with soft wrap-diffuse + subtle backlit subsurface glow */
function createSubsurfaceLeafMaterial(map, tint = '#ffffff', sssColor = '#9ab84c') {
  const mat = new THREE.MeshStandardMaterial({
    map,
    color: tint,
    alphaTest: 0.44,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
  });

  // Soften self-shadow harshness & add subtle leaf translucency so trees never look flat/muddy
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = { value: new THREE.Color(sssColor) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uSssColor;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        // Soft sunlit canopy translucency & warm bounce fill so crowns feel airy and alive
        vec3 leafLift = diffuseColor.rgb * uSssColor * 0.24;
        reflectedLight.indirectDiffuse += leafLift;`
      );
  };
  return mat;
}

/** Curved glossy botanical palm frond geometry (sweeps gracefully outward & droops downward) */
function createCurvedFrondGeo(length = 1.95, width = 0.92) {
  const geo = new THREE.PlaneGeometry(width, length, 2, 8);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = y / length;
    // Outward umbrella arch & graceful downward tip droop (along +Z away from trunk center)
    const archZ = t * t * length * 0.62 - Math.abs(x) * 0.16;
    const newY = y * (1.0 - t * 0.24);
    pos.setY(i, newY);
    pos.setZ(i, archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Realistic hero terrace palm with curved ringed trunk, lower skirts & waxy arched fronds */
function createRealisticPalm(height = 2.6, fronds = 18, seed = 1, frondMat, dryFrondMat, trunkMat) {
  const rand = seededRand(seed);
  const group = new THREE.Group();

  const leanX = (rand() - 0.5) * 0.36;
  const leanZ = (rand() - 0.5) * 0.30;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.4, height * 0.46, leanZ * 0.4),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.15, 9, false);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const t = Math.min(Math.max(tPos.getY(i) / height, 0), 1);
    const pt = curve.getPoint(t);
    const ring = 1.0 + Math.sin(t * 32.0) * 0.095;
    const taper = (1.32 - t * 0.46) * ring;
    tPos.setX(i, pt.x + (tPos.getX(i) - pt.x) * taper);
    tPos.setZ(i, pt.z + (tPos.getZ(i) - pt.z) * taper);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(leanX, height - 0.02, leanZ);

  const frondGeo = createCurvedFrondGeo(1.78 + rand() * 0.42, 0.92);
  for (let i = 0; i < fronds; i++) {
    const tier = i < 4 ? 0 : i < 11 ? 1 : 2;
    const yaw = (i / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const pitch = tier === 0 ? 0.44 : tier === 1 ? 0.88 : 1.38;
    const isSkirt = tier === 2 && i % 3 === 0;
    const leaf = new THREE.Mesh(frondGeo, isSkirt ? dryFrondMat : frondMat);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = yaw;
    leaf.rotation.x = pitch + (rand() - 0.5) * 0.14;
    const s = (tier === 0 ? 0.78 : 1.0) * (0.85 + rand() * 0.28);
    leaf.scale.set(s, s, s);
    leaf.castShadow = true;
    crown.add(leaf);
  }
  group.add(crown);
  return { group, crown };
}

function createAgaveCluster(scale = 1.0, seed = 1) {
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#5a7e56',
    roughness: 0.62,
    metalness: 0.04,
  });
  const count = 15;
  for (let i = 0; i < count; i++) {
    const ring = i < 5 ? 0 : i < 10 ? 1 : 2;
    const a = (i / count) * Math.PI * 2 + rand() * 0.25;
    const h = (ring === 0 ? 0.76 : ring === 1 ? 0.62 : 0.44) * (0.86 + rand() * 0.26) * scale;
    const geo = new THREE.ConeGeometry(0.11 * scale, h, 4);
    geo.scale(1.0, 1.0, 0.36);
    geo.translate(0, h * 0.5, 0);
    const blade = new THREE.Mesh(geo, mat);
    blade.rotation.order = 'YXZ';
    blade.rotation.y = a;
    blade.rotation.x = (ring === 0 ? 0.36 : ring === 1 ? 0.76 : 1.15) + rand() * 0.14;
    blade.castShadow = true;
    group.add(blade);
  }
  return group;
}

/**
 * Upgraded photorealistic Mediterranean hillside forest & terrace planting:
 * - Volumetric Fibonacci leaf-bough crowns with smooth spherical vertex normals
 * - Subsurface translucency tinting so shadows stay rich, never harsh/black
 * - Forking woody trunks visible underneath Umbrella Pines & Coastal Oaks
 * - Tight feathered Italian Cypress spires & soft manicured garden hedges
 * - Full arching 18-frond hero palms with waxy leaf sheen & gentle breeze sway
 */
export function createPolishedFoliage(terrainHeight) {
  const group = new THREE.Group();
  group.name = 'mediterranean_foliage';
  const rand = seededRand(777);
  const swayCrowns = [];

  // Rich botanical leaf textures
  const oakTex = createRichLeafTexture(
    ['#1d3212', '#2c4c1b', '#3e6625', '#557d2f', '#72983f'],
    101,
    'oak'
  );
  const oliveTex = createRichLeafTexture(
    ['#2a371f', '#3f5130', '#586c43', '#738859', '#92a475'],
    202,
    'olive'
  );
  const pineTex = createRichLeafTexture(
    ['#18290f', '#263f18', '#385823', '#4d712d', '#668a39'],
    303,
    'pine'
  );
  const palmTex = createPalmFrondTexture();

  const oakMat = createSubsurfaceLeafMaterial(oakTex, '#ffffff', '#8ab045');
  const oakSunMat = createSubsurfaceLeafMaterial(oakTex, '#e5ebb8', '#a5c255');
  const oliveMat = createSubsurfaceLeafMaterial(oliveTex, '#ffffff', '#94a86e');
  const pineMat = createSubsurfaceLeafMaterial(pineTex, '#ffffff', '#72943f');
  const cypressMat = createSubsurfaceLeafMaterial(pineTex, '#b4c9a0', '#638044');

  const palmMat = new THREE.MeshStandardMaterial({
    map: palmTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.54,
    metalness: 0.04,
  });
  const dryPalmMat = new THREE.MeshStandardMaterial({
    map: palmTex,
    color: '#c9b87a',
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });

  const barkMat = new THREE.MeshStandardMaterial({ color: '#594836', roughness: 0.96 });
  const pineBarkMat = new THREE.MeshStandardMaterial({ color: '#6e4e37', roughness: 0.95 });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#78624a', roughness: 0.95 });

  const makeDepth = (map) =>
    new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map,
      alphaTest: 0.44,
    });
  const oakDepth = makeDepth(oakTex);
  const oliveDepth = makeDepth(oliveTex);
  const pineDepth = makeDepth(pineTex);

  // 1. Foreground Gravel Planter Beds with neat stone edging
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#dfd8ca', roughness: 0.96 });
  for (const b of [
    { x: -13.1, z: 5.5, w: 3.2, d: 2.8 },
    { x: 6.4, z: 5.2, w: 2.9, d: 2.6 },
    { x: 15.8, z: 8.6, w: 4.5, d: 3.6 },
  ]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.08, b.d), gravelMat);
    bed.position.set(b.x, 0.02, b.z);
    bed.receiveShadow = true;
    group.add(bed);
  }

  // 2. Hero Terrace Palms & Agaves (matching exact photo placement!)
  [
    { x: -13.2, z: 5.3, h: 1.65, f: 16, s: 11 },
    { x: -12.2, z: 6.1, h: 0.92, f: 14, s: 12 },
    { x: 6.2, z: 4.95, h: 2.75, f: 19, s: 13 },
    { x: 7.05, z: 5.65, h: 0.98, f: 13, s: 14 },
    { x: 16.5, z: 8.7, h: 3.05, f: 19, s: 15 },
    { x: 14.5, z: 7.85, h: 1.4, f: 15, s: 16 },
    { x: -18.6, z: 2.4, h: 3.25, f: 18, s: 17 },
  ].forEach((p, i) => {
    const palm = createRealisticPalm(p.h, p.f, p.s, palmMat, dryPalmMat, palmTrunkMat);
    palm.group.position.set(p.x, terrainHeight(p.x, p.z), p.z);
    group.add(palm.group);
    swayCrowns.push({ obj: palm.crown, phase: i * 1.4, amp: 0.024 });
  });

  [
    { x: -12.8, z: 4.75, s: 0.96 },
    { x: -13.9, z: 5.95, s: 0.72 },
    { x: 5.8, z: 5.75, s: 0.88 },
    { x: 15.2, z: 9.25, s: 1.2 },
    { x: 16.1, z: 7.75, s: 0.88 },
  ].forEach((a, i) => {
    const ag = createAgaveCluster(a.s, 40 + i);
    ag.position.set(a.x, terrainHeight(a.x, a.z), a.z);
    group.add(ag);
  });

  // 3. Shared volumetric bough geometries
  const oakCrownGeo = createVolumetricFoliageClusterGeo(10, 1.75);
  const pineCrownGeo = createVolumetricFoliageClusterGeo(11, 2.05);
  const shrubGeo = createVolumetricFoliageClusterGeo(8, 1.05);
  const oakTrunkGeo = createBranchingTrunkGeo(3, 2.6, 1.25, 0.22);
  const pineTrunkGeo = createBranchingTrunkGeo(4, 3.6, 1.65, 0.24);
  const straightTrunkGeo = new THREE.CylinderGeometry(0.11, 0.20, 3.2, 6);
  straightTrunkGeo.translate(0, 1.6, 0);

  const oakMats = [];
  const oakSunMats = [];
  const oliveMats = [];
  const pineMats = [];
  const shrubMats = [];
  const shrubOliveMats = [];
  const oakTrunkMats = [];
  const pineTrunkMats = [];
  const cypTrunkMats = [];
  const cypMats = [];

  // Lush hillside forest (denser midground & softly covering the hill behind the villa)
  const treeCount = 245;
  for (let i = 0; i < treeCount; i++) {
    let x, z;
    const band = rand();
    if (band < 0.72) {
      x = (rand() - 0.5) * 144;
      z = -8.2 - rand() * 52;
    } else if (band < 0.86) {
      x = -18.5 - rand() * 38;
      z = -24 + rand() * 42;
    } else {
      x = 18.5 + rand() * 38;
      z = -24 + rand() * 40;
    }

    const by = terrainHeight(x, z);
    const kind = rand();

    if (kind < 0.26) {
      // Iconic Mediterranean Stone / Umbrella Pine
      const hs = 0.95 + rand() * 0.55;
      const ws = 1.08 + rand() * 0.48;
      pineTrunkMats.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, by - 0.18, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.12, rand() * 6.28, (rand() - 0.5) * 0.12)),
          new THREE.Vector3(ws * 0.9, hs, ws * 0.9)
        )
      );
      // Wide layered umbrella needle dome
      for (let t = 0; t < 2; t++) {
        const s = ws * (t === 0 ? 1.18 : 0.90);
        pineMats.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(
              x + (t === 1 ? (rand() - 0.5) * 0.95 : 0),
              by + hs * 3.75 + t * 0.85,
              z + (t === 1 ? (rand() - 0.5) * 0.95 : 0)
            ),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * 6.28, 0)),
            new THREE.Vector3(s * 1.28, s * 0.56, s * 1.28)
          )
        );
      }
    } else {
      // Multi-puff Coastal Oak / Olive Tree
      const sc = 0.85 + rand() * 0.82;
      oakTrunkMats.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, by - 0.18, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.14, rand() * 6.28, (rand() - 0.5) * 0.14)),
          new THREE.Vector3(sc * 0.82, sc * 0.88, sc * 0.82)
        )
      );
      const list = kind < 0.54 ? oakMats : kind < 0.78 ? oliveMats : oakSunMats;
      const puffs = 2 + Math.floor(rand() * 2);
      for (let p = 0; p < puffs; p++) {
        const ox = p === 0 ? 0 : (rand() - 0.5) * 2.1 * sc;
        const oz = p === 0 ? 0 : (rand() - 0.5) * 2.1 * sc;
        const oy = by + (2.0 + p * 0.85 + rand() * 0.35) * sc;
        const ps = (0.78 + rand() * 0.42) * sc;
        list.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(x + ox, oy, z + oz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.2, rand() * 6.28, (rand() - 0.5) * 0.2)),
            new THREE.Vector3(ps, ps * (0.78 + rand() * 0.22), ps)
          )
        );
      }
    }
  }

  // Lush hillside maquis shrubs, hedges & soft foundation planting along retaining walls
  for (let i = 0; i < 95; i++) {
    const mode = i < 28 ? -1 : i < 56 ? 1 : 0;
    const x =
      mode === 0
        ? (rand() - 0.5) * 70
        : mode * (15.8 + rand() * 14);
    const z =
      mode === 0
        ? -6.6 - rand() * 4.8
        : -6.5 + rand() * 20.5;
    const by = terrainHeight(x, z);
    const s = 0.65 + rand() * 0.65;
    const target = i % 3 === 0 ? shrubOliveMats : shrubMats;
    target.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, by + s * 0.42, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * 6.28, 0)),
        new THREE.Vector3(s * 1.18, s * 0.72, s * 1.18)
      )
    );
  }

  // Tall slender Italian Cypress spires (sculpted overlapping narrow leaf tufts)
  [
    [-22.5, -16], [-18.5, -23], [-10.5, -19], [-5.2, -25], [3.5, -22],
    [13.2, -18.5], [20.5, -13.5], [24.8, -21], [19.5, -5.5], [-24.5, -3.5],
    [-16.2, -29], [8.5, -29], [28.0, -25], [-31.0, -19], [0.8, -32],
  ].forEach(([cx, cz]) => {
    const by = terrainHeight(cx, cz);
    const h = 6.5 + rand() * 3.2;
    cypTrunkMats.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(cx, by - 0.1, cz),
        new THREE.Quaternion(),
        new THREE.Vector3(0.7, h / 3.4, 0.7)
      )
    );
    const tiers = 9;
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1);
      const rad = Math.sin(Math.pow(1 - f, 0.65) * Math.PI * 0.58 + 0.14) * 0.58;
      cypMats.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(cx, by + 0.95 + f * (h - 1.15), cz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t * 0.85, 0)),
          new THREE.Vector3(rad, rad * 1.55 + 0.25, rad)
        )
      );
    }
  });

  const addInst = (geo, mat, list, depthMat = null) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, idx) => mesh.setMatrixAt(idx, m));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (depthMat) mesh.customDepthMaterial = depthMat;
    group.add(mesh);
  };

  addInst(oakTrunkGeo, barkMat, oakTrunkMats);
  addInst(pineTrunkGeo, pineBarkMat, pineTrunkMats);
  addInst(straightTrunkGeo, barkMat, cypTrunkMats);
  addInst(oakCrownGeo, oakMat, oakMats, oakDepth);
  addInst(oakCrownGeo, oakSunMat, oakSunMats, oakDepth);
  addInst(oakCrownGeo, oliveMat, oliveMats, oliveDepth);
  addInst(pineCrownGeo, pineMat, pineMats, pineDepth);
  addInst(shrubGeo, oakSunMat, shrubMats, oakDepth);
  addInst(shrubGeo, oliveMat, shrubOliveMats, oliveDepth);
  addInst(shrubGeo, cypressMat, cypMats, pineDepth);

  // Detailed Provençal hillside villas peeking through the trees (with windows, shutters & night glow!)
  const wallMat = new THREE.MeshStandardMaterial({ color: '#ddd0ba', roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#b57b52', roughness: 0.88 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#5c6b58', roughness: 0.82 });
  const cottageWinMat = new THREE.MeshBasicMaterial({ color: '#2b3642' });
  [
    { x: -34, z: -26, s: 1.0, ry: 0.18 },
    { x: -7, z: -36, s: 0.85, ry: -0.12 },
    { x: 29, z: -29, s: 1.1, ry: -0.25 },
  ].forEach((h) => {
    const by = terrainHeight(h.x, h.z);
    const cottage = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(5.2 * h.s, 2.4 * h.s, 3.6 * h.s), wallMat);
    box.position.y = 1.2 * h.s;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2 * h.s, 1.35 * h.s, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1.0, 0.78);
    roof.position.y = 2.95 * h.s;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45 * h.s, 0.9 * h.s, 0.45 * h.s), wallMat);
    chimney.position.set(1.4 * h.s, 3.15 * h.s, 0.2 * h.s);
    cottage.add(box, roof, chimney);

    // Recessed front windows with Provençal sage shutters
    for (const wx of [-1.45, 0.0, 1.45]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.62 * h.s, 0.85 * h.s), cottageWinMat);
      win.position.set(wx * h.s, 1.35 * h.s, 1.82 * h.s);
      cottage.add(win);
      for (const sd of [-0.46, 0.46]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.24 * h.s, 0.88 * h.s, 0.05 * h.s), shutterMat);
        sh.position.set((wx + sd) * h.s, 1.35 * h.s, 1.81 * h.s);
        cottage.add(sh);
      }
    }

    cottage.position.set(h.x, by - 0.35, h.z);
    cottage.rotation.y = h.ry;
    group.add(cottage);
  });

  function setMood(moodKey) {
    if (moodKey === 'midday') cottageWinMat.color.set('#2c3a47');
    else if (moodKey === 'sunset') cottageWinMat.color.set('#e8a45c');
    else cottageWinMat.color.set('#ffd27d');
  }

  function update(time) {
    for (const item of swayCrowns) {
      item.obj.rotation.z = Math.sin(time * 0.95 + item.phase) * item.amp;
      item.obj.rotation.x = Math.cos(time * 0.72 + item.phase) * item.amp * 0.6;
    }
  }

  return { group, update, setMood };
}
