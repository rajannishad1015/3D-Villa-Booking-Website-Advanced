import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/** Seeded PRNG for deterministic procedural textures */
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

export function createStuccoTextures() {
  const rand = mulberry32(101);
  const [cCol, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#e8dfd3';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.0 + rand() * 2.5;
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(255,250,242,0.10)' : 'rgba(170,158,142,0.09)';
    ctx.fillRect(x, y, r, r);

    const g = Math.floor(110 + v * 36);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(x, y, r, r);
  }

  return {
    map: finalizeTexture(cCol, 4, 4, true),
    bumpMap: finalizeTexture(cBump, 4, 4, false),
  };
}

export function createTravertineTextures() {
  const rand = mulberry32(202);
  const [cCol, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#ece6db';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle tile variation (4x4 slabs)
  const step = 128;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = Math.floor(228 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 12})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Stone speckle
  for (let i = 0; i < 16000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(155,144,128,0.08)';
    ctx.fillRect(x, y, 2, 1.4);
  }

  // Crisp grout lines
  ctx.strokeStyle = 'rgba(155, 147, 134, 0.35)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#484848';
  bCtx.lineWidth = 3;
  for (let p = 0; p <= 512; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, 512);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(512, p);
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(cCol, 6, 6, true),
    bumpMap: finalizeTexture(cBump, 6, 6, false),
  };
}

export function createPoolSlateTextures() {
  const rand = mulberry32(303);
  const [cCol, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#293238';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, 512, 512);

  const cell = 16;
  for (let x = 0; x < 512; x += cell) {
    for (let y = 0; y < 512; y += cell) {
      const r = rand();
      const base = 42 + Math.floor(r * 34);
      const blue = base + 14 + Math.floor(rand() * 14);
      ctx.fillStyle = `rgb(${base}, ${base + 8}, ${blue})`;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

      const bv = Math.floor(115 + r * 35);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  return {
    map: finalizeTexture(cCol, 6, 4, true),
    bumpMap: finalizeTexture(cBump, 6, 4, false),
  };
}

export function createStoneWallTextures() {
  const rand = mulberry32(404);
  const [cCol, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#8b775a';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, 512, 512);

  const rows = 14;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rand() * 40;
    const y = r * rowH;
    while (x < 512) {
      const w = 36 + rand() * 72;
      const h = rowH - 3 - rand() * 2;
      const tone = 165 + Math.floor((rand() - 0.5) * 46);
      const warmth = Math.floor(rand() * 18);
      ctx.fillStyle = `rgb(${tone + warmth}, ${tone - 12 + Math.floor(warmth * 0.5)}, ${tone - 42})`;
      ctx.fillRect(x + 2, y + 2, w - 4, h);

      const bv = 120 + Math.floor(rand() * 90);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, w - 4, h);
      x += w;
    }
  }

  return {
    map: finalizeTexture(cCol, 3, 2, true),
    bumpMap: finalizeTexture(cBump, 3, 2, false),
  };
}

export function createLawnTexture() {
  const rand = mulberry32(505);
  const [cCol, ctx] = makeCanvas(512, 512);

  // Subtle mowed grass stripes with natural warmth variance
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? '#507d2a' : '#5b8a32';
    ctx.fillRect(x, 0, 64, 512);
  }

  // Organic sunlit/shaded turf blotches so large lawns never look flat
  for (let i = 0; i < 42; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 34 + rand() * 72;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const warm = rand() > 0.5;
    grad.addColorStop(0, warm ? 'rgba(130, 162, 64, 0.14)' : 'rgba(42, 72, 22, 0.16)');
    grad.addColorStop(1, 'rgba(80, 120, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine dense individual grass blades & clover specks (fast startup!)
  for (let i = 0; i < 14000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 92 + Math.floor(rand() * 68);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.62)}, ${g}, ${Math.floor(g * 0.28)}, 0.42)`;
    ctx.fillRect(x, y, 2.2, 4.0);
  }

  return finalizeTexture(cCol, 14, 14, true);
}
