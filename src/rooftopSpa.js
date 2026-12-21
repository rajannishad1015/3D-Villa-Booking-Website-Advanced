import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Procedural warm slatted teak wood deck texture for the rooftop spa platform */
function createTeakDeckTexture() {
  const w = 512;
  const h = 512;
  const cCol = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cCol.width = cBump.width = w;
  cCol.height = cBump.height = h;
  const ctx = cCol.getContext('2d');
  const bCtx = cBump.getContext('2d');

  ctx.fillStyle = '#3b2817';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, w, h);

  const slats = 12;
  const sh = h / slats;
  for (let i = 0; i < slats; i++) {
    const shade = ((i * 23) % 24) - 12;
    ctx.fillStyle = `rgb(${158 + shade}, ${114 + Math.floor(shade * 0.72)}, ${70 + Math.floor(shade * 0.48)})`;
    ctx.fillRect(0, i * sh + 2, w, sh - 4);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(0, i * sh + 2, w, sh - 4);

    // Subtle wood grain streaks
    for (let g = 0; g < 16; g++) {
      const gy = i * sh + 4 + ((g * 17) % (sh - 8));
      ctx.fillStyle = g % 2 === 0 ? 'rgba(72,44,20,0.16)' : 'rgba(220,180,130,0.14)';
      ctx.fillRect(0, gy, w, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/**
 * Resort-grade Rooftop Hydro-Spa Sanctuary replacing Sculta's plain jacuzzi block:
 * - Elevated slatted oiled-teak boardwalk deck + 2 floating backlit entry steps
 * - Fluted cedar-skirted hydro-spa tub with rounded pearl-white acrylic rim
 * - Submerged mosaic bench seat, brushed-steel massage jets & 4 ergonomic headrests
 * - Multi-jet animated Voronoi bubbling turquoise water shader + underwater LEDs
 * - Curved stainless-steel entry handrail & wall-mounted digital spa controller
 * - Styled travertine caddy table (ice bucket, bottle, flutes), glowing glass lantern,
 *   folded white spa towels, and a compact sculpted ceramic olive planter
 */
export function createRooftopSpa() {
  const group = new THREE.Group();
  group.name = 'rooftop_hydro_spa';

  const teakTex = createTeakDeckTexture();
  const teakMat = new THREE.MeshStandardMaterial({
    map: teakTex.map,
    bumpMap: teakTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.62,
    metalness: 0.02,
  });
  const cedarSkirtMat = new THREE.MeshStandardMaterial({
    color: '#8e623a',
    bumpMap: teakTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.66,
  });
  const pearlAcrylicMat = new THREE.MeshPhysicalMaterial({
    color: '#f7f6f3',
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const basinTileMat = new THREE.MeshStandardMaterial({
    color: '#235e72',
    roughness: 0.34,
    metalness: 0.12,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#d4d9de',
    roughness: 0.20,
    metalness: 0.92,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#24272c',
    roughness: 0.38,
    metalness: 0.78,
  });
  const headrestMat = new THREE.MeshStandardMaterial({
    color: '#4c5055',
    roughness: 0.84,
  });
  const towelMat = new THREE.MeshPhysicalMaterial({
    color: '#fbfaf7',
    roughness: 0.95,
    sheen: 0.5,
  });
  const travertineMat = new THREE.MeshStandardMaterial({
    color: '#ece6da',
    roughness: 0.48,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dcebf0',
    roughness: 0.04,
    metalness: 0.12,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const bottleMat = new THREE.MeshPhysicalMaterial({
    color: '#26422b',
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 0.9,
  });
  const planterMat = new THREE.MeshStandardMaterial({
    color: '#dcd6ca',
    roughness: 0.78,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#637e4f',
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  // Emissive mood materials
  const ledStripMat = new THREE.MeshBasicMaterial({ color: '#c4e6ec' });
  const candleGlowMat = new THREE.MeshBasicMaterial({ color: '#ffd080' });
  const panelGlowMat = new THREE.MeshBasicMaterial({ color: '#6eeeff' });

  const addShadow = (obj) => {
    obj.traverse((c) => {
      if (c.isMesh && c.material !== glassMat) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return obj;
  };

  // Base terrace top is Y = 4.05, central bay spans X: -2.95..+2.95, Z: 0.45..4.45
  const cx = 0.0;
  const cz = 2.15;

  // === 1. ELEVATED SLATTED TEAK BOARDWALK DECK + FLOATING BACKLIT STEPS ===
  const deck = new THREE.Mesh(new RoundedBoxGeometry(5.65, 0.22, 3.65, 2, 0.015), teakMat);
  deck.position.set(cx, 4.16, 2.22);
  group.add(addShadow(deck));

  // Perimeter dark-bronze shadow frame around deck edge
  const deckTrimF = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.04, 0.06), darkMetalMat);
  deckTrimF.position.set(cx, 4.26, 4.04);
  group.add(deckTrimF);

  // Subtle linear warm LED under-deck glow strip
  const underLed = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.03, 0.04), ledStripMat);
  underLed.position.set(cx, 4.07, 4.03);
  group.add(underLed);

  // Two chamfered floating teak entry steps on the right-rear edge (facing gallery door)
  for (const [sy, sz, sw] of [
    [4.12, 0.12, 1.55],
    [4.34, 0.62, 1.55],
  ]) {
    const step = new THREE.Mesh(new RoundedBoxGeometry(sw, 0.08, 0.36, 2, 0.014), teakMat);
    step.position.set(1.65, sy, sz);
    group.add(addShadow(step));
  }

  // === 2. SCULPTED HYDRO-SPA TUB (Fluted cedar cladding + pearl-white acrylic rim) ===
  const tubGroup = new THREE.Group();
  tubGroup.position.set(cx, 4.27, cz);

  const outerW = 2.92;
  const outerD = 2.48;
  const tubH = 0.68;

  // Recessed shadow kickbase
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(outerW - 0.16, 0.08, outerD - 0.16), darkMetalMat);
  plinth.position.y = 0.04;
  tubGroup.add(plinth);

  // Warm cedar cabinet core + vertical architectural fluting slats on all 4 sides
  const core = new THREE.Mesh(new RoundedBoxGeometry(outerW - 0.06, tubH - 0.06, outerD - 0.06, 3, 0.05), cedarSkirtMat);
  core.position.y = tubH * 0.5;
  tubGroup.add(core);

  const slatGeoF = new THREE.BoxGeometry(0.055, tubH - 0.12, 0.028);
  const slatCountX = 24;
  for (let i = 0; i < slatCountX; i++) {
    const sx = -outerW * 0.45 + (i / (slatCountX - 1)) * outerW * 0.90;
    for (const sz of [-outerD * 0.488, outerD * 0.488]) {
      const sl = new THREE.Mesh(slatGeoF, teakMat);
      sl.position.set(sx, tubH * 0.5 - 0.01, sz);
      tubGroup.add(sl);
    }
  }
  const slatGeoS = new THREE.BoxGeometry(0.028, tubH - 0.12, 0.055);
  const slatCountZ = 20;
  for (let i = 0; i < slatCountZ; i++) {
    const sz = -outerD * 0.44 + (i / (slatCountZ - 1)) * outerD * 0.88;
    for (const sx of [-outerW * 0.488, outerW * 0.488]) {
      const sl = new THREE.Mesh(slatGeoS, teakMat);
      sl.position.set(sx, tubH * 0.5 - 0.01, sz);
      tubGroup.add(sl);
    }
  }

  // Dark bronze corner trim posts
  for (const [bx, bz] of [
    [-outerW * 0.485, -outerD * 0.485],
    [outerW * 0.485, -outerD * 0.485],
    [-outerW * 0.485, outerD * 0.485],
    [outerW * 0.485, outerD * 0.485],
  ]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.08, tubH - 0.04, 0.08), darkMetalMat);
    corner.position.set(bx, tubH * 0.5, bz);
    tubGroup.add(corner);
  }

  // Smooth rounded pearl-white acrylic spa coping rim (4 joined mitered strips framing open interior)
  const rimT = 0.24;
  const rimH = 0.085;
  const rimY = tubH + rimH * 0.35;
  const rimN = new THREE.Mesh(new RoundedBoxGeometry(outerW + 0.08, rimH, rimT, 3, 0.03), pearlAcrylicMat);
  rimN.position.set(0, rimY, -(outerD - rimT) * 0.5 - 0.02);
  const rimS = rimN.clone();
  rimS.position.z = (outerD - rimT) * 0.5 + 0.02;
  const rimW = new THREE.Mesh(new RoundedBoxGeometry(rimT, rimH, outerD + 0.08, 3, 0.03), pearlAcrylicMat);
  rimW.position.set(-(outerW - rimT) * 0.5 - 0.02, rimY, 0);
  const rimE = rimW.clone();
  rimE.position.x = (outerW - rimT) * 0.5 + 0.02;
  tubGroup.add(rimN, rimS, rimW, rimE);

  // Inner tiled mosaic basin floor + submerged perimeter bench seating
  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 2.00), basinTileMat);
  innerFloor.position.y = 0.18;
  tubGroup.add(innerFloor);

  for (const [bw, bd, bx, bz] of [
    [2.38, 0.40, 0, -0.78],
    [2.38, 0.40, 0, 0.78],
    [0.40, 1.24, -0.99, 0],
    [0.40, 1.24, 0.99, 0],
  ]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.26, bd), basinTileMat);
    bench.position.set(bx, 0.34, bz);
    tubGroup.add(bench);
  }

  // Brushed stainless-steel hydro-massage jet rings around inner wall
  const jetGeo = new THREE.TorusGeometry(0.038, 0.011, 8, 16);
  for (const jx of [-0.72, -0.24, 0.24, 0.72]) {
    for (const jz of [-0.96, 0.96]) {
      const jet = new THREE.Mesh(jetGeo, steelMat);
      jet.position.set(jx, 0.56, jz);
      tubGroup.add(jet);
    }
  }

  // 4 Contoured Charcoal-Taupe Ergonomic Spa Headrests
  const pillowGeo = new RoundedBoxGeometry(0.38, 0.11, 0.16, 4, 0.042);
  for (const [hx, hz, ry] of [
    [-0.64, -1.10, 0], [0.64, -1.10, 0],
    [-0.64, 1.10, Math.PI], [0.64, 1.10, Math.PI],
  ]) {
    const hr = new THREE.Mesh(pillowGeo, headrestMat);
    hr.position.set(hx, rimY + 0.055, hz);
    hr.rotation.y = ry;
    hr.rotation.x = 0.22;
    tubGroup.add(hr);
  }

  // Digital backlit touch spa control pad on front-right acrylic rim
  const padFrame = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.024, 0.13, 2, 0.008), darkMetalMat);
  padFrame.position.set(1.06, rimY + 0.04, 1.12);
  const padScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), panelGlowMat);
  padScreen.rotation.x = -Math.PI / 2;
  padScreen.position.set(1.06, rimY + 0.054, 1.12);
  tubGroup.add(padFrame, padScreen);

  // Curved brushed stainless-steel spa entry handrail on right side
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.66, 0.0, 0.25),
    new THREE.Vector3(1.66, 0.88, 0.25),
    new THREE.Vector3(1.52, 1.04, 0.18),
    new THREE.Vector3(1.26, 1.00, 0.08),
    new THREE.Vector3(1.16, 0.72, 0.04),
  ]);
  const handrail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 22, 0.024, 10, false), steelMat);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.024, 16), steelMat);
  flange.position.set(1.66, 0.012, 0.25);
  tubGroup.add(handrail, flange);

  group.add(addShadow(tubGroup));

  // === 3. UPGRADED MULTI-JET BUBBLING VORONOI SPA WATER SHADER ===
  const waterUniforms = {
    uTime: { value: 0 },
    uMoodNight: { value: 0.0 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r1 = sin(length(uv - vec2(0.28, 0.26)) * 28.0 - uTime * 7.2) * 0.008;
        float r2 = sin(length(uv - vec2(0.72, 0.26)) * 28.0 - uTime * 6.8) * 0.008;
        float r3 = sin(length(uv - vec2(0.50, 0.76)) * 24.0 - uTime * 6.2) * 0.008;
        p.y += r1 + r2 + r3;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMoodNight;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float voronoi(vec2 uv, float t) {
        vec2 n = floor(uv);
        vec2 f = fract(uv);
        float d1 = 8.0, d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = 0.5 + 0.4 * sin(t + 6.2831 * hash22(n + g));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) { d2 = d1; d1 = d; }
            else if (d < d2) { d2 = d; }
          }
        }
        return pow(1.0 - smoothstep(0.0, 0.25, sqrt(d2) - sqrt(d1)), 2.2);
      }

      void main() {
        vec2 uv = vUv;
        float c1 = voronoi(uv * 6.5 + vec2(uTime * 0.14, -uTime * 0.10), uTime * 1.4);
        float c2 = voronoi(uv * 9.0 - vec2(uTime * 0.11, uTime * 0.15), uTime * 1.8);
        float caust = c1 * 0.6 + c2 * 0.4;

        // Aerated white hydro-jet foam plumes around 4 active jets
        float j1 = exp(-pow(length(uv - vec2(0.24, 0.20)), 2.0) * 58.0);
        float j2 = exp(-pow(length(uv - vec2(0.76, 0.20)), 2.0) * 58.0);
        float j3 = exp(-pow(length(uv - vec2(0.24, 0.80)), 2.0) * 58.0);
        float j4 = exp(-pow(length(uv - vec2(0.76, 0.80)), 2.0) * 58.0);
        float bubblePulse = 0.72 + 0.28 * sin(uTime * 9.0 + uv.x * 24.0 + uv.y * 19.0);
        float foam = clamp((j1 + j2 + j3 + j4) * bubblePulse * 1.25, 0.0, 1.0);

        // Edge meniscus glow from underwater LED cove
        float edgeDist = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
        float ledGlow = exp(-edgeDist * 14.0) * mix(0.25, 0.92, uMoodNight);

        vec3 deep = mix(vec3(0.08, 0.56, 0.72), vec3(0.06, 0.36, 0.54), uMoodNight);
        vec3 bright = vec3(0.28, 0.88, 0.98);
        vec3 col = mix(deep, bright, clamp(caust * 0.65 + ledGlow * 0.55, 0.0, 1.0));
        col += vec3(0.45, 0.95, 1.0) * ledGlow * 0.45;
        col = mix(col, vec3(0.95, 0.99, 1.0), foam * 0.74);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
        col = mix(col, vec3(0.76, 0.92, 0.99), fresnel * 0.35 * (1.0 - uMoodNight * 0.6));

        gl_FragColor = vec4(col, 0.86);
      }
    `,
  });

  const waterGeo = new THREE.PlaneGeometry(2.44, 2.00, 32, 26);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(cx, 4.94, cz);
  group.add(waterMesh);

  // === 4. SPA SIDE CADDY TABLE (Champagne Bucket, Bottle, Flutes & Rolled Towels) ===
  const caddy = new THREE.Group();
  caddy.position.set(-2.05, 4.27, 2.85);
  const cFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.04, 18), darkMetalMat);
  cFoot.position.y = 0.02;
  const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.48, 14), darkMetalMat);
  cStem.position.y = 0.26;
  const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.31, 0.04, 24), travertineMat);
  cTop.position.y = 0.52;
  caddy.add(cFoot, cStem, cTop);

  // Brushed stainless ice bucket + angled champagne bottle + 2 slender flutes
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.08, 0.19, 18), steelMat);
  bucket.position.set(-0.08, 0.635, -0.04);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.26, 12), bottleMat);
  bottle.position.set(-0.10, 0.72, -0.04);
  bottle.rotation.z = 0.22;
  caddy.add(bucket, bottle);

  for (const [fx, fz] of [[0.11, 0.07], [0.16, -0.05]]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.008, 10), glassMat);
    base.position.set(fx, 0.544, fz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), glassMat);
    stem.position.set(fx, 0.585, fz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.014, 0.095, 10), glassMat);
    cup.position.set(fx, 0.665, fz);
    caddy.add(base, stem, cup);
  }
  group.add(addShadow(caddy));

  // Stack of 2 plush rolled white spa towels beside the tub step
  const rollGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.42, 14);
  rollGeo.rotateZ(Math.PI / 2);
  const t1 = new THREE.Mesh(rollGeo, towelMat);
  t1.position.set(2.15, 4.34, 2.75);
  const t2 = new THREE.Mesh(rollGeo, towelMat);
  t2.position.set(2.15, 4.34, 2.91);
  const t3 = new THREE.Mesh(rollGeo, towelMat);
  t3.position.set(2.15, 4.46, 2.83);
  group.add(addShadow(new THREE.Group().add(t1, t2, t3)));

  // === 5. ARCHITECTURAL GLASS HURRICANE LANTERN (warm glow in Golden Hour & Twilight) ===
  const lantern = new THREE.Group();
  lantern.position.set(2.22, 4.27, 1.38);
  const lBase = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.05, 0.28, 2, 0.01), darkMetalMat);
  lBase.position.y = 0.025;
  const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), glassMat);
  lFrame.position.y = 0.22;
  const lCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), candleGlowMat);
  lCandle.position.y = 0.12;
  const lTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.28), darkMetalMat);
  lTop.position.y = 0.405;
  lantern.add(lBase, lFrame, lCandle, lTop);
  group.add(lantern);

  // === 6. COMPACT CERAMIC OLIVE PLANTER (lush Mediterranean touch on rear-left corner) ===
  const planter = new THREE.Group();
  planter.position.set(-2.22, 4.27, 1.05);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.56, 20), planterMat);
  pot.position.y = 0.28;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.72, 8), cedarSkirtMat);
  trunk.position.y = 0.86;
  planter.add(pot, trunk);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.05, 1), leafMat);
    puff.position.set(Math.cos(a) * 0.22, 1.24 + (i % 3) * 0.12, Math.sin(a) * 0.22);
    puff.scale.set(1.2, 0.85, 1.2);
    planter.add(puff);
  }
  group.add(addShadow(planter));

  function update(time) {
    waterUniforms.uTime.value = time;
  }

  function setMood(moodKey) {
    if (moodKey === 'midday') {
      waterUniforms.uMoodNight.value = 0.0;
      ledStripMat.color.set('#b8d9df');
      candleGlowMat.color.set('#f5d89e');
      panelGlowMat.color.set('#58d2e6');
    } else if (moodKey === 'sunset') {
      waterUniforms.uMoodNight.value = 0.42;
      ledStripMat.color.set('#ffd596');
      candleGlowMat.color.set('#ffcf78');
      panelGlowMat.color.set('#78f4ff');
    } else {
      waterUniforms.uMoodNight.value = 1.0;
      ledStripMat.color.set('#ffdc9c');
      candleGlowMat.color.set('#ffbe55');
      panelGlowMat.color.set('#8af7ff');
    }
  }

  return { group, update, setMood };
}
