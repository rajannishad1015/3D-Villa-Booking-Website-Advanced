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

/** Single curved 3-blade grass tuft geometry (lightweight & lush in InstancedMesh!) */
function createGrassTuftGeo() {
  const positions = [];
  const normals = [];
  const indices = [];
  let vOff = 0;

  const blades = [
    { ox: -0.05, oz: 0.0, rot: 0.0, tilt: 0.16, h: 0.16, w: 0.024 },
    { ox: 0.05, oz: 0.03, rot: 2.1, tilt: 0.22, h: 0.19, w: 0.022 },
    { ox: 0.0, oz: -0.05, rot: 4.1, tilt: 0.18, h: 0.14, w: 0.026 },
  ];

  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();

  for (const b of blades) {
    q.setFromEuler(new THREE.Euler(b.tilt, b.rot, 0));
    const hw = b.w * 0.5;
    const localVerts = [
      new THREE.Vector3(-hw, 0, 0),
      new THREE.Vector3(hw, 0, 0),
      new THREE.Vector3(-hw * 0.55, b.h * 0.58, b.h * 0.10),
      new THREE.Vector3(hw * 0.55, b.h * 0.58, b.h * 0.10),
      new THREE.Vector3(0, b.h, b.h * 0.26),
    ];
    for (const lv of localVerts) {
      v.copy(lv).applyQuaternion(q);
      positions.push(v.x + b.ox, v.y, v.z + b.oz);
      normals.push(0, 1, 0); // Soft upward normal so grass blends smoothly with terrain sun
    }
    indices.push(
      vOff + 0, vOff + 1, vOff + 2,
      vOff + 1, vOff + 3, vOff + 2,
      vOff + 2, vOff + 3, vOff + 4
    );
    vOff += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Adds rich ground-level surface storytelling so nothing looks flat or bare:
 * - 1,800 instanced 3D grass blade tufts across lawn seams, stepping stones & edges
 * - Subtle stone edging curbs framing the main terrace, stepping pavers & pool deck
 * - French lavender & pale ornamental grass flower beds flanking the villa
 * - Front infinity pool catch-basin river-pebble trench + low planting border
 * - Scattered small limestone pebbles along the left gravel drive & planter beds
 */
export function createGroundDetails(terrainHeight) {
  const group = new THREE.Group();
  group.name = 'ground_surface_details';
  const rand = seededRand(31415);

  // Skip placing grass directly on hardscape slabs/pool
  const isHardscape = (x, z) => {
    // Main villa terrace
    if (x > -14.3 && x < 14.3 && z > -6.1 && z < 5.3) return true;
    // Right terrace extension
    if (x > 9.5 && x < 14.9 && z > 1.1 && z < 5.7) return true;
    // Pool deck + pool
    if (x > -13.3 && x < 13.3 && z > 9.3 && z < 19.2) return true;
    // Lower-right fire-pit lounge
    if (x > 11.9 && x < 18.9 && z > 11.3 && z < 19.1) return true;
    // Stepping stones (2 rows x 3 pavers)
    for (const sx of [-2.5, 2.1]) {
      for (const sz of [6.05, 7.30, 8.55]) {
        if (Math.abs(x - sx) < 0.78 && Math.abs(z - sz) < 0.42) return true;
      }
    }
    // Gravel planter beds
    if (x > -14.8 && x < -11.4 && z > 4.0 && z < 7.0) return true;
    if (x > 4.9 && x < 7.9 && z > 3.8 && z < 6.6) return true;
    if (x > 13.5 && x < 18.1 && z > 6.7 && z < 10.5) return true;
    return false;
  };

  // === 1. INSTANCED 3D GRASS TUFTS ACROSS LAWN & EDGES ===
  const tuftGeo = createGrassTuftGeo();
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#639134',
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const grassDarkMat = new THREE.MeshStandardMaterial({
    color: '#4c7626',
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const lightTufts = [];
  const darkTufts = [];
  const dummy = new THREE.Object3D();

  // Dense lush tufts right between villa terrace & pool deck + along flanks + front slope
  const pushTuft = (x, z, scale = 1.0) => {
    if (isHardscape(x, z)) return;
    const y = terrainHeight(x, z) - 0.01;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(
      scale * (0.85 + rand() * 0.55),
      scale * (0.72 + rand() * 0.72),
      scale * (0.85 + rand() * 0.55)
    );
    dummy.updateMatrix();
    (rand() > 0.46 ? lightTufts : darkTufts).push(dummy.matrix.clone());
  };

  // Lawn corridor between main terrace & pool deck (Z = 5.2 .. 9.5)
  for (let i = 0; i < 650; i++) {
    pushTuft((rand() - 0.5) * 38, 5.1 + rand() * 4.6, 0.85);
  }
  // Wide flanking lawns left & right
  for (let i = 0; i < 950; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    const x = side * (13.0 + rand() * 14.5);
    const z = -5.5 + rand() * 27.5;
    pushTuft(x, z, 1.0 + rand() * 0.35);
  }
  // Foreground slope below infinity pool
  for (let i = 0; i < 420; i++) {
    pushTuft((rand() - 0.5) * 52, 19.3 + rand() * 14.0, 1.15);
  }

  for (const [list, mat] of [
    [lightTufts, grassMat],
    [darkTufts, grassDarkMat],
  ]) {
    if (!list.length) continue;
    const inst = new THREE.InstancedMesh(tuftGeo, mat, list.length);
    list.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.receiveShadow = true;
    group.add(inst);
  }

  // === 2. CRISP LANDSCAPE STONE EDGING & FRONT INFINITY CATCH BASIN ===
  const curbMat = new THREE.MeshStandardMaterial({
    color: '#d9d2c4',
    roughness: 0.82,
    metalness: 0.02,
  });
  const slateBasinMat = new THREE.MeshStandardMaterial({
    color: '#343c42',
    roughness: 0.72,
    metalness: 0.10,
  });
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: '#767a7d',
    roughness: 0.90,
  });

  // Subtle raised stone framing strips along main terrace front & stepping stone shadows
  const addCurb = (x, y, z, w, h, d, mat = curbMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
  };
  // Main terrace front lip border
  addCurb(0, 0.03, 5.24, 28.6, 0.06, 0.14);
  // Pool deck perimeter curbing
  addCurb(-10.8, 0.025, 9.36, 4.9, 0.05, 0.14);
  addCurb(10.8, 0.025, 9.36, 4.9, 0.05, 0.14);
  addCurb(-13.25, 0.025, 14.2, 0.14, 0.05, 9.7);
  addCurb(13.25, 0.025, 10.4, 0.14, 0.05, 2.2);

  // Dark river-pebble infinity catch trough right along front base of pool weir wall
  addCurb(0, -1.62, 19.62, 17.5, 0.14, 1.05, pebbleMat);
  addCurb(0, -1.55, 20.18, 17.7, 0.24, 0.18, slateBasinMat);

  // Decorative recessed gravel borders around the pool deck's left & right corners
  const gravelStripMat = new THREE.MeshStandardMaterial({ color: '#ddd5c6', roughness: 0.96 });
  for (const [gx, gz, gw, gd] of [
    [-14.2, 14.2, 1.6, 9.4],
    [19.7, 15.2, 1.4, 7.6],
  ]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.05, gd), gravelStripMat);
    strip.position.set(gx, 0.005, gz);
    strip.receiveShadow = true;
    group.add(strip);
  }

  // === 3. BOTANICAL FRENCH LAVENDER & WHITE MEDITERRANEAN BORDER FLOWERS ===
  // Helper: merges curved sage-green leaf blades into a feathery lavender base tuft
  function createLavenderBaseGeo() {
    const pos = [];
    const norm = [];
    const idx = [];
    let off = 0;
    const blades = 16;
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    for (let i = 0; i < blades; i++) {
      const yaw = (i / blades) * Math.PI * 2 + (i % 2) * 0.18;
      const tilt = 0.42 + (i % 3) * 0.24;
      const h = 0.22 + (i % 2) * 0.08;
      const w = 0.032;
      q.setFromEuler(new THREE.Euler(tilt, yaw, 0));
      const lv = [
        new THREE.Vector3(-w * 0.5, 0, 0),
        new THREE.Vector3(w * 0.5, 0, 0),
        new THREE.Vector3(-w * 0.35, h * 0.55, h * 0.10),
        new THREE.Vector3(w * 0.35, h * 0.55, h * 0.10),
        new THREE.Vector3(0, h, h * 0.28),
      ];
      for (const p of lv) {
        v.copy(p).applyQuaternion(q);
        pos.push(v.x, v.y, v.z);
        norm.push(0, 1, 0);
      }
      idx.push(off, off + 1, off + 2, off + 1, off + 3, off + 2, off + 2, off + 3, off + 4);
      off += 5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setIndex(idx);
    return g;
  }

  // Helper: authentic slender lavender stem + tiered tapering violet floret whorls
  function createLavenderSpikeGeo() {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];
    let off = 0;

    const cStem = new THREE.Color('#5a7552');
    const cDeep = new THREE.Color('#4f3685');
    const cMid = new THREE.Color('#775db0');
    const cTip = new THREE.Color('#a48cd4');

    const pushGeo = (g, tint) => {
      g.computeVertexNormals();
      const pA = g.attributes.position;
      const nA = g.attributes.normal;
      const iA = g.index;
      for (let i = 0; i < pA.count; i++) {
        pos.push(pA.getX(i), pA.getY(i), pA.getZ(i));
        norm.push(nA.getX(i), nA.getY(i), nA.getZ(i));
        col.push(tint.r, tint.g, tint.b);
      }
      if (iA) {
        for (let i = 0; i < iA.count; i++) idx.push(iA.getX(i) + off);
      } else {
        for (let i = 0; i < pA.count; i++) idx.push(off + i);
      }
      off += pA.count;
      g.dispose();
    };

    // Thin tapered green stalk
    const stalk = new THREE.CylinderGeometry(0.005, 0.009, 0.34, 5);
    stalk.translate(0, 0.17, 0);
    pushGeo(stalk, cStem);

    // 6 tiered whorls of tiny pointed purple buds tapering gracefully to the tip
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1);
      const y = 0.25 + f * 0.17;
      const r = (1.0 - f * 0.56) * 0.022;
      const buds = t === tiers - 1 ? 2 : 4;
      const c = t < 2 ? cDeep : t < 4 ? cMid : cTip;
      for (let b = 0; b < buds; b++) {
        const a = (b / buds) * Math.PI * 2 + t * 0.78;
        const bud = new THREE.ConeGeometry(r * 0.78, r * 2.15, 5);
        bud.rotateX(0.32);
        bud.rotateY(a);
        bud.translate(Math.cos(a) * r * 0.65, y, Math.sin(a) * r * 0.65);
        pushGeo(bud, c);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }

  // Helper: delicate white Mediterranean agapanthus / blossom umbel stem
  function createWhiteBlossomGeo() {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];
    let off = 0;
    const cStem = new THREE.Color('#4f7045');
    const cPetal = new THREE.Color('#f7f4ec');
    const cHeart = new THREE.Color('#e2d69f');

    const pushGeo = (g, tint) => {
      g.computeVertexNormals();
      const pA = g.attributes.position;
      const nA = g.attributes.normal;
      const iA = g.index;
      for (let i = 0; i < pA.count; i++) {
        pos.push(pA.getX(i), pA.getY(i), pA.getZ(i));
        norm.push(nA.getX(i), nA.getY(i), nA.getZ(i));
        col.push(tint.r, tint.g, tint.b);
      }
      if (iA) {
        for (let i = 0; i < iA.count; i++) idx.push(iA.getX(i) + off);
      } else {
        for (let i = 0; i < pA.count; i++) idx.push(off + i);
      }
      off += pA.count;
      g.dispose();
    };

    const stalk = new THREE.CylinderGeometry(0.006, 0.010, 0.30, 5);
    stalk.translate(0, 0.15, 0);
    pushGeo(stalk, cStem);

    // Radiating tiny starry white blossoms forming an airy dome
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bloom = new THREE.OctahedronGeometry(0.022, 0);
      bloom.scale(1.2, 0.65, 1.2);
      bloom.translate(Math.cos(a) * 0.032, 0.31 + (i % 2) * 0.018, Math.sin(a) * 0.032);
      pushGeo(bloom, cPetal);
    }
    const core = new THREE.OctahedronGeometry(0.018, 0);
    core.translate(0, 0.33, 0);
    pushGeo(core, cHeart);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }

  const baseGeo = createLavenderBaseGeo();
  const lavSpikeGeo = createLavenderSpikeGeo();
  const whiteStemGeo = createWhiteBlossomGeo();

  const sageMat = new THREE.MeshStandardMaterial({
    color: '#637a5b',
    roughness: 0.90,
    side: THREE.DoubleSide,
  });
  const lavSpikeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.0,
  });
  const whiteStemMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.0,
  });

  const baseMats = [];
  const lavSpikeMats = [];
  const whiteStemMats = [];

  const plantCluster = (cx, cz, count = 6, type = 'lavender') => {
    for (let i = 0; i < count; i++) {
      const px = cx + (rand() - 0.5) * 1.15;
      const pz = cz + (rand() - 0.5) * 1.15;
      const py = terrainHeight(px, pz);
      const s = 0.82 + rand() * 0.45;

      // Silvery-sage spiky foliage base tuft
      dummy.position.set(px, py + 0.01, pz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(s * 1.15, s, s * 1.15);
      dummy.updateMatrix();
      baseMats.push(dummy.matrix.clone());

      // Fan of 11 delicate slender flower stems radiating outward from each mound
      const target = type === 'lavender' ? lavSpikeMats : whiteStemMats;
      const stemCount = type === 'lavender' ? 12 : 7;
      for (let b = 0; b < stemCount; b++) {
        const yaw = (b / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.38;
        const tilt = 0.14 + rand() * 0.46;
        const hScale = s * (0.85 + rand() * 0.48);
        dummy.position.set(
          px + Math.cos(yaw) * 0.04,
          py + 0.04,
          pz + Math.sin(yaw) * 0.04
        );
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(tilt, yaw, (rand() - 0.5) * 0.12);
        dummy.scale.set(hScale, hScale, hScale);
        dummy.updateMatrix();
        target.push(dummy.matrix.clone());
      }
    }
  };

  // Curated Mediterranean beds flanking the villa, gravel strips & front lawn corners
  plantCluster(-14.2, 11.4, 7, 'lavender');
  plantCluster(-14.2, 14.5, 6, 'white');
  plantCluster(-14.2, 17.5, 7, 'lavender');
  plantCluster(-13.6, 5.9, 5, 'lavender');
  plantCluster(-16.6, 2.2, 8, 'lavender');
  plantCluster(-17.8, 4.4, 6, 'white');
  plantCluster(6.5, 5.7, 5, 'white');
  plantCluster(15.2, 7.6, 7, 'lavender');
  plantCluster(17.1, 9.4, 6, 'white');
  plantCluster(19.7, 13.0, 6, 'lavender');
  plantCluster(19.7, 17.0, 7, 'white');
  plantCluster(-9.6, 20.4, 6, 'lavender');
  plantCluster(9.6, 20.4, 6, 'lavender');

  const addInst = (geo, mat, list) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  addInst(baseGeo, sageMat, baseMats);
  addInst(lavSpikeGeo, lavSpikeMat, lavSpikeMats);
  addInst(whiteStemGeo, whiteStemMat, whiteStemMats);

  // === 4. SCATTERED RIVER PEBBLES & GARDEN STONES ===
  const smallStoneGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const stoneMats = [];
  for (let i = 0; i < 160; i++) {
    let sx, sz;
    if (i < 50) {
      sx = -14.2 + (rand() - 0.5) * 1.4;
      sz = 9.8 + rand() * 8.8;
    } else if (i < 95) {
      sx = -13.1 + (rand() - 0.5) * 2.8;
      sz = 5.5 + (rand() - 0.5) * 2.4;
    } else if (i < 130) {
      sx = 15.8 + (rand() - 0.5) * 4.0;
      sz = 8.6 + (rand() - 0.5) * 3.0;
    } else {
      sx = -16.5 - rand() * 14.0;
      sz = 1.5 + (rand() - 0.5) * 4.2;
    }
    const sy = terrainHeight(sx, sz) + 0.03;
    const s = 0.55 + rand() * 0.9;
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(s * 1.2, s * 0.55, s);
    dummy.updateMatrix();
    stoneMats.push(dummy.matrix.clone());
  }
  addInst(smallStoneGeo, curbMat, stoneMats);

  return group;
}
