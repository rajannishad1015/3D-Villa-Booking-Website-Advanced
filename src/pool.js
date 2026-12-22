import * as THREE from 'three';

/**
 * Generates a tileable 512x512 RGB tangent-space normal map from
 * periodic multi-directional Gerstner-like wave harmonics.
 */
function createWaterNormalMap(size = 512) {
  const data = new Uint8Array(size * size * 4);
  const waves = [
    { kx: 2, ky: 1, amp: 0.24, phase: 0.3 },
    { kx: -1, ky: 3, amp: 0.20, phase: 1.7 },
    { kx: 4, ky: -2, amp: 0.14, phase: 2.9 },
    { kx: -3, ky: -4, amp: 0.12, phase: 0.8 },
    { kx: 6, ky: 5, amp: 0.08, phase: 4.1 },
    { kx: -7, ky: 4, amp: 0.07, phase: 5.2 },
    { kx: 9, ky: -8, amp: 0.05, phase: 1.2 },
    { kx: -11, ky: -7, amp: 0.04, phase: 3.6 },
  ];
  const twoPi = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let dx = 0;
      let dy = 0;
      for (const w of waves) {
        const arg = twoPi * (w.kx * u + w.ky * v) + w.phase;
        const c = Math.cos(arg) * w.amp;
        dx += c * w.kx;
        dy += c * w.ky;
      }
      const nx = -dx * 0.16;
      const ny = -dy * 0.16;
      const nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Shared GLSL Voronoi caustic web helper (authentic sunlight pool refraction net) */
const VORONOI_GLSL = /* glsl */ `
  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  float causticPattern(vec2 uv, float time) {
    vec2 n = floor(uv);
    vec2 f = fract(uv);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.42 * sin(time * 0.95 + 6.2831 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    // Thin crisp bright ridge where Voronoi cells meet
    float edge = clamp(sqrt(d2) - sqrt(d1), 0.0, 1.0);
    return pow(1.0 - smoothstep(0.0, 0.24, edge), 2.3);
  }
`;

/** Exact submerged floor height in world space (matches Sculta pool_baja_shelf & steps) */
const DEPTH_GLSL = /* glsl */ `
  float poolDepthAt(vec2 xz) {
    // Deep basin default (~1.52 m)
    float depth = 1.52;
    // Right Baja tanning shelf (shallow ~0.46 m)
    if (xz.x > 6.06 && xz.x < 8.24 && xz.y > 12.20 && xz.y < 18.72) {
      depth = 0.46;
    }
    // Entry step 1 (~0.72 m)
    else if (xz.x > 5.00 && xz.x <= 6.08 && xz.y > 12.20 && xz.y < 14.48) {
      depth = 0.72;
    }
    // Entry step 2 (~1.00 m)
    else if (xz.x > 4.00 && xz.x <= 5.02 && xz.y > 12.20 && xz.y < 13.72) {
      depth = 1.00;
    }
    // Left submerged lounge bench (~0.70 m)
    else if (xz.x > -8.24 && xz.x < -7.16 && xz.y > 12.20 && xz.y < 18.72) {
      depth = 0.70;
    }
    return depth;
  }
`;

export function createRealisticPool(scene, renderer, options = {}) {
  const waterY = options.waterY ?? 0.175;
  const width = 16.44;
  const length = 6.84;
  const centerZ = 15.62;

  const group = new THREE.Group();
  group.name = 'realistic_pool_system';
  scene.add(group);

  const normalMap = createWaterNormalMap(512);

  // Crisp 768x768 planar reflection (1.8x faster than 1024, sharp on rippled water!)
  // Frustum-culled so offscreen angles pay ZERO reflection cost with ZERO quality loss!
  const reflSize = 768;
  const _frustum = new THREE.Frustum();
  const _projScreenMatrix = new THREE.Matrix4();
  const _poolBox = new THREE.Box3(
    new THREE.Vector3(-8.5, -0.2, 12.0),
    new THREE.Vector3(8.5, 0.5, 19.3)
  );
  const reflTarget = new THREE.WebGLRenderTarget(reflSize, reflSize, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
  });
  const reflCamera = new THREE.PerspectiveCamera();
  const textureMatrix = new THREE.Matrix4();
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(waterY - 0.03));
  const virtualPos = new THREE.Vector3();
  const lookAtPos = new THREE.Vector3();
  const viewVec = new THREE.Vector3();
  const targetVec = new THREE.Vector3();
  const upVec = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();
  const reflNormal = new THREE.Vector3(0, 1, 0);
  const poolOrigin = new THREE.Vector3(0, waterY, centerZ);

  // 1. Main Infinity Pool Water Surface (planar reflection + depth absorption + Voronoi caustics)
  const waterUniforms = {
    uTime: { value: 0 },
    uReflTex: { value: reflTarget.texture },
    uTextureMatrix: { value: textureMatrix },
    uNormalMap: { value: normalMap },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.62, 0.68).normalize() },
    uSunColor: { value: new THREE.Color('#fff6e5') },
    uShallowColor: { value: new THREE.Color('#2fb4c8') },
    uDeepColor: { value: new THREE.Color('#0a4d68') },
    uCausticStrength: { value: 0.42 },
    uLedStrength: { value: 0.12 },
    uMoodNight: { value: 0.0 },
  };

  const waterGeo = new THREE.PlaneGeometry(width, length, 88, 36);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform mat4 uTextureMatrix;
      varying vec3 vWorldPos;
      varying vec4 vReflCoord;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 0.95 + uTime * 1.45) * cos(p.z * 1.15 - uTime * 1.1) * 0.009
                + sin((p.x * 1.7 - p.z * 1.4) + uTime * 1.9) * 0.005;
        p.y += w;

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vReflCoord = uTextureMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uReflTex;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform float uCausticStrength;
      uniform float uLedStrength;
      uniform float uMoodNight;
      varying vec3 vWorldPos;
      varying vec4 vReflCoord;
      varying vec2 vUv;

      ${VORONOI_GLSL}
      ${DEPTH_GLSL}

      void main() {
        vec2 p = vWorldPos.xz;

        // Dual counter-drifting tiled normal maps for silky organic ripples
        vec2 nUv1 = p * 0.21 + vec2(uTime * 0.022, -uTime * 0.016);
        vec2 nUv2 = p * 0.36 + vec2(-uTime * 0.018, uTime * 0.027);
        vec2 nUv3 = p * 0.62 + vec2(uTime * 0.012, uTime * 0.014);

        vec3 n1 = texture2D(uNormalMap, nUv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, nUv2).rgb * 2.0 - 1.0;
        vec3 n3 = texture2D(uNormalMap, nUv3).rgb * 2.0 - 1.0;
        vec3 rawN = normalize(vec3(
          n1.x * 0.55 + n2.x * 0.45 + n3.x * 0.25,
          1.0,
          n1.y * 0.55 + n2.y * 0.45 + n3.y * 0.25
        ));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // Gentle ripple normal for clean architectural reflection
        vec3 n = normalize(mix(vec3(0.0, 1.0, 0.0), rawN, 0.36));

        // Sample live planar reflection of villa, loungers, palms & sky
        vec4 reflUv = vReflCoord;
        vec2 distort = rawN.xz * (0.048 + 0.018 * (1.0 - vUv.y));
        reflUv.xy += distort * reflUv.w;
        vec3 reflCol = texture2DProj(uReflTex, reflUv).rgb;

        // Depth-aware optical water color (Baja shelf / steps glow lighter turquoise!)
        float depth = poolDepthAt(p);
        float shallowMask = clamp(1.0 - (depth - 0.45) / 1.1, 0.0, 1.0);
        // Dark mosaic floor seen slightly beneath shallow areas
        vec2 tileUv = p * 2.8 + rawN.xz * 0.14;
        float tileGrid = smoothstep(0.0, 0.14, abs(fract(tileUv.x) - 0.5))
                       * smoothstep(0.0, 0.14, abs(fract(tileUv.y) - 0.5));
        float tileVar = fract(sin(dot(floor(tileUv), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 mosaicCol = mix(vec3(0.09, 0.13, 0.16), vec3(0.18, 0.25, 0.30), tileVar) * (0.82 + 0.18 * tileGrid);

        vec3 waterTint = mix(uDeepColor, uShallowColor, pow(shallowMask, 0.85) * 0.78 + 0.12);
        // Full double-layered Voronoi sunlight caustics refracted onto floor & shallow steps
        float caust1 = causticPattern(p * 1.15 + rawN.xz * 0.35 + vec2(uTime * 0.08, 0.0), uTime);
        float caust2 = causticPattern(p * 1.55 - rawN.xz * 0.25 + vec2(-uTime * 0.06, uTime * 0.09), uTime * 1.15);
        float caust = (caust1 * 0.65 + caust2 * 0.45) * uCausticStrength;
        // Stronger crisp caustics on shallow Baja shelf & steps
        float caustBoost = mix(0.75, 1.45, shallowMask);
        vec3 underWaterCol = mix(mosaicCol, waterTint, clamp(0.42 + depth * 0.36, 0.45, 0.88));
        underWaterCol += vec3(0.45, 0.90, 0.98) * caust * caustBoost;

        // Underwater cove LED glow along the back wall (4 evenly spaced lights)
        float ledDist = 0.0;
        for (int i = 0; i < 4; i++) {
          float lx = -6.0 + float(i) * 4.0;
          float d = length((p - vec2(lx, 12.6)) * vec2(0.55, 0.95));
          ledDist += exp(-d * d * 0.22);
        }
        underWaterCol += vec3(0.14, 0.82, 0.96) * ledDist * uLedStrength;

        // Edge meniscus darkening right against dark slate coping
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x) * 16.4, min(vUv.y, 1.0 - vUv.y) * 6.8);
        float edgeAO = smoothstep(0.0, 0.55, edgeDist);
        underWaterCol *= mix(0.74, 1.0, edgeAO);

        // Schlick Fresnel blending true reflection over refracted pool body
        float cosTheta = max(dot(viewDir, n), 0.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - cosTheta, 4.2);
        float reflMix = clamp(fresnel * 1.15 + 0.08, 0.10, 0.82);
        // Slightly calmer reflection at night so glowing underwater LEDs shine through
        reflMix *= mix(1.0, 0.62, uMoodNight);

        vec3 col = mix(underWaterCol, reflCol, reflMix);

        // Crisp sunlit micro-sparkles
        vec3 sunDir = normalize(uSunDir);
        vec3 halfVec = normalize(sunDir + viewDir);
        float specSharp = pow(max(dot(rawN, halfVec), 0.0), 420.0);
        float specBroad = pow(max(dot(n, halfVec), 0.0), 72.0);
        col += uSunColor * (specSharp * 2.2 + specBroad * 0.24) * (1.0 - uMoodNight * 0.8);

        // Soft bright aerated shimmer line right along the infinity weir overflow crest (front edge)
        float weirFoam = smoothstep(0.95, 1.0, vUv.y) * (0.45 + 0.55 * n3.x);
        col = mix(col, vec3(0.78, 0.92, 0.96), clamp(weirFoam * 0.34, 0.0, 0.38));

        // Semi-transparent so Sculta's actual slate basin & steps show through subtly
        float alpha = clamp(0.74 + fresnel * 0.20 + shallowMask * 0.02, 0.72, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, waterY, centerZ);
  group.add(waterMesh);

  // 2. Infinity Edge Cascading Water Sheet (front slate weir wall overflow!)
  const cascadeGeo = new THREE.PlaneGeometry(16.6, 1.78, 32, 1);
  const cascadeUniforms = {
    uTime: { value: 0 },
    uSunColor: { value: new THREE.Color('#fff6e5') },
    uMoodNight: { value: 0.0 },
  };
  const cascadeMat = new THREE.ShaderMaterial({
    uniforms: cascadeUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunColor;
      uniform float uMoodNight;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float streak1 = sin(vUv.x * 78.0 + sin(vUv.y * 8.0 + uTime * 3.8) * 1.4) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 134.0 - uTime * 0.6 + vUv.y * 14.0 + uTime * 5.2) * 0.5 + 0.5;
        float flow = smoothstep(0.35, 0.95, streak1 * 0.6 + streak2 * 0.4);
        float topCrest = smoothstep(0.82, 1.0, vUv.y);
        vec3 col = mix(vec3(0.30, 0.46, 0.54), vec3(0.85, 0.94, 0.98), flow * 0.55 + topCrest * 0.5);
        col *= mix(1.0, 0.25, uMoodNight);
        float alpha = (0.14 + flow * 0.16 + topCrest * 0.26) * smoothstep(0.0, 0.15, vUv.y);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const cascadeMesh = new THREE.Mesh(cascadeGeo, cascadeMat);
  cascadeMesh.position.set(0, -0.68, 19.15);
  group.add(cascadeMesh);

  // 3. Recessed Underwater LED Lens Discs along the rear pool wall (Z = 12.26)
  const ledGeo = new THREE.CircleGeometry(0.14, 16);
  const ledMat = new THREE.MeshBasicMaterial({ color: '#68f0ff' });
  const ledMeshes = [];
  for (let i = 0; i < 4; i++) {
    const disc = new THREE.Mesh(ledGeo, ledMat);
    disc.position.set(-6.0 + i * 4.0, -0.58, 12.28);
    group.add(disc);
    ledMeshes.push(disc);
  }

  // 4. Subtle Wet-Stone Rim Darkening around the slate coping (makes wet stone glisten!)
  const wetRimMat = new THREE.MeshPhysicalMaterial({
    color: '#2c353c',
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const wetCrest = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.015, 0.42), wetRimMat);
  wetCrest.position.set(0, 0.242, 18.88);
  group.add(wetCrest);

  // 5. Realistic Bubbling Jacuzzi Water Shader
  const jacUniforms = {
    uTime: { value: 0 },
    uNormalMap: { value: normalMap },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.62, 0.68).normalize() },
    uSunColor: { value: new THREE.Color('#fff6e5') },
    uMoodNight: { value: 0.0 },
  };
  const jacMat = new THREE.ShaderMaterial({
    uniforms: jacUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 8.0 + uTime * 5.2) * cos(p.z * 8.0 - uTime * 4.6) * 0.012;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uMoodNight;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      ${VORONOI_GLSL}

      void main() {
        vec2 p = vWorldPos.xz;
        vec3 n1 = texture2D(uNormalMap, p * 0.9 + vec2(uTime * 0.11, -uTime * 0.08)).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, p * 1.4 + vec2(-uTime * 0.09, uTime * 0.12)).rgb * 2.0 - 1.0;
        vec3 n = normalize(vec3((n1.x + n2.x) * 0.65, 1.0, (n1.y + n2.y) * 0.65));

        float caust = causticPattern(p * 3.2 + n.xz * 0.2, uTime * 1.8);
        // Subtle aerated white bubble rings near jets
        float distC = length(vUv - vec2(0.5));
        float bubbles = smoothstep(0.55, 0.85, sin(distC * 26.0 - uTime * 6.5) * 0.5 + 0.5) * smoothstep(0.48, 0.18, distC);

        vec3 base = mix(vec3(0.08, 0.62, 0.78), vec3(0.32, 0.88, 0.96), caust * 0.55 + bubbles * 0.35);
        base += vec3(0.18, 0.62, 0.72) * mix(0.25, 0.85, uMoodNight);
        base = mix(base, vec3(0.92, 0.98, 1.0), bubbles * 0.28);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 120.0);
        base += uSunColor * spec * 1.1;

        gl_FragColor = vec4(base, 0.84);
      }
    `,
  });

  // Update planar reflection camera and render reflection texture
  function updateReflection(mainCamera) {
    virtualPos.setFromMatrixPosition(mainCamera.matrixWorld);
    if (virtualPos.y <= waterY + 0.05) return; // Below water surface

    viewVec.subVectors(poolOrigin, virtualPos);
    viewVec.reflect(reflNormal).negate();
    viewVec.add(poolOrigin);

    rotMat.extractRotation(mainCamera.matrixWorld);
    lookAtPos.set(0, 0, -1).applyMatrix4(rotMat).add(mainCamera.position);
    targetVec.subVectors(poolOrigin, lookAtPos);
    targetVec.reflect(reflNormal).negate();
    targetVec.add(poolOrigin);

    reflCamera.position.copy(viewVec);
    upVec.set(0, 1, 0).applyMatrix4(rotMat).reflect(reflNormal);
    reflCamera.up.copy(upVec);
    reflCamera.lookAt(targetVec);
    reflCamera.fov = mainCamera.fov;
    reflCamera.aspect = mainCamera.aspect;
    reflCamera.near = mainCamera.near;
    reflCamera.far = mainCamera.far;
    reflCamera.updateMatrixWorld();
    reflCamera.projectionMatrix.copy(mainCamera.projectionMatrix);

    textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    textureMatrix.multiply(reflCamera.projectionMatrix);
    textureMatrix.multiply(reflCamera.matrixWorldInverse);

    // Hide pool water meshes during reflection pass & clip everything beneath the surface
    const prevTarget = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevClips = renderer.clippingPlanes;
    waterMesh.visible = false;
    cascadeMesh.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.clippingPlanes = [clipPlane];

    renderer.setRenderTarget(reflTarget);
    renderer.clear();
    renderer.render(scene, reflCamera);

    renderer.setRenderTarget(prevTarget);
    renderer.clippingPlanes = prevClips;
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    waterMesh.visible = true;
    cascadeMesh.visible = true;
  }

  function setMood(moodKey, sunPos, sunColor) {
    const dir = new THREE.Vector3(...sunPos).normalize();
    waterUniforms.uSunDir.value.copy(dir);
    waterUniforms.uSunColor.value.set(sunColor);
    cascadeUniforms.uSunColor.value.set(sunColor);
    jacUniforms.uSunDir.value.copy(dir);
    jacUniforms.uSunColor.value.set(sunColor);

    if (moodKey === 'midday') {
      waterUniforms.uShallowColor.value.set('#2ebbd0');
      waterUniforms.uDeepColor.value.set('#0e5874');
      waterUniforms.uCausticStrength.value = 0.48;
      waterUniforms.uLedStrength.value = 0.08;
      waterUniforms.uMoodNight.value = 0.0;
      cascadeUniforms.uMoodNight.value = 0.0;
      jacUniforms.uMoodNight.value = 0.0;
      ledMat.color.set('#3ca8bd');
    } else if (moodKey === 'sunset') {
      waterUniforms.uShallowColor.value.set('#2694ad');
      waterUniforms.uDeepColor.value.set('#0d3f58');
      waterUniforms.uCausticStrength.value = 0.34;
      waterUniforms.uLedStrength.value = 0.42;
      waterUniforms.uMoodNight.value = 0.32;
      cascadeUniforms.uMoodNight.value = 0.32;
      jacUniforms.uMoodNight.value = 0.35;
      ledMat.color.set('#5de8ff');
    } else {
      waterUniforms.uShallowColor.value.set('#146a82');
      waterUniforms.uDeepColor.value.set('#052030');
      waterUniforms.uCausticStrength.value = 0.24;
      waterUniforms.uLedStrength.value = 0.92;
      waterUniforms.uMoodNight.value = 1.0;
      cascadeUniforms.uMoodNight.value = 1.0;
      jacUniforms.uMoodNight.value = 1.0;
      ledMat.color.set('#7ff4ff');
    }
  }

  let _lastReflTime = -1;
  const _lastCamPos = new THREE.Vector3(1e9, 1e9, 1e9);
  const _lastCamQuat = new THREE.Quaternion();

  function update(time, camera) {
    waterUniforms.uTime.value = time;
    cascadeUniforms.uTime.value = time;
    jacUniforms.uTime.value = time;
    // Skip reflection pass ONLY when pool is outside frustum OR camera is idle & <120ms elapsed
    _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreenMatrix);
    if (!_frustum.intersectsBox(_poolBox)) return;

    const camMoved =
      camera.position.distanceToSquared(_lastCamPos) > 0.0004 ||
      Math.abs(1 - Math.abs(camera.quaternion.dot(_lastCamQuat))) > 0.00001;
    if (camMoved || _lastReflTime < 0 || time - _lastReflTime > 0.12) {
      updateReflection(camera);
      _lastCamPos.copy(camera.position);
      _lastCamQuat.copy(camera.quaternion);
      _lastReflTime = time;
    }
  }

  return {
    group,
    waterMesh,
    jacuzziMaterial: jacMat,
    setMood,
    update,
  };
}
