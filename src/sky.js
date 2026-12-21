import * as THREE from 'three';

/**
 * Physically based atmospheric scattering sky dome (Rayleigh + Mie + Ozone)
 * with animated volumetric-shaded cumulus & high wispy cirrus clouds,
 * realistic solar disc & aureole, twilight pink-violet belt, moon & twinkling stars.
 */
export function createPhysicalSky() {
  const skyGeo = new THREE.SphereGeometry(380, 48, 32);

  const uniforms = {
    uTime: { value: 0.0 },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.62, 0.68).normalize() },
    uCloudCover: { value: 0.44 },
    uCloudSpeed: { value: 0.012 },
    uExposure: { value: 1.08 },
    uGroundColor: { value: new THREE.Color('#2c3a24') },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uCloudCover;
      uniform float uCloudSpeed;
      uniform float uExposure;
      uniform vec3 uGroundColor;
      varying vec3 vWorldDir;

      // Fast deterministic hash & 2D value noise
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      // Henyey-Greenstein phase function for realistic Mie forward scatter (sun glow + silver lining)
      float phaseHG(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
      }

      // Rayleigh phase function
      float phaseRayleigh(float cosTheta) {
        return 0.75 * (1.0 + cosTheta * cosTheta);
      }

      // Physical sky luminance from view direction & sun elevation
      vec3 computeAtmosphere(vec3 dir, vec3 sunDir) {
        float mu = dot(dir, sunDir);
        float y = max(dir.y, 0.0);
        float sunElev = sunDir.y;

        // Day / twilight / night smooth factors
        float dayFactor = smoothstep(-0.08, 0.24, sunElev);
        float sunsetFactor = exp(-pow((sunElev - 0.04) / 0.19, 2.0));
        float nightFactor = smoothstep(0.06, -0.22, sunElev);

        // Optical depth approximation (thicker air mass near horizon)
        float airMass = 1.0 / max(y + 0.08, 0.08);
        float horizonT = exp(-y * 4.2);

        // Rayleigh blue zenith -> scattering pale azure horizon
        vec3 zenithDay = vec3(0.09, 0.28, 0.72);
        vec3 horizonDay = vec3(0.56, 0.76, 0.96);
        vec3 zenithTwilight = vec3(0.07, 0.12, 0.30);
        vec3 horizonTwilight = vec3(0.95, 0.48, 0.24);
        vec3 zenithNight = vec3(0.014, 0.028, 0.068);
        vec3 horizonNight = vec3(0.045, 0.082, 0.165);

        vec3 zenith = mix(zenithNight, mix(zenithTwilight, zenithDay, dayFactor), clamp(1.0 - nightFactor, 0.0, 1.0));
        vec3 horizon = mix(horizonNight, mix(horizonTwilight, horizonDay, dayFactor), clamp(1.0 - nightFactor, 0.0, 1.0));

        // Ozone-band delicate pink/violet belt during golden hour & dusk
        vec3 ozoneBelt = vec3(0.58, 0.30, 0.48) * sunsetFactor * exp(-pow((y - 0.16) / 0.14, 2.0)) * 0.42;

        // Rayleigh scattering curve across elevation
        vec3 sky = mix(zenith, horizon, pow(horizonT, 0.85));
        sky *= 0.82 + 0.24 * phaseRayleigh(mu);
        sky += ozoneBelt;

        // Warm Mie forward scattering glow around the sun
        float mie = phaseHG(mu, 0.76);
        vec3 sunWarm = mix(vec3(1.0, 0.46, 0.16), vec3(1.0, 0.94, 0.82), smoothstep(0.02, 0.32, sunElev));
        float sunHorizonBoost = 1.0 + 0.75 * sunsetFactor;
        sky += sunWarm * mie * 0.36 * sunHorizonBoost * (1.0 - nightFactor * 0.92);

        // Subtle atmospheric extinction tint on horizon opposite the sun (Belt of Venus)
        float antiSun = clamp(-mu, 0.0, 1.0);
        sky = mix(sky, sky * vec3(0.86, 0.80, 0.96), antiSun * sunsetFactor * horizonT * 0.45);

        // Crisp physical solar disc (hidden safely at night)
        float sunDisc = smoothstep(0.99935, 0.99972, mu) * smoothstep(-0.04, 0.02, sunElev);
        float sunHalo = pow(max(mu, 0.0), 180.0) * smoothstep(-0.05, 0.08, sunElev);
        sky += sunWarm * (sunDisc * 12.0 + sunHalo * 0.95);

        // Moon disc + gentle lunar glow at night
        vec3 moonDir = normalize(vec3(-sunDir.x * 0.9, max(0.32, -sunDir.y * 0.8 + 0.15), -sunDir.z * 0.9));
        float moonMu = dot(dir, moonDir);
        float moonDisc = smoothstep(0.9990, 0.99945, moonMu) * nightFactor;
        float moonHalo = pow(max(moonMu, 0.0), 42.0) * 0.22 * nightFactor;
        sky += vec3(0.78, 0.86, 0.98) * (moonDisc * 2.2 + moonHalo);

        // Avoid blowing out under excessive air mass
        sky = sky * (0.94 + 0.06 * clamp(airMass * 0.15, 0.0, 1.0));
        return max(sky, vec3(0.0));
      }

      // Cumulus cloud density field
      float cloudDensity(vec2 uv) {
        vec2 warp = vec2(fbm(uv * 0.75 + vec2(3.1, 1.4)), fbm(uv * 0.75 + vec2(7.4, -2.8)));
        float n = fbm(uv + (warp - 0.5) * 0.65);
        float coverage = 1.0 - uCloudCover;
        return smoothstep(coverage - 0.08, coverage + 0.34, n);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        vec3 sunDir = normalize(uSunDir);
        float sunElev = sunDir.y;

        vec3 col = computeAtmosphere(dir, sunDir);

        float dayFactor = smoothstep(-0.08, 0.24, sunElev);
        float sunsetFactor = exp(-pow((sunElev - 0.04) / 0.19, 2.0));
        float nightFactor = smoothstep(0.06, -0.22, sunElev);

        if (dir.y > 0.002) {
          float mu = dot(dir, sunDir);

          // === LAYER 1: High delicate wispy cirrus clouds ===
          vec2 cirrusUv = dir.xz / (dir.y + 0.22) * 1.45;
          cirrusUv += vec2(uTime * uCloudSpeed * 0.45, uTime * uCloudSpeed * 0.18);
          float cStreak = fbm(vec2(cirrusUv.x * 2.2, cirrusUv.y * 0.65));
          float cirrus = smoothstep(0.54, 0.86, cStreak) * 0.32 * smoothstep(0.04, 0.25, dir.y);
          vec3 cirrusTint = mix(vec3(0.18, 0.24, 0.36), mix(vec3(1.0, 0.68, 0.46), vec3(0.98, 0.99, 1.0), dayFactor), 1.0 - nightFactor * 0.9);
          col = mix(col, cirrusTint, cirrus * (1.0 - nightFactor * 0.55));

          // === LAYER 2: Volumetric-shaded fair-weather Mediterranean cumulus clouds ===
          float planeDist = 1.0 / (dir.y + 0.16);
          vec2 cloudUv = dir.xz * planeDist * 0.92 + vec2(uTime * uCloudSpeed, -uTime * uCloudSpeed * 0.42);
          float dens = cloudDensity(cloudUv);

          // Forward directional self-shadowing: sample density shifted toward sun!
          vec2 sunStep = sunDir.xz * 0.26 / max(sunDir.y + 0.35, 0.35);
          float densSun = cloudDensity(cloudUv + sunStep);
          float shadow = clamp(1.0 - (densSun - dens * 0.35) * 1.35, 0.18, 1.0);
          float lightEnergy = exp(-densSun * 1.45) * 0.72 + shadow * 0.45;

          // Silver-lining forward scatter right around cloud rims facing the sun
          float silver = phaseHG(mu, 0.72) * (1.0 - dens * 0.55) * 0.55;

          vec3 cloudSunDay = vec3(1.02, 1.00, 0.97);
          vec3 cloudShadeDay = vec3(0.52, 0.62, 0.78);
          vec3 cloudSunSunset = vec3(1.15, 0.56, 0.28);
          vec3 cloudShadeSunset = vec3(0.32, 0.24, 0.36);
          vec3 cloudNight = vec3(0.06, 0.09, 0.15);

          vec3 litCol = mix(cloudSunSunset, cloudSunDay, dayFactor);
          vec3 shadeCol = mix(cloudShadeSunset, cloudShadeDay, dayFactor);
          vec3 cloudCol = mix(shadeCol, litCol, clamp(lightEnergy, 0.0, 1.0));
          cloudCol += mix(vec3(1.0, 0.58, 0.28), vec3(1.0, 0.96, 0.88), dayFactor) * silver * (0.45 + 0.75 * sunsetFactor);
          cloudCol = mix(cloudCol, cloudNight, nightFactor * 0.92);

          // Smooth horizon aerial fade so clouds tuck gracefully behind distant mountains
          float horizonFade = smoothstep(0.015, 0.20, dir.y);
          float distFade = exp(-planeDist * 0.075);
          float alpha = dens * horizonFade * clamp(distFade + 0.25, 0.0, 1.0) * 0.90;

          // Soft atmospheric mist blending distant clouds into horizon hue
          vec3 hazeCol = computeAtmosphere(normalize(vec3(dir.x, 0.03, dir.z)), sunDir);
          cloudCol = mix(hazeCol, cloudCol, smoothstep(0.02, 0.28, dir.y));
          col = mix(col, cloudCol, alpha);

          // === LAYER 3: Twinkling Night Starfield (peaks through cloud gaps) ===
          if (nightFactor > 0.04) {
            vec2 sUv = dir.xz / max(dir.y + 0.18, 0.18) * 115.0;
            vec2 cell = floor(sUv);
            vec2 f = fract(sUv) - 0.5;
            float h = hash21(cell);
            if (h > 0.992) {
              float d = length(f);
              float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + h * 4.0) + h * 100.0);
              float star = smoothstep(0.18, 0.01, d) * twinkle;
              vec3 starTint = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.93, 0.80), fract(h * 17.3));
              col += starTint * star * nightFactor * (1.0 - alpha * 0.95) * smoothstep(0.04, 0.30, dir.y) * 1.4;
            }
          }
        } else {
          // Subtle soft ground bounce below horizon (used inside reflections)
          vec3 horizonBounce = computeAtmosphere(normalize(vec3(dir.x, 0.02, dir.z)), sunDir);
          col = mix(horizonBounce, uGroundColor * (0.35 + 0.65 * dayFactor), smoothstep(0.0, -0.35, dir.y));
        }

        // Gentle filmic saturation & exposure curve
        col = col * uExposure;
        col = col / (1.0 + col * 0.36);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.name = 'physical_sky_dome';

  function setSunDir(x, y, z) {
    uniforms.uSunDir.value.set(x, y, z).normalize();
  }

  function setCloudCover(cover) {
    uniforms.uCloudCover.value = THREE.MathUtils.clamp(cover, 0.0, 0.85);
  }

  function update(time) {
    uniforms.uTime.value = time;
  }

  return { mesh, uniforms, setSunDir, setCloudCover, update };
}
