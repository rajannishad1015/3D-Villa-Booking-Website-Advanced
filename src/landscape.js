import * as THREE from 'three';
import { createLawnTexture } from './textures.js';
export { createPolishedFoliage } from './foliage.js';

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

/** Deterministic 2D value noise, FBM, and sharp ridged FBM */
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2(x * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function ridgedFbm(x, z, octaves = 5) {
  let val = 0;
  let amp = 0.52;
  let freq = 1;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = noise2(x * freq, z * freq);
    let signal = 1.0 - Math.abs(n * 2.0 - 1.0);
    signal = signal * signal * weight;
    weight = Math.min(1.0, Math.max(0.2, signal * 1.8));
    val += signal * amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return val;
}

/** High-detail procedural geological limestone rock & scrub texture (NO lawn stripes!) */
function createHillRockBumpTexture() {
  const rand = seededRand(808);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Horizontal sedimentary rock strata & jagged fractures
  for (let y = 0; y < size; y += 3) {
    const band = 112 + Math.floor(Math.sin(y * 0.08) * 18 + (rand() - 0.5) * 26);
    ctx.fillStyle = `rgb(${band},${band},${band})`;
    ctx.fillRect(0, y, size, 3);
  }
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 5;
    const h = 1 + rand() * 2.5;
    const g = Math.floor(72 + rand() * 110);
    ctx.fillStyle = `rgba(${g},${g},${g},0.48)`;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = 4;
  return tex;
}

/** Procedural Mediterranean sky dome with wispy cirrus clouds & crisp sun halo */
export function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(360, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#2c76c7') },
      uHorizonColor: { value: new THREE.Color('#b6d6f0') },
      uGroundColor: { value: new THREE.Color('#4a6e32') },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.62, 0.68).normalize() },
      uSunColor: { value: new THREE.Color('#fff6e0') },
      uSunGlow: { value: 0.25 },
      uStars: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      uniform float uStars;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          col = mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.50));
          vec2 uv = dir.xz / max(h + 0.16, 0.16);
          float cloud = smoothstep(0.54, 0.94,
            0.5 + 0.30 * sin(uv.x * 1.9 + 0.4) * cos(uv.y * 1.2 - 0.8) +
            0.20 * sin((uv.x * 1.4 + uv.y) * 3.4)
          );
          col = mix(col, mix(uHorizonColor, vec3(1.0), 0.8), cloud * 0.19 * (1.0 - uStars));
        } else {
          col = mix(uHorizonColor, uGroundColor, pow(clamp(-h, 0.0, 1.0), 0.35));
        }

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 12.0) * uSunGlow;
        col += uSunColor * pow(sunAmt, 280.0) * 1.2 * (1.0 - uStars);

        if (uStars > 0.01 && h > 0.06) {
          vec2 starUv = floor(dir.xz / max(h, 0.08) * 95.0);
          float s = hash(starUv);
          if (s > 0.9965) {
            col += vec3(0.95, 0.97, 1.0) * uStars * smoothstep(0.06, 0.35, h);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return new THREE.Mesh(skyGeo, skyMat);
}

/**
 * Multi-zone estate heightfield:
 * - Flat manicured lawn core around villa, pool deck & stepping pavers
 * - Natural valley drop-off below the infinity pool front wall (z > 19.0)
 * - Sculpted forested hillside behind villa (-6.5 > z > -80) with natural gullies & outcrops
 */
export function terrainHeight(x, z) {
  let h = 0.0;

  if (z > 19.0) {
    const t = Math.min((z - 19.0) / 34.0, 1.0);
    h -= t * t * 4.6;
    h += (fbm(x * 0.045, z * 0.045, 3) - 0.5) * 1.6 * t;
  }

  if (z < -6.5) {
    const d = -6.5 - z;
    const blend = Math.min(d / 16.0, 1.0);
    const rise = Math.pow(Math.min(d, 56.0) / 22.0, 1.15) * 5.0;
    const detail = (fbm(x * 0.048 + 4.1, z * 0.048 + 1.3, 4) - 0.46) * 5.2;
    const gully = (ridgedFbm(x * 0.028, z * 0.032, 3) - 0.35) * 3.8;
    h += rise + (detail + gully) * blend;
  }

  const sideDist = Math.max(0, Math.abs(x) - 18.5);
  if (sideDist > 0 && z < 17.5) {
    const backFade = Math.max(0, Math.min(1, (17.5 - z) / 24.0));
    const sideRise = Math.pow(Math.min(sideDist, 42.0) / 17.0, 1.24) * 4.4;
    const sideNoise = (fbm(x * 0.06, z * 0.06, 3) - 0.45) * 2.4;
    h += (sideRise + sideNoise) * backFade;
  }

  return h;
}

/** Injects world-space triplanar/elevation rock strata + Mediterranean scrub breakup into standard material */
function attachGeologicalShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vGeoWorldPos;\nvarying vec3 vGeoWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vGeoWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vGeoWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGeoWorldPos;
        varying vec3 vGeoWorldNorm;
        float geoHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float geoNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(geoHash(i), geoHash(i + vec2(1.0, 0.0)), u.x),
            mix(geoHash(i + vec2(0.0, 1.0)), geoHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float geoFbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * geoNoise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 gxz = vGeoWorldPos.xz;
        float ny = clamp(vGeoWorldNorm.y, 0.0, 1.0);
        float elev = vGeoWorldPos.y;

        // Multi-scale organic vegetation breakup (zero smooth clay look!)
        float nMacro = geoFbm(gxz * 0.055);
        float nFine = geoFbm(gxz * 0.24 + vec2(4.2, -1.7));
        float strata = sin(elev * 1.45 + nMacro * 6.0) * 0.5 + 0.5;
        float crack = smoothstep(0.32, 0.72, geoFbm(vec2(gxz.x * 0.16, elev * 0.42)));

        // Slope mask for exposed vertical limestone cliffs
        float cliffMask = smoothstep(0.84, 0.54, ny + (nFine - 0.5) * 0.14);
        vec3 deepPine = vec3(0.11, 0.19, 0.07);
        vec3 oliveScrub = vec3(0.24, 0.32, 0.14);
        vec3 dryMaquis = vec3(0.42, 0.40, 0.21);
        vec3 warmLimestone = vec3(0.56, 0.50, 0.41);
        vec3 paleCrest = vec3(0.72, 0.67, 0.58);
        vec3 creviceDark = vec3(0.26, 0.23, 0.20);

        vec3 vegCol = mix(deepPine, oliveScrub, smoothstep(0.28, 0.72, nMacro));
        vegCol = mix(vegCol, dryMaquis, smoothstep(0.55, 0.85, nFine) * smoothstep(2.0, 14.0, elev));

        vec3 rockCol = mix(warmLimestone, paleCrest, strata * 0.65 + crack * 0.25);
        rockCol = mix(creviceDark, rockCol, 0.45 + crack * 0.55);

        // Crevice & ridge ambient occlusion boost
        float ridgeAO = mix(0.68, 1.08, smoothstep(0.25, 0.82, nMacro));
        vec3 bioCol = mix(vegCol * ridgeAO, rockCol, cliffMask);

        // High peaks expose fractured pale limestone caps
        float peakRock = smoothstep(17.0, 29.0, elev + (nMacro - 0.4) * 9.0);
        bioCol = mix(bioCol, rockCol * 1.06, peakRock * (0.65 + 0.35 * cliffMask));

        // Soft aerial distance blend into mountain base haze
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.35 + bioCol * 0.65, bioCol, 0.52);`
      );
  };
}

/**
 * Builds:
 * 1. Manicured lawn pad (with mowed stripes ONLY inside the villa garden core!)
 * 2. Sculpted organic Mediterranean hillside mesh (NO mowed stripes!) with geological shader
 * 3. Two-layer dramatic ridged limestone mountain range (Massif des Maures / Estérel)
 * 4. 3D stratified limestone boulders & low terraced dry-stone walls
 */
export function createTerrain() {
  const root = new THREE.Group();
  root.name = 'detailed_terrain_and_mountains';

  const rockBump = createHillRockBumpTexture();

  // === 1. SEPARATE MANICURED LAWN APRON (Mowed stripes ONLY around the villa & pool!) ===
  const lawnTex = createLawnTexture();
  lawnTex.repeat.set(6, 5);
  const lawnGeo = new THREE.PlaneGeometry(39, 28, 32, 24);
  lawnGeo.rotateX(-Math.PI / 2);
  const lPos = lawnGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const z = lPos.getZ(i) + 7.2; // spans Z = -6.8 .. +21.2
    lPos.setZ(i, z);
    let y = terrainHeight(x, z) + 0.015;
    if (x > -8.65 && x < 8.65 && z > 11.88 && z < 19.16) y = -1.78;
    // Feather edges downward slightly so lawn blends seamlessly into hillside soil
    const edgeX = Math.max(0, (Math.abs(x) - 16.5) / 3.0);
    const edgeZ = Math.max(0, (-4.8 - z) / 2.0, (z - 19.2) / 2.0);
    const fade = Math.min(1, Math.max(edgeX, edgeZ));
    y -= fade * 0.08;
    lPos.setY(i, y);
  }
  lawnGeo.computeVertexNormals();
  const lawnMat = new THREE.MeshStandardMaterial({
    map: lawnTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
  lawnMesh.receiveShadow = true;
  root.add(lawnMesh);

  // === 2. MAIN SCULPTED HILLSIDE TERRAIN (NO lawn stripes! Geological rock & maquis shader!) ===
  const geo = new THREE.PlaneGeometry(230, 200, 150, 136);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 26;
    pos.setZ(i, z);

    let y = terrainHeight(x, z);
    if (x > -8.65 && x < 8.65 && z > 11.88 && z < 19.16) {
      y = -1.80;
    }
    pos.setY(i, y);
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cMeadow = new THREE.Color('#436324');
  const cOlive = new THREE.Color('#5a6d33');
  const cRock = new THREE.Color('#a49680');
  const cGravel = new THREE.Color('#cfc5b4');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const patch = fbm(x * 0.075, z * 0.075, 3);
    tmp.copy(cMeadow).lerp(cOlive, patch * 0.72);
    tmp.lerp(cRock, Math.min(1, Math.max(0, (0.88 - ny) * 6.0)));

    const driveCenterZ = 1.5 + Math.sin((x + 20) * 0.08) * 2.5;
    if (x < -15.5 && x > -46.0 && Math.abs(z - driveCenterZ) < 2.2) {
      tmp.lerp(cGravel, Math.min(1, (1.0 - Math.abs(z - driveCenterZ) / 2.2) * 1.4));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const hillMat = new THREE.MeshStandardMaterial({
    bumpMap: rockBump,
    bumpScale: 0.06,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });
  attachGeologicalShader(hillMat);

  const terrainMesh = new THREE.Mesh(geo, hillMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // === 3. DRAMATIC CRAGGY LIMESTONE MOUNTAIN RANGE (Domain-Warped Ridged FBM, 220x96!) ===
  const mGeo = new THREE.PlaneGeometry(390, 145, 210, 88);
  mGeo.rotateX(-Math.PI / 2);
  const mPos = mGeo.attributes.position;

  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const localZ = mPos.getZ(i); // -72.5 .. +72.5
    const z = localZ - 128; // spans Z = -55.5 .. -200.5
    mPos.setZ(i, z);

    // Domain warping for authentic angular jagged mountain ridgelines (NO smooth blobs!)
    const wx = x + (fbm(x * 0.014, z * 0.014, 3) - 0.5) * 28.0;
    const wz = z + (fbm(x * 0.014 + 5.2, z * 0.014 + 3.1, 3) - 0.5) * 24.0;

    const vNorm = (localZ + 72.5) / 145.0; // 0 = far back, 1 = front skirt
    const ridgeMask = Math.sin(Math.pow(vNorm, 0.80) * Math.PI);
    const sideMask = Math.max(0, 1.0 - Math.pow(Math.abs(x) / 200.0, 2.2));

    // Dramatic multi-peak amphitheater: soaring jagged left/right shoulders + lower central saddle
    const leftMassif = Math.exp(-Math.pow((x + 92) / 56, 2)) * 28.0;
    const midLeftSpur = Math.exp(-Math.pow((x + 36) / 38, 2)) * 16.0;
    const centerPeak = Math.exp(-Math.pow((x - 18) / 42, 2)) * 19.0;
    const rightMassif = Math.exp(-Math.pow((x - 104) / 52, 2)) * 26.0;

    const crag = ridgedFbm(wx * 0.022 + 1.7, wz * 0.024 - 0.9, 5);
    const fineCrag = ridgedFbm(wx * 0.055, wz * 0.055, 3);
    const baseRoll = fbm(x * 0.018, z * 0.018, 3);

    let y = -1.8 + ridgeMask * sideMask * (
      5.5 +
      (leftMassif + midLeftSpur + centerPeak + rightMassif) * (0.55 + 0.55 * crag) +
      crag * 22.0 +
      fineCrag * 5.8 +
      baseRoll * 4.5
    );
    if (vNorm > 0.86) y *= 1.0 - (vNorm - 0.86) / 0.14;
    mPos.setY(i, y);
  }
  mGeo.computeVertexNormals();

  // Sharp slope/elevation base colors reinforced by the geological GLSL shader!
  const mNorm = mGeo.attributes.normal;
  const mColors = new Float32Array(mPos.count * 3);
  const mcForest = new THREE.Color('#2f4a24');
  const mcScrub = new THREE.Color('#5a6b42');
  const mcRock = new THREE.Color('#9e9588');
  const mcPeak = new THREE.Color('#c7bfb3');

  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    const ny = mNorm.getY(i);
    const elev = Math.min(1, Math.max(0, (y - 4.0) / 36.0));
    const steep = Math.min(1, Math.max(0, (0.88 - ny) * 5.2));
    const n = fbm(x * 0.05, z * 0.05, 3);

    tmp.copy(mcForest).lerp(mcScrub, elev * 0.65 + n * 0.30);
    tmp.lerp(mcRock, Math.min(1, steep * 0.95 + elev * 0.38));
    tmp.lerp(mcPeak, Math.min(1, Math.max(0, (elev - 0.48) * 1.65) * steep));

    mColors[i * 3] = tmp.r;
    mColors[i * 3 + 1] = tmp.g;
    mColors[i * 3 + 2] = tmp.b;
  }
  mGeo.setAttribute('color', new THREE.BufferAttribute(mColors, 3));

  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: rockBump,
    bumpScale: 0.16,
    roughness: 0.95,
    metalness: 0.0,
  });
  attachGeologicalShader(mountainMat);

  const mountains = new THREE.Mesh(mGeo, mountainMat);
  mountains.receiveShadow = true;
  root.add(mountains);

  // === 4. SCULPTED 3D LIMESTONE BOULDERS & ROCK OUTCROPS ===
  const rand = seededRand(4040);
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 2);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const vx = rp.getX(i);
    const vy = rp.getY(i);
    const vz = rp.getZ(i);
    const crag = 0.78 + 0.32 * noise2(vx * 1.9 + vy * 1.4, vz * 2.1 - vx * 1.1);
    const strata = 1.0 + Math.sin(vy * 5.2) * 0.08;
    rp.setXYZ(i, vx * crag * strata, vy * crag * 0.68, vz * crag);
  }
  rockGeo.computeVertexNormals();

  const rockMatLight = new THREE.MeshStandardMaterial({
    color: '#c2b59f',
    bumpMap: rockBump,
    bumpScale: 0.08,
    roughness: 0.92,
  });
  const rockMatWarm = new THREE.MeshStandardMaterial({
    color: '#a3927a',
    bumpMap: rockBump,
    bumpScale: 0.08,
    roughness: 0.94,
  });

  const boulderSpots = [];
  for (let i = 0; i < 42; i++) {
    const mode = i < 14 ? -1 : i < 28 ? 1 : 0;
    const x =
      mode === 0
        ? (rand() - 0.5) * 90
        : mode * (18.5 + rand() * 18);
    const z =
      mode === 0
        ? -13.5 - rand() * 30
        : -6.0 + rand() * 24;
    const s = 0.45 + rand() * 1.25;
    boulderSpots.push({ x, z, sx: s * (1.0 + rand() * 0.5), sy: s * (0.45 + rand() * 0.35), sz: s * (0.9 + rand() * 0.45) });
  }
  [
    { x: -14.1, z: 4.9, sx: 0.52, sy: 0.28, sz: 0.44 },
    { x: 5.5, z: 4.6, sx: 0.48, sy: 0.25, sz: 0.38 },
    { x: 14.3, z: 8.2, sx: 0.65, sy: 0.32, sz: 0.50 },
    { x: 17.5, z: 9.8, sx: 0.55, sy: 0.26, sz: 0.42 },
  ].forEach((b) => boulderSpots.push(b));

  const lightMatrices = [];
  const warmMatrices = [];
  boulderSpots.forEach((b, idx) => {
    const y = terrainHeight(b.x, b.z) + b.sy * 0.12;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(b.x, y, b.z),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler((rand() - 0.5) * 0.35, rand() * 6.28, (rand() - 0.5) * 0.35)
      ),
      new THREE.Vector3(b.sx, b.sy, b.sz)
    );
    (idx % 2 === 0 ? lightMatrices : warmMatrices).push(m);
  });

  for (const [list, mat] of [
    [lightMatrices, rockMatLight],
    [warmMatrices, rockMatWarm],
  ]) {
    if (!list.length) continue;
    const inst = new THREE.InstancedMesh(rockGeo, mat, list.length);
    list.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.castShadow = true;
    inst.receiveShadow = true;
    root.add(inst);
  }

  // === 5. LOW TERRACED DRY-STONE RETAINING LEDGES ON FLANKS ===
  const terraceWallMat = new THREE.MeshStandardMaterial({
    color: '#c2ae8c',
    bumpMap: rockBump,
    bumpScale: 0.08,
    roughness: 0.94,
  });
  [
    { x: -20.5, z: -2.6, w: 9.5, h: 1.05, d: 0.72, ry: 0.08 },
    { x: -24.5, z: -7.4, w: 12.0, h: 1.35, d: 0.80, ry: -0.05 },
    { x: 20.5, z: -3.2, w: 9.0, h: 1.15, d: 0.72, ry: -0.09 },
    { x: 24.8, z: -8.6, w: 11.5, h: 1.45, d: 0.80, ry: 0.06 },
  ].forEach((tw) => {
    const by = terrainHeight(tw.x, tw.z);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(tw.w, tw.h, tw.d), terraceWallMat);
    wall.position.set(tw.x, by + tw.h * 0.35, tw.z);
    wall.rotation.y = tw.ry;
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);
  });

  return root;
}
