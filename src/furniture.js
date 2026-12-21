import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Procedural Sunbrella / bouclé outdoor fabric weave + bump map */
function createFabricTextures(baseHex = '#f1ede6', seed = 1) {
  const rand = mulberry32(seed);
  const size = 256;
  const cCol = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cCol.width = cBump.width = size;
  cCol.height = cBump.height = size;
  const ctx = cCol.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      const alpha = 0.03 + rand() * 0.04;
      ctx.fillStyle = alt ? `rgba(255,255,255,${alpha})` : `rgba(110,100,88,${alpha})`;
      ctx.fillRect(x, y, alt ? 3 : 2, alt ? 2 : 3);

      const bv = alt ? 142 + Math.floor(rand() * 20) : 102 + Math.floor(rand() * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/** Procedural warm oiled teak wood plank grain + bump map */
function createTeakTextures() {
  const rand = mulberry32(99);
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cCol.width = cBump.width = size;
  cCol.height = cBump.height = size;
  const ctx = cCol.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = '#9c7348';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Subtle plank bands
  const planks = 6;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const shade = Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${156 + shade}, ${115 + Math.floor(shade * 0.7)}, ${72 + Math.floor(shade * 0.5)})`;
    ctx.fillRect(0, p * ph + 2, size, ph - 4);

    // Fine wood grain fibers
    for (let g = 0; g < 65; g++) {
      const gy = p * ph + 4 + rand() * (ph - 8);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(72,46,24,0.16)' : 'rgba(215,176,130,0.14)';
      ctx.lineWidth = 1 + rand() * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33, gy + (rand() - 0.5) * 6,
        size * 0.66, gy + (rand() - 0.5) * 6,
        size, gy
      );
      ctx.stroke();

      bCtx.strokeStyle = rand() > 0.5 ? '#6e6e6e' : '#a0a0a0';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(size, gy);
      bCtx.stroke();
    }

    // Crisp recessed plank seam
    ctx.fillStyle = 'rgba(42,26,12,0.52)';
    ctx.fillRect(0, p * ph, size, 2.5);
    bCtx.fillStyle = '#252525';
    bCtx.fillRect(0, p * ph, size, 3);
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/**
 * Replaces blocky CAD furniture placeholders with Blender ArchViz–grade
 * rounded, beveled, multi-cushion luxury outdoor & interior furniture:
 * - Minotti-style teak-platform modular L-sofa + ottomans + styled coffee table
 * - 12-seat sculpted teak dining table + designer ergonomic armchairs + place settings
 * - 8 contoured poolside loungers + bolster pillows + folded spa towels + pedestal tables
 * - 4 club armchairs on upper balconies + luxury interior sofas & turned-down beds
 * - Sunken fire-pit L-sectional + concrete lava-rock fire table with live flicker flames
 */
export function createLuxuryFurniture() {
  const group = new THREE.Group();
  group.name = 'luxury_archviz_furniture';

  const linenTex = createFabricTextures('#f4f1eb', 11);
  const taupeTex = createFabricTextures('#b7ada0', 22);
  const sandTex = createFabricTextures('#d9cfc0', 33);
  const charcoalTex = createFabricTextures('#4f5154', 44);
  const teakTex = createTeakTextures();

  // Tactile PBR materials (using MeshPhysicalMaterial sheen for soft velvet/bouclé cushion feel!)
  const linenMat = new THREE.MeshPhysicalMaterial({
    map: linenTex.map,
    bumpMap: linenTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#fffdf8'),
  });
  const taupeMat = new THREE.MeshPhysicalMaterial({
    map: taupeTex.map,
    bumpMap: taupeTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.90,
    sheen: 0.4,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color('#e6dfd5'),
  });
  const sandMat = new THREE.MeshPhysicalMaterial({
    map: sandTex.map,
    bumpMap: sandTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.90,
    sheen: 0.4,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color('#f5efe5'),
  });
  const charcoalMat = new THREE.MeshPhysicalMaterial({
    map: charcoalTex.map,
    bumpMap: charcoalTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.88,
    sheen: 0.35,
    sheenRoughness: 0.75,
  });
  const towelMat = new THREE.MeshPhysicalMaterial({
    color: '#fdfcfa',
    bumpMap: linenTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.96,
    sheen: 0.55,
    sheenRoughness: 0.85,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    map: teakTex.map,
    bumpMap: teakTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.62,
    metalness: 0.02,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#2c2b29',
    roughness: 0.34,
    metalness: 0.78,
  });
  const whiteFrameMat = new THREE.MeshStandardMaterial({
    color: '#edeae4',
    roughness: 0.36,
    metalness: 0.25,
  });
  const travertineTopMat = new THREE.MeshStandardMaterial({
    color: '#ede6da',
    roughness: 0.48,
    metalness: 0.03,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#cec8be',
    roughness: 0.84,
    metalness: 0.0,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: '#e8e2d8',
    roughness: 0.28,
    metalness: 0.04,
  });
  const glassCupMat = new THREE.MeshPhysicalMaterial({
    color: '#dcebf0',
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.48,
    reflectivity: 1.0,
  });
  const lavaRockMat = new THREE.MeshStandardMaterial({
    color: '#2a2826',
    roughness: 0.96,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#ff942e',
    transparent: true,
    opacity: 0.92,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: '#ffe89c',
    transparent: true,
    opacity: 0.95,
  });

  // Helper to enable shadows on added meshes
  const addShadow = (obj) => {
    obj.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return obj;
  };

  // Realistic cloth-simulated plump pillow geometry (pinched seams, soft belly, subtle top dimple)
  function createPlumpPillowGeo(w = 0.44, h = 0.38, d = 0.14) {
    const geo = new THREE.BoxGeometry(w, h, d, 12, 12, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      let y = p.getY(i);
      let z = p.getZ(i);
      const nx = x / (w * 0.5); // -1 .. 1
      const ny = y / (h * 0.5); // -1 .. 1
      const nz = z / (d * 0.5); // -1 .. 1

      // Soft puffy center bulge tapering tightly into pinched stitched edges
      const edgeX = Math.max(0, 1.0 - nx * nx);
      const edgeY = Math.max(0, 1.0 - ny * ny);
      const puff = Math.pow(edgeX * edgeY, 0.42);
      z = nz * (d * 0.5) * (0.14 + 0.96 * puff);

      // Gentle rounded corners & classic slight pillow-chop top dip
      const cornerPinch = 1.0 - 0.08 * (nx * nx * ny * ny);
      x *= cornerPinch;
      y *= cornerPinch;
      if (ny > 0.35) {
        y -= (1.0 - nx * nx) * 0.018 * (ny - 0.35);
      }

      // Soft outward drape curve at bottom seat contact
      z -= (1.0 - edgeY) * 0.012 * (ny < 0 ? 1 : -0.4);
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted plush cushion with soft pillowed top crown (feels heavy & seated, never boxy)
  function createPlushCushionGeo(w, h, d, isBack = false) {
    const geo = new THREE.BoxGeometry(w, h, d, 12, 6, 10);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      let y = p.getY(i);
      let z = p.getZ(i);
      const nx = x / (w * 0.5);
      const ny = y / (h * 0.5);
      const nz = z / (d * 0.5);

      const roundX = Math.max(0, 1.0 - Math.pow(Math.abs(nx), 3.4));
      const roundZ = Math.max(0, 1.0 - Math.pow(Math.abs(nz), 3.4));
      const roundY = Math.max(0, 1.0 - Math.pow(Math.abs(ny), 3.2));
      const crown = Math.pow(roundX * roundZ, 0.28);

      if (isBack) {
        z *= 0.80 + 0.28 * Math.pow(roundX * roundY, 0.30);
        y *= 0.88 + 0.14 * Math.pow(roundX * roundZ, 0.25);
        x *= 0.94 + 0.06 * Math.pow(roundY * roundZ, 0.30);
      } else {
        // Seat cushion: flat grounded base, plump rounded top crown & soft rolled front knee edge
        const topMask = ny > 0 ? 1.0 : 0.32;
        y = y * (1.0 - (1.0 - crown) * 0.34 * topMask);
        z *= 0.93 + 0.07 * roundY;
        x *= 0.94 + 0.06 * roundY;
      }
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Softly draped woven throw blanket folded casually over a sofa seat
  function createThrowBlanket(w = 0.56, d = 0.84, mat = sandMat) {
    const geo = new THREE.PlaneGeometry(w, d, 10, 18);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const t = (z + d * 0.5) / d; // 0 = back, 1 = front drape
      let y = 0.02 + Math.sin(x * 16.0) * 0.008;
      let nz = z;
      if (t > 0.68) {
        const drop = (t - 0.68) / 0.32;
        y -= drop * drop * 0.22;
        nz -= drop * 0.06;
      }
      p.setXYZ(i, x, y, nz);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat.clone());
    m.material.side = THREE.DoubleSide;
    return m;
  }

  // Plush tilted throw pillow helper
  function makeThrowPillow(w = 0.44, h = 0.38, d = 0.14, mat = taupeMat) {
    return new THREE.Mesh(createPlumpPillowGeo(w, h, d), mat);
  }

  // Sculpted hourglass/pedestal round side table (travertine disc + bronze cone)
  function createSideTable(x, y0, z, radius = 0.26, height = 0.42) {
    const g = new THREE.Group();
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.56, radius * 0.72, 0.04, 24),
      bronzeMat
    );
    foot.position.y = 0.02;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.22, radius * 0.36, height - 0.08, 20),
      bronzeMat
    );
    stem.position.y = height * 0.5;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.96, 0.045, 28),
      travertineTopMat
    );
    top.position.y = height - 0.02;
    g.add(foot, stem, top);

    // Subtle glass tumbler accent
    if ((Math.round(x * 10) % 2) === 0) {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.10, 14), glassCupMat);
      glass.position.set(0.06, height + 0.05, 0.03);
      g.add(glass);
    }

    g.position.set(x, y0, z);
    return addShadow(g);
  }

  // Bespoke contoured luxury sun lounger (white frame + teak slats + multi-segment rounded mattress + bolster + folded towel)
  function createSunLounger(x, y0, z, rotY = 0) {
    const g = new THREE.Group();

    // Sleek recessed aluminum frame & tapered legs
    const legGeo = new RoundedBoxGeometry(0.055, 0.24, 0.055, 2, 0.012);
    for (const [lx, lz] of [
      [-0.31, -0.78], [0.31, -0.78],
      [-0.31, 0.78], [0.31, 0.78],
    ]) {
      const leg = new THREE.Mesh(legGeo, whiteFrameMat);
      leg.position.set(lx, 0.12, lz);
      g.add(leg);
    }
    const frame = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.075, 2.04, 3, 0.022), whiteFrameMat);
    frame.position.y = 0.25;
    g.add(frame);

    // Warm teak-slat inlay tray
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.025, 1.94, 2, 0.008), teakMat);
    tray.position.y = 0.295;
    g.add(tray);

    // Segmented plush rounded mattress (leg rest + seat + reclined backrest)
    const legPad = new THREE.Mesh(new RoundedBoxGeometry(0.70, 0.115, 0.72, 4, 0.045), linenMat);
    legPad.position.set(0, 0.365, 0.58);
    const midPad = new THREE.Mesh(new RoundedBoxGeometry(0.70, 0.115, 0.56, 4, 0.045), linenMat);
    midPad.position.set(0, 0.365, -0.04);

    // Backrest angled upright toward rear (-Z) so guest faces pool (+Z)
    const backPivot = new THREE.Group();
    backPivot.position.set(0, 0.36, -0.32);
    backPivot.rotation.x = 0.48;
    const backPad = new THREE.Mesh(new RoundedBoxGeometry(0.70, 0.11, 0.72, 4, 0.045), linenMat);
    backPad.position.set(0, 0.04, -0.35);
    backPivot.add(backPad);

    // Plush headrest bolster pillow strapped softly across upper backrest
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.50, 16), taupeMat);
    bolster.rotation.z = Math.PI / 2;
    bolster.position.set(0, 0.12, -0.58);
    backPivot.add(bolster);
    g.add(legPad, midPad, backPivot);

    // Neatly layered folded white spa towel draped on foot end
    const towel = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.045, 0.40, 3, 0.018), towelMat);
    towel.position.set(0, 0.44, 0.58);
    g.add(towel);

    g.position.set(x, y0, z);
    g.rotation.y = rotY;
    return addShadow(g);
  }

  // Bespoke modern dining chair (dark slender legs, curved teak arms, rounded seat & ergonomic back)
  function createDiningChair(x, y0, z, rotY = 0) {
    const g = new THREE.Group();
    const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.44, 8);
    for (const [lx, lz, rx, rz] of [
      [-0.20, 0.18, 0.08, 0.06],
      [0.20, 0.18, 0.08, -0.06],
      [-0.20, -0.18, -0.10, 0.06],
      [0.20, -0.18, -0.10, -0.06],
    ]) {
      const leg = new THREE.Mesh(legGeo, bronzeMat);
      leg.position.set(lx, 0.22, lz);
      leg.rotation.set(rx, 0, rz);
      g.add(leg);
    }

    // Seat frame + plush rounded linen cushion
    const pan = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.035, 0.44, 2, 0.012), bronzeMat);
    pan.position.set(0, 0.44, 0);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.075, 0.43, 3, 0.03), linenMat);
    seat.position.set(0, 0.485, 0.01);
    g.add(pan, seat);

    // Curved ergonomic backrest shell + soft cushion
    const backShell = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.26, 0.045, 3, 0.02), bronzeMat);
    backShell.position.set(0, 0.72, -0.20);
    backShell.rotation.x = -0.14;
    const backCush = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.24, 0.07, 3, 0.028), sandMat);
    backCush.position.set(0, 0.72, -0.17);
    backCush.rotation.x = -0.14;
    g.add(backShell, backCush);

    // Sleek teak armrest caps wrapping into back frame
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.028, 0.38, 2, 0.01), teakMat);
      arm.position.set(side * 0.23, 0.65, -0.02);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), bronzeMat);
      post.position.set(side * 0.22, 0.54, 0.14);
      g.add(arm, post);
    }

    g.position.set(x, y0, z);
    g.rotation.y = rotY;
    return addShadow(g);
  }

  // Bespoke club lounge armchair (upper balconies)
  function createClubArmchair(x, y0, z, rotY = 0) {
    const g = new THREE.Group();
    const legGeo = new THREE.CylinderGeometry(0.02, 0.016, 0.20, 8);
    for (const [lx, lz] of [
      [-0.34, -0.30], [0.34, -0.30], [-0.34, 0.30], [0.34, 0.30],
    ]) {
      const leg = new THREE.Mesh(legGeo, bronzeMat);
      leg.position.set(lx, 0.10, lz);
      g.add(leg);
    }
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.06, 0.74, 2, 0.018), teakMat);
    base.position.y = 0.22;
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.17, 0.64, 4, 0.055), linenMat);
    seat.position.set(0, 0.33, 0.03);
    const backFrame = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.44, 0.07, 3, 0.025), whiteFrameMat);
    backFrame.position.set(0, 0.52, -0.32);
    const backCush = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.38, 0.16, 4, 0.06), linenMat);
    backCush.position.set(0, 0.55, -0.21);
    backCush.rotation.x = -0.18;
    const pillow = makeThrowPillow(0.36, 0.28, 0.11, taupeMat);
    pillow.position.set(0.06, 0.50, -0.10);
    pillow.rotation.set(-0.26, -0.15, 0.08);
    g.add(base, seat, backFrame, backCush, pillow);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.34, 0.68, 3, 0.025), whiteFrameMat);
      arm.position.set(side * 0.37, 0.42, 0.0);
      const cap = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.03, 0.68, 2, 0.012), teakMat);
      cap.position.set(side * 0.37, 0.59, 0.0);
      g.add(arm, cap);
    }

    g.position.set(x, y0, z);
    g.rotation.y = rotY;
    return addShadow(g);
  }

  // Modular luxury sofa segment builder (floating bronze legs + teak deck + individual rounded cushions + pillows)
  function createSofaModule(width, depth, y0, hasBack = true, hasLeftArm = false, hasRightArm = false, segments = 3) {
    const g = new THREE.Group();
    // Recessed shadow plinth legs
    const legGeo = new THREE.BoxGeometry(0.07, 0.16, 0.07);
    for (const lx of [-width * 0.44, width * 0.44]) {
      for (const lz of [-depth * 0.38, depth * 0.38]) {
        const leg = new THREE.Mesh(legGeo, bronzeMat);
        leg.position.set(lx, y0 + 0.08, lz);
        g.add(leg);
      }
    }
    // Floating teak base platform
    const base = new THREE.Mesh(new RoundedBoxGeometry(width, 0.09, depth, 3, 0.02), teakMat);
    base.position.set(0, y0 + 0.19, 0);
    g.add(base);

    // Individual plump sculpted seat cushions seated firmly on teak deck
    const innerW = width - (hasLeftArm ? 0.16 : 0.03) - (hasRightArm ? 0.16 : 0.03);
    const segW = innerW / segments;
    const startX = -innerW * 0.5 + segW * 0.5 + (hasLeftArm ? 0.06 : 0) - (hasRightArm ? 0.06 : 0);
    const seatGeo = createPlushCushionGeo(segW - 0.025, 0.19, depth - 0.10, false);
    for (let i = 0; i < segments; i++) {
      const c = new THREE.Mesh(seatGeo, linenMat);
      c.position.set(startX + i * segW, y0 + 0.325, hasBack ? 0.04 : 0);
      g.add(c);
    }

    if (hasBack) {
      const backFrame = new THREE.Mesh(new RoundedBoxGeometry(width, 0.48, 0.11, 3, 0.028), whiteFrameMat);
      backFrame.position.set(0, y0 + 0.47, -depth * 0.5 + 0.065);
      g.add(backFrame);

      const backGeo = createPlushCushionGeo(segW - 0.038, 0.42, 0.19, true);
      for (let i = 0; i < segments; i++) {
        const bc = new THREE.Mesh(backGeo, linenMat);
        bc.position.set(startX + i * segW, y0 + 0.555, -depth * 0.5 + 0.205);
        bc.rotation.x = -0.18;
        g.add(bc);

        // Soft pinched throw pillows nestled naturally against back cushions
        if (i === 0 || i === segments - 1) {
          const pMat = i === 0 ? taupeMat : i % 2 === 0 ? sandMat : charcoalMat;
          const p = makeThrowPillow(0.45, 0.37, 0.145, pMat);
          p.position.set(
            startX + i * segW + (i === 0 ? -0.10 : 0.10),
            y0 + 0.505,
            -depth * 0.5 + 0.345
          );
          p.rotation.set(-0.28, i === 0 ? 0.32 : -0.28, i === 0 ? -0.07 : 0.07);
          g.add(p);
        }
      }
    }

    if (hasLeftArm) {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.40, depth - 0.06, 3, 0.03), whiteFrameMat);
      arm.position.set(-width * 0.5 + 0.07, y0 + 0.42, 0);
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.05, depth - 0.16, 2, 0.015), teakMat);
      pad.position.set(-width * 0.5 + 0.08, y0 + 0.62, 0);
      g.add(arm, pad);
    }
    if (hasRightArm) {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.40, depth - 0.06, 3, 0.03), whiteFrameMat);
      arm.position.set(width * 0.5 - 0.07, y0 + 0.42, 0);
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.05, depth - 0.16, 2, 0.015), teakMat);
      pad.position.set(width * 0.5 - 0.08, y0 + 0.62, 0);
      g.add(arm, pad);
    }

    return addShadow(g);
  }

  // Sculptural slatted teak + travertine coffee table
  function createCoffeeTable(x, y0, z, w = 1.65, d = 1.05, h = 0.34) {
    const g = new THREE.Group();
    const legGeo = new RoundedBoxGeometry(0.06, h - 0.05, 0.06, 2, 0.015);
    for (const lx of [-w * 0.42, w * 0.42]) {
      for (const lz of [-d * 0.38, d * 0.38]) {
        const leg = new THREE.Mesh(legGeo, bronzeMat);
        leg.position.set(lx, (h - 0.05) * 0.5, lz);
        g.add(leg);
      }
    }
    const base = new THREE.Mesh(new RoundedBoxGeometry(w, 0.045, d, 3, 0.016), teakMat);
    base.position.y = h - 0.055;
    const top = new THREE.Mesh(new RoundedBoxGeometry(w - 0.08, 0.04, d - 0.08, 3, 0.014), travertineTopMat);
    top.position.y = h - 0.015;
    g.add(base, top);

    // Styling: coffee table book + sculptural ceramic bowl + tray
    const book = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.036, 0.24, 2, 0.008), charcoalMat);
    book.position.set(-0.34, h + 0.022, 0.10);
    book.rotation.y = 0.18;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.08, 20), ceramicMat);
    bowl.position.set(0.28, h + 0.042, -0.10);
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.18, 16), ceramicMat);
    vase.position.set(0.45, h + 0.092, 0.16);
    g.add(book, bowl, vase);

    g.position.set(x, y0, z);
    return addShadow(g);
  }

  // Luxury platform hotel bed (for upper left & right glass suites!)
  function createLuxuryBed(x, y0, z) {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.18, 0.24, 2.30, 3, 0.03), teakMat);
    plinth.position.y = 0.12;
    const headboard = new THREE.Mesh(new RoundedBoxGeometry(2.55, 1.05, 0.12, 3, 0.04), taupeMat);
    headboard.position.set(0, 0.56, -1.14);
    const mattress = new THREE.Mesh(new RoundedBoxGeometry(1.98, 0.26, 2.12, 4, 0.06), linenMat);
    mattress.position.set(0, 0.36, -0.02);
    // Soft plush duvet folded down across lower 70%
    const duvet = new THREE.Mesh(new RoundedBoxGeometry(2.08, 0.16, 1.56, 4, 0.065), linenMat);
    duvet.position.set(0, 0.48, 0.28);
    // Sand-taupe throw blanket at foot
    const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.12, 0.08, 0.56, 3, 0.035), sandMat);
    blanket.position.set(0, 0.55, 0.78);
    g.add(plinth, headboard, mattress, duvet, blanket);

    // 4 stacked plush pillows
    for (const px of [-0.48, 0.48]) {
      const p1 = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.22, 0.38, 4, 0.07), linenMat);
      p1.position.set(px, 0.58, -0.78);
      p1.rotation.x = -0.22;
      const p2 = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.18, 0.26, 4, 0.06), taupeMat);
      p2.position.set(px, 0.56, -0.52);
      p2.rotation.x = -0.28;
      g.add(p1, p2);
    }

    g.position.set(x, y0, z);
    return addShadow(g);
  }

  // === 1. POOL DECK: 8 Bespoke Loungers (4 pairs) + 4 Sculptural Side Tables ===
  // Sculta pool deck top = 0.18, lounger centers X & Y=-10.85 -> Three.js Z=+10.85
  const poolX = [-8.8, -6.9, -3.5, -1.6, 1.6, 3.5, 6.9, 8.8];
  for (const px of poolX) {
    group.add(createSunLounger(px, 0.18, 10.85, 0));
  }
  for (const tx of [-7.85, -2.55, 2.55, 7.85]) {
    group.add(createSideTable(tx, 0.18, 10.55, 0.25, 0.40));
  }

  // === 2. RIGHT WING COVERED ALCOVE: 2 Loungers + Side Table ===
  group.add(createSunLounger(10.65, 0.20, 2.05, 0));
  group.add(createSunLounger(12.25, 0.20, 2.05, 0));
  group.add(createSideTable(11.45, 0.20, 1.75, 0.25, 0.40));

  // === 3. LEFT LOGGIA: Sculpted 12-Seat Teak Dining Table + 12 Designer Chairs + Styling ===
  const dt = new THREE.Group();
  dt.position.set(-10.85, 0.20, 1.55);
  // Chamfered planked teak tabletop
  const dtTop = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.068, 3.92, 3, 0.018), teakMat);
  dtTop.position.y = 0.77;
  // Architectural tapered bronze trestle legs + center stretcher bar
  for (const lz of [-1.42, 1.42]) {
    for (const lx of [-0.40, 0.40]) {
      const leg = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.75, 0.08, 2, 0.014), bronzeMat);
      leg.position.set(lx, 0.375, lz);
      leg.rotation.z = lx < 0 ? -0.10 : 0.10;
      dt.add(leg);
    }
    const cross = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.06, 0.08, 2, 0.012), bronzeMat);
    cross.position.set(0, 0.71, lz);
    dt.add(cross);
  }
  const rail = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.06, 2.86, 2, 0.01), bronzeMat);
  rail.position.y = 0.24;
  dt.add(dtTop, rail);

  // Table runner, sculptural vases, bowl & wine glasses
  const runner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.01, 2.95), sandMat);
  runner.position.y = 0.809;
  dt.add(runner);
  for (const vz of [-0.72, 0.72]) {
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.28, 18), ceramicMat);
    vase.position.set(0, 0.945, vz);
    dt.add(vase);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.085, 22), ceramicMat);
  bowl.position.set(0, 0.85, 0);
  dt.add(bowl);
  for (const cz of [-1.4, -0.7, 0.0, 0.7, 1.4]) {
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.018, 16), ceramicMat);
      plate.position.set(side * 0.42, 0.815, cz);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.11, 12), glassCupMat);
      glass.position.set(side * 0.30, 0.86, cz + 0.12);
      dt.add(plate, glass);
    }
  }
  group.add(addShadow(dt));

  // 12 Designer Dining Chairs (5 left facing +X, 5 right facing -X, 2 heads)
  for (const cz of [0.15, 0.85, 1.55, 2.25, 2.95]) {
    group.add(createDiningChair(-11.82, 0.20, cz, Math.PI / 2));
    group.add(createDiningChair(-9.88, 0.20, cz, -Math.PI / 2));
  }
  group.add(createDiningChair(-10.85, 0.20, 3.82, Math.PI));
  group.add(createDiningChair(-10.85, 0.20, -0.72, 0));

  // === 4. LEFT LOGGIA OUTDOOR L-SOFA + OTTOMANS + COFFEE TABLE ===
  // Sculta center (-5.7, Y=-0.45) -> Three.js (-5.7, 0.20, +0.45), facing pool (+Z)
  const mainSofa = createSofaModule(3.45, 0.98, 0.20, true, true, true, 3);
  mainSofa.position.set(-5.7, 0, 0.45);
  group.add(mainSofa);

  const sideWing = createSofaModule(2.25, 0.96, 0.20, true, false, true, 2);
  sideWing.rotation.y = -Math.PI / 2;
  sideWing.position.set(-4.48, 0, 1.98);
  group.add(sideWing);

  // Two plush matching ottomans
  const otto1 = createSofaModule(1.12, 0.86, 0.20, false, false, false, 1);
  otto1.position.set(-7.9, 0, 2.65);
  group.add(otto1);
  const otto2 = createSofaModule(1.06, 0.86, 0.20, false, false, false, 1);
  otto2.position.set(-5.9, 0, 2.78);
  group.add(otto2);

  group.add(createCoffeeTable(-6.25, 0.20, 1.72, 1.62, 1.04, 0.34));

  // === 5. INTERIOR GROUND-FLOOR SOFAS & UPPER SUITE LUXURY BEDS ===
  const centerSofa = createSofaModule(2.85, 0.98, 0.26, true, true, true, 3);
  centerSofa.rotation.y = Math.PI / 2;
  centerSofa.position.set(-2.55, 0, 2.15);
  group.add(centerSofa);

  const rightSofa = createSofaModule(2.90, 1.02, 0.26, true, true, true, 3);
  rightSofa.position.set(6.1, 0, 0.85);
  group.add(rightSofa);
  group.add(createCoffeeTable(6.1, 0.26, 2.15, 1.32, 0.88, 0.32));

  // Upper left & right luxury hotel beds (visible through glass!)
  group.add(createLuxuryBed(-5.9, 4.05, -1.25));
  group.add(createLuxuryBed(5.9, 4.05, -1.25));

  // === 6. UPPER BALCONY CLUB ARMCHAIRS, TABLES & FAR-LEFT LOUNGER ===
  group.add(createClubArmchair(-7.05, 4.05, 2.65, 0.16));
  group.add(createClubArmchair(-4.95, 4.05, 2.65, -0.18));
  group.add(createSideTable(-6.0, 4.05, 2.65, 0.30, 0.44));

  group.add(createClubArmchair(4.95, 4.05, 2.65, 0.18));
  group.add(createClubArmchair(7.05, 4.05, 2.65, -0.16));
  group.add(createSideTable(6.0, 4.05, 2.65, 0.30, 0.44));

  group.add(createSunLounger(-11.2, 4.05, 2.25, 0));

  // === 7. LOWER-RIGHT SUNKEN FIRE-PIT L-SOFA (clean mitered corner, plump pillows, draped blanket) ===
  // Sculta terrace top = 0.09
  const fpCorner = new THREE.Group();
  fpCorner.position.set(13.75, 0, 13.10);
  const cLegs = new THREE.BoxGeometry(0.07, 0.16, 0.07);
  for (const [lx, lz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
    const leg = new THREE.Mesh(cLegs, bronzeMat);
    leg.position.set(lx, 0.17, lz);
    fpCorner.add(leg);
  }
  const cBase = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.09, 1.02, 3, 0.02), teakMat);
  cBase.position.set(0, 0.28, 0);
  const cSeat = new THREE.Mesh(createPlushCushionGeo(0.92, 0.19, 0.92, false), linenMat);
  cSeat.position.set(0.04, 0.415, 0.04);
  const cBackN = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.48, 0.11, 3, 0.028), whiteFrameMat);
  cBackN.position.set(0, 0.56, -0.45);
  const cBackW = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.48, 1.02, 3, 0.028), whiteFrameMat);
  cBackW.position.set(-0.45, 0.56, 0);
  const cCushN = new THREE.Mesh(createPlushCushionGeo(0.84, 0.42, 0.18, true), linenMat);
  cCushN.position.set(0.06, 0.64, -0.30);
  cCushN.rotation.x = -0.18;
  const cCushW = new THREE.Mesh(createPlushCushionGeo(0.18, 0.42, 0.78, true), linenMat);
  cCushW.position.set(-0.30, 0.64, 0.10);
  cCushW.rotation.z = 0.18;
  // Nestled pair of plump corner pillows
  const cp1 = makeThrowPillow(0.46, 0.38, 0.15, sandMat);
  cp1.position.set(-0.08, 0.60, -0.12);
  cp1.rotation.set(-0.24, Math.PI * 0.26, 0.05);
  const cp2 = makeThrowPillow(0.38, 0.32, 0.13, charcoalMat);
  cp2.position.set(0.04, 0.57, -0.02);
  cp2.rotation.set(-0.28, Math.PI * 0.18, -0.06);
  fpCorner.add(cBase, cSeat, cBackN, cBackW, cCushN, cCushW, cp1, cp2);
  group.add(addShadow(fpCorner));

  const fpSofaBack = createSofaModule(3.26, 0.98, 0.09, true, false, true, 3);
  fpSofaBack.position.set(15.88, 0, 13.10);
  group.add(fpSofaBack);

  const fpSofaSide = createSofaModule(3.06, 0.98, 0.09, true, true, false, 3);
  fpSofaSide.rotation.y = Math.PI / 2;
  fpSofaSide.position.set(13.75, 0, 15.14);
  group.add(fpSofaSide);

  // Softly draped woven throw blanket resting over one sofa seat
  const blanketThrow = createThrowBlanket(0.62, 0.88, sandMat);
  blanketThrow.position.set(15.35, 0.505, 13.26);
  blanketThrow.castShadow = true;
  group.add(blanketThrow);

  // === CAST-CONCRETE FIRE TABLE WITH LAVA ROCKS, EMBER BED, GLASS WIND GUARD & GLSL VOLUMETRIC FIRE ===
  const fireTable = new THREE.Group();
  fireTable.position.set(15.7, 0.09, 15.2);

  // Recessed shadow plinth + chamfered honed concrete body
  const fPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.36), bronzeMat);
  fPlinth.position.y = 0.025;
  const fBase = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.34, 1.62, 4, 0.026), concreteMat);
  fBase.position.y = 0.21;
  // Subtle recessed dark-steel burner pan frame
  const fRim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.025, 0.92), bronzeMat);
  fRim.position.y = 0.378;
  const fRecess = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.035, 0.84), lavaRockMat);
  fRecess.position.y = 0.382;
  fireTable.add(fPlinth, fBase, fRim, fRecess);

  // Glowing hot coal/ember bed beneath the rocks
  const emberUniforms = { uTime: { value: 0 } };
  const emberMat = new THREE.ShaderMaterial({
    uniforms: emberUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float d = length(c);
        float pulse = 0.82 + 0.18 * sin(uTime * 5.2 + c.x * 7.0) * cos(uTime * 3.8 + c.y * 6.0);
        float heat = exp(-d * d * 2.8) * pulse;
        vec3 col = mix(vec3(0.08, 0.05, 0.04), vec3(1.0, 0.32, 0.05), clamp(heat * 1.3, 0.0, 1.0));
        col += vec3(1.0, 0.78, 0.25) * pow(clamp(heat, 0.0, 1.0), 2.8);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const emberBed = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), emberMat);
  emberBed.rotation.x = -Math.PI / 2;
  emberBed.position.y = 0.402;
  fireTable.add(emberBed);

  // Organic volcanic lava rocks surrounding the glowing flame core
  const rockGeo = new THREE.DodecahedronGeometry(0.055, 1);
  const rRand = mulberry32(55);
  for (let i = 0; i < 38; i++) {
    const a = rRand() * Math.PI * 2;
    const rad = 0.08 + rRand() * 0.28;
    const rock = new THREE.Mesh(rockGeo, lavaRockMat);
    rock.position.set(Math.cos(a) * rad, 0.415 + (rad < 0.16 ? 0.015 : 0), Math.sin(a) * rad);
    rock.rotation.set(rRand() * 3, rRand() * 3, rRand() * 3);
    rock.scale.set(0.8 + rRand() * 0.7, 0.55 + rRand() * 0.35, 0.8 + rRand() * 0.7);
    fireTable.add(rock);
  }

  // Luxury Tempered Glass Wind-Guard Surround (4 crisp panes + chrome corner clips)
  const windGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#dcebf0',
    roughness: 0.03,
    metalness: 0.12,
    transparent: true,
    opacity: 0.26,
    reflectivity: 1.0,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
    depthWrite: false,
  });
  const clipMat = new THREE.MeshStandardMaterial({ color: '#c4cad0', roughness: 0.22, metalness: 0.88 });
  const wgSize = 0.94;
  const wgH = 0.17;
  for (const [gx, gz, ry] of [
    [0, wgSize * 0.5, 0],
    [0, -wgSize * 0.5, 0],
    [wgSize * 0.5, 0, Math.PI / 2],
    [-wgSize * 0.5, 0, Math.PI / 2],
  ]) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(wgSize, wgH, 0.012), windGlassMat);
    pane.position.set(gx, 0.385 + wgH * 0.5, gz);
    pane.rotation.y = ry;
    fireTable.add(pane);
  }
  for (const [cx, cz] of [
    [-0.47, -0.47], [0.47, -0.47], [-0.47, 0.47], [0.47, 0.47],
  ]) {
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.032, wgH + 0.015, 0.032), clipMat);
    clip.position.set(cx, 0.385 + wgH * 0.5, cz);
    fireTable.add(clip);
  }

  // Styling on the wide concrete fire-table ledge (2 glasses + ceramic candle holder)
  const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.10, 14), glassCupMat);
  g1.position.set(0.62, 0.43, -0.52);
  const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.10, 14), glassCupMat);
  g2.position.set(0.50, 0.43, -0.60);
  const tray = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.018, 0.22, 2, 0.008), teakMat);
  tray.position.set(0.56, 0.389, -0.56);
  fireTable.add(tray, g1, g2);

  // Volumetric FBM GLSL Fire Shader (zero triangles/cones — silky organic flames!)
  const fireUniforms = { uTime: { value: 0 } };
  const fireShaderMat = new THREE.ShaderMaterial({
    uniforms: fireUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.08;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float x = (uv.x - 0.5) * 2.0;
        float y = uv.y;

        // Rising turbulent distortion swaying gently with breeze
        float sway = sin(uTime * 3.4 + y * 4.5) * 0.12 * y;
        float n = fbm(vec2((x + sway) * 2.8, y * 3.4 - uTime * 3.2));
        float n2 = fbm(vec2(x * 4.8 - sway * 2.0, y * 5.2 - uTime * 4.6));
        float turb = n * 0.65 + n2 * 0.35;

        // Tapered organic teardrop flame envelope
        float width = mix(0.76, 0.06, pow(y, 0.78));
        float shape = 1.0 - smoothstep(width * 0.25, width, abs(x + sway * 0.5) + (turb - 0.45) * 0.55 * y);
        float verticalFade = smoothstep(0.0, 0.09, y) * (1.0 - smoothstep(0.42, 0.98, y + (0.48 - turb) * 0.45));
        float alpha = clamp(shape * verticalFade * 1.45, 0.0, 1.0);

        if (alpha < 0.02) discard;

        // Blackbody-inspired gradient: incandescent white-yellow core -> amber -> deep ember orange
        float heat = clamp(alpha * (1.18 - y * 0.72), 0.0, 1.0);
        vec3 deepOrange = vec3(0.95, 0.22, 0.02);
        vec3 brightAmber = vec3(1.0, 0.58, 0.08);
        vec3 whiteCore = vec3(1.0, 0.94, 0.62);
        vec3 col = mix(deepOrange, brightAmber, smoothstep(0.18, 0.62, heat));
        col = mix(col, whiteCore, smoothstep(0.68, 0.96, heat));

        gl_FragColor = vec4(col * 1.25, alpha * 0.92);
      }
    `,
  });

  // Crossed intersecting volumetric flame cards for full 360° lush fullness
  const flamePlanes = [];
  for (let i = 0; i < 4; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.56), fireShaderMat);
    plane.position.y = 0.66;
    plane.rotation.y = (i / 4) * Math.PI;
    fireTable.add(plane);
    flamePlanes.push(plane);
  }

  // Tiny drifting round glowing ember sparks rising above the burner (soft radial texture!)
  const spCanvas = document.createElement('canvas');
  spCanvas.width = spCanvas.height = 64;
  const spCtx = spCanvas.getContext('2d');
  const spGrad = spCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  spGrad.addColorStop(0.0, 'rgba(255, 248, 200, 1.0)');
  spGrad.addColorStop(0.35, 'rgba(255, 168, 56, 0.92)');
  spGrad.addColorStop(0.75, 'rgba(255, 92, 16, 0.35)');
  spGrad.addColorStop(1.0, 'rgba(255, 64, 0, 0.0)');
  spCtx.fillStyle = spGrad;
  spCtx.beginPath();
  spCtx.arc(32, 32, 30, 0, Math.PI * 2);
  spCtx.fill();
  const sparkTex = new THREE.CanvasTexture(spCanvas);
  sparkTex.colorSpace = THREE.SRGBColorSpace;

  const sparkCount = 22;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkSeed = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    sparkSeed[i] = rRand();
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    map: sparkTex,
    color: '#ffcf7d',
    size: 0.075,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  fireTable.add(sparks);

  group.add(addShadow(fireTable));
  // Ensure glowing fire planes, ember bed, glass panes & sparks never cast opaque shadows
  for (const fp of flamePlanes) {
    fp.castShadow = false;
    fp.receiveShadow = false;
  }
  emberBed.castShadow = false;
  sparks.castShadow = false;
  fireTable.traverse((ch) => {
    if (ch.material === windGlassMat) ch.castShadow = false;
  });

  function update(time) {
    fireUniforms.uTime.value = time;
    emberUniforms.uTime.value = time;
    const arr = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const life = (time * 0.42 + sparkSeed[i]) % 1.0;
      arr[i * 3] = Math.sin(life * 8.0 + sparkSeed[i] * 25.0) * (0.08 + life * 0.16);
      arr[i * 3 + 1] = 0.52 + life * 0.68;
      arr[i * 3 + 2] = Math.cos(life * 6.5 + sparkSeed[i] * 18.0) * (0.08 + life * 0.14);
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  return { group, update };
}
