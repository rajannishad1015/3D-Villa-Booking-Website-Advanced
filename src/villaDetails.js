import * as THREE from 'three';

/**
 * High-craft architectural detailing layer over the 43-part watertight Sculta GLB:
 * - Warm oiled cedar/teak soffit ceiling linings under cantilevered overhangs
 * - Razor-thin dark bronze shadow-gap drip trims around every fascia & roof edge
 * - Honed dark-slate ground plinth skirting & vertical stucco control-joint reveals
 * - Brushed stainless glass balustrade top rails, shoes & clamp spigots
 * - Sliding door top/bottom tracks, pull-bar handles & side privacy louvers
 * - Interior floating oak staircase visible through central glazing
 * - Rooftop skylight & subtle recessed glass-guarded jacuzzi deck details
 * - Under-lip LED coves, soffit downlights, sconce bezels & wall light-wash cones
 * - Minimalist brass villa crest plaque on the central projecting block
 * - Pleated sheer cream linen interior curtains & pathway bollards
 */
export function createVillaDetails() {
  const group = new THREE.Group();
  group.name = 'villa_architectural_details';

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#cfd4d9',
    roughness: 0.24,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#bfa16c',
    roughness: 0.30,
    metalness: 0.84,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#25292e',
    roughness: 0.36,
    metalness: 0.78,
  });
  const slatePlinthMat = new THREE.MeshStandardMaterial({
    color: '#3c4248',
    roughness: 0.68,
    metalness: 0.12,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: '#b8b0a3',
    roughness: 0.88,
    metalness: 0.0,
  });
  const stoneCapMat = new THREE.MeshStandardMaterial({
    color: '#d8d1c4',
    roughness: 0.74,
    metalness: 0.02,
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#f2ece1',
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
  });
  const skylightGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#88b6c4',
    roughness: 0.05,
    metalness: 0.20,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });

  // Procedural warm cedar/teak plank ceiling soffit texture (fast 256x256!)
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const sctx = sc.getContext('2d');
  sctx.fillStyle = '#8e6640';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    const tone = 136 + ((i * 19) % 24) - 12;
    sctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.71)}, ${Math.floor(tone * 0.44)})`;
    sctx.fillRect(0, y + 1, 256, 30);
    sctx.fillStyle = 'rgba(38,24,12,0.55)';
    sctx.fillRect(0, y, 256, 2);
  }
  const soffitTex = new THREE.CanvasTexture(sc);
  soffitTex.wrapS = soffitTex.wrapT = THREE.RepeatWrapping;
  soffitTex.repeat.set(3, 2);
  soffitTex.colorSpace = THREE.SRGBColorSpace;

  const cedarSoffitMat = new THREE.MeshStandardMaterial({
    map: soffitTex,
    roughness: 0.68,
    metalness: 0.02,
  });
  const woodAccentMat = new THREE.MeshStandardMaterial({
    color: '#7d6044',
    roughness: 0.65,
  });

  // Emissive mood-controlled materials
  const soffitLightMat = new THREE.MeshBasicMaterial({ color: '#e8e4dc' });
  const coveGlowMat = new THREE.MeshBasicMaterial({ color: '#d8cfc0' });
  const bollardGlowMat = new THREE.MeshBasicMaterial({ color: '#b8b2a8' });
  const pendantBulbMat = new THREE.MeshBasicMaterial({ color: '#f2eadc' });
  const interiorCeilMat = new THREE.MeshBasicMaterial({
    color: '#ffdfb0',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  const addBox = (w, h, d, x, y, z, mat, cast = false, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    group.add(m);
    return m;
  };

  // === 1. WARM CEDAR/TEAK SOFFIT CEILINGS UNDER CANTILEVERED OVERHANGS ===
  // Left dining loggia ceiling soffit (slightly recessed above Y = 3.15)
  addBox(10.6, 0.03, 8.2, -8.65, 3.148, -0.35, cedarSoffitMat, false, true);
  // Right lounger alcove ceiling soffit
  addBox(4.2, 0.03, 7.6, 11.2, 3.148, -0.25, cedarSoffitMat, false, true);
  // Upper left & right cantilevered wing awning soffits
  addBox(8.6, 0.025, 6.8, -7.25, 6.578, -1.15, cedarSoffitMat, false, true);
  addBox(8.6, 0.025, 6.8, 7.25, 6.578, -1.15, cedarSoffitMat, false, true);
  // Center bridge gallery awning soffit
  addBox(6.2, 0.025, 4.9, 0.0, 6.578, -2.15, cedarSoffitMat, false, true);

  // === 2. RAZOR-THIN DARK BRONZE SHADOW-GAP DRIP TRIMS ===
  // Lower cantilevered fascia front & side drip edges
  addBox(11.16, 0.045, 0.06, -8.85, 3.17, 4.10, darkMetalMat);
  addBox(11.16, 0.045, 0.06, 8.85, 3.17, 4.10, darkMetalMat);
  addBox(6.72, 0.05, 0.06, 0.0, 3.17, 4.86, darkMetalMat);
  addBox(0.06, 0.045, 9.24, -14.41, 3.17, -0.45, darkMetalMat);
  addBox(0.06, 0.045, 9.24, 14.41, 3.17, -0.45, darkMetalMat);
  // Upper cantilevered thin awning front & side flashing rims
  addBox(8.98, 0.045, 0.06, -7.25, 6.87, 2.46, darkMetalMat);
  addBox(8.98, 0.045, 0.06, 7.25, 6.87, 2.46, darkMetalMat);
  addBox(8.98, 0.04, 0.06, -7.25, 6.58, 2.46, darkMetalMat);
  addBox(8.98, 0.04, 0.06, 7.25, 6.58, 2.46, darkMetalMat);
  addBox(0.06, 0.045, 7.26, -11.71, 6.87, -1.15, darkMetalMat);
  addBox(0.06, 0.045, 7.26, 11.71, 6.87, -1.15, darkMetalMat);

  // === 3. GROUND-FLOOR SLATE PLINTH SKIRTING & STUCCO CONTROL SEAMS ===
  // Dark honed slate kickplate at bottom of central projecting wall & right/left solid piers
  addBox(3.42, 0.14, 0.06, 1.62, 0.27, 4.86, slatePlinthMat);
  addBox(0.06, 0.14, 5.25, 3.31, 0.27, 2.15, slatePlinthMat);
  addBox(0.06, 0.14, 4.05, -13.41, 0.27, -2.55, slatePlinthMat);

  // Subtle architectural panel control-joint reveal seams on central projecting block
  for (const sx of [-1.25, 0.02, 1.62]) {
    addBox(0.025, 0.88, 0.02, sx, 4.50, 4.855, seamMat);
  }
  addBox(0.025, 2.86, 0.02, 1.62, 1.68, 4.855, seamMat);
  addBox(6.62, 0.025, 0.02, 0.0, 4.05, 4.855, seamMat);
  // Subtle seams across wide left & right stucco fascia ribbons
  for (const fx of [-11.0, -7.2, -3.5, 3.5, 7.2, 11.0]) {
    addBox(0.025, 0.86, 0.02, fx, 3.60, 4.105, seamMat);
  }

  // === 4. MINIMALIST BRASS VILLA CREST / HOUSE NUMBER PLAQUE ===
  addBox(0.36, 0.18, 0.025, 0.62, 2.18, 4.865, darkMetalMat);
  addBox(0.30, 0.015, 0.03, 0.62, 2.22, 4.87, brassMat);
  addBox(0.18, 0.015, 0.03, 0.62, 2.15, 4.87, brassMat);

  // === 5. ARCHITECTURAL SIDE PRIVACY LOUVER SCREEN (far-left dining loggia) ===
  for (let i = 0; i < 8; i++) {
    addBox(0.045, 2.94, 0.14, -13.28, 1.68, 2.25 - i * 0.28, darkMetalMat, true, true);
  }

  // === 6. LIMESTONE COPING CAPS ON FLANKING STONE RETAINING WALLS ===
  addBox(5.16, 0.09, 0.80, -14.5, 4.38, -2.7, stoneCapMat, true, true);
  addBox(3.96, 0.09, 0.80, -16.2, 1.88, -0.6, stoneCapMat, true, true);
  addBox(5.16, 0.09, 0.80, 14.5, 4.38, -2.7, stoneCapMat, true, true);
  addBox(3.96, 0.09, 0.80, 16.2, 1.88, -0.6, stoneCapMat, true, true);

  // === 7. GLASS BALUSTRADE TOP RAILS, BASE SHOES & STAINLESS SPIGOTS ===
  const addRailHardware = (startX, endX, z) => {
    const len = Math.abs(endX - startX);
    const midX = (startX + endX) * 0.5;
    addBox(len, 0.034, 0.075, midX, 5.195, z, steelMat);
    addBox(len, 0.08, 0.09, midX, 4.28, z, darkMetalMat);

    const spigots = Math.max(2, Math.floor(len / 1.8));
    for (let i = 0; i <= spigots; i++) {
      const sx = startX + ((endX - startX) * i) / spigots;
      addBox(0.06, 0.14, 0.12, sx, 4.35, z, steelMat);
    }
  };
  addRailHardware(-14.18, -3.32, 4.02);
  addRailHardware(3.32, 14.18, 4.02);
  for (const sx of [-14.25, 14.25]) {
    addBox(0.075, 0.034, 6.2, sx, 5.195, 0.95, steelMat);
  }

  // === 8. SLIDING DOOR TRANSOM TRACKS & STAINLESS PULL HANDLES ===
  // Center bay door header + vertical stainless pull bar
  addBox(2.90, 0.08, 0.11, -1.65, 3.12, 4.53, darkMetalMat);
  addBox(0.025, 0.92, 0.04, -1.35, 1.25, 4.60, steelMat);
  // Right living pavilion header track & pull handle
  addBox(5.85, 0.08, 0.11, 6.18, 3.12, 3.53, darkMetalMat);
  addBox(0.025, 0.92, 0.04, 5.05, 1.25, 3.60, steelMat);
  // Upper suite sliding door header tracks
  addBox(5.72, 0.07, 0.11, -6.0, 6.59, 1.26, darkMetalMat);
  addBox(5.72, 0.07, 0.11, 6.0, 6.59, 1.26, darkMetalMat);

  // === 9. INTERIOR FLOATING OAK STAIRCASE (visible through central glass bay & upper bridge!) ===
  const stairGroup = new THREE.Group();
  stairGroup.name = 'floating_interior_staircase';
  const stepCount = 13;
  for (let i = 0; i < stepCount; i++) {
    const f = i / (stepCount - 1);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.065, 0.30), woodAccentMat);
    tread.position.set(0.65, 0.48 + f * 3.35, 1.85 - f * 3.15);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);
  }
  // Slender dark steel spine stringer underneath treads
  const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 4.55), darkMetalMat);
  stringer.position.set(0.65, 2.02, 0.28);
  stringer.rotation.x = Math.atan2(3.35, 3.15);
  stairGroup.add(stringer);
  group.add(stairGroup);

  // === 10. ROOFTOP SKYLIGHT (over center bridge gallery — shines in Aerial view!) ===
  const skyFrame = addBox(3.4, 0.18, 2.2, 0.0, 7.03, -2.15, darkMetalMat, true, true);
  skyFrame.name = 'roof_skylight_frame';
  const skyGlass = addBox(3.15, 0.04, 1.95, 0.0, 7.13, -2.15, skylightGlassMat, false, false);
  skyGlass.name = 'roof_skylight_glass';
  for (const mx of [-0.78, 0.0, 0.78]) {
    addBox(0.05, 0.06, 2.0, mx, 7.14, -2.15, darkMetalMat);
  }

  // Subtle recessed dark-bronze HVAC/privacy louver screen on left upper roof
  for (let i = 0; i < 6; i++) {
    addBox(2.2, 0.26, 0.04, -6.0, 7.30, -1.6 - i * 0.22, darkMetalMat, true, true);
  }

  // === 11. RECESSED SOFFIT LED DOWNLIGHTS & UNDER-LIP COVE GLOW ===
  const puckGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 14);
  const soffitSpots = [
    [-12.2, 3.13, 2.8], [-10.0, 3.13, 2.8], [-7.6, 3.13, 2.8], [-5.2, 3.13, 2.8],
    [-12.2, 3.13, 0.8], [-10.0, 3.13, 0.8], [-7.6, 3.13, 0.8], [-5.2, 3.13, 0.8],
    [10.2, 3.13, 2.8], [12.4, 3.13, 2.8],
    [10.2, 3.13, 0.8], [12.4, 3.13, 0.8],
    [-2.4, 3.13, 3.6], [-1.0, 3.13, 3.6],
    [-10.4, 6.56, 1.4], [-8.2, 6.56, 1.4], [-5.8, 6.56, 1.4], [-4.0, 6.56, 1.4],
    [4.0, 6.56, 1.4], [5.8, 6.56, 1.4], [8.2, 6.56, 1.4], [10.4, 6.56, 1.4],
  ];
  for (const [x, y, z] of soffitSpots) {
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.11, 14), darkMetalMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y - 0.004, z);
    group.add(rim);

    const puck = new THREE.Mesh(puckGeo, soffitLightMat);
    puck.position.set(x, y, z);
    group.add(puck);
  }

  // Linear recessed warm LED cove strips (under main terrace front lip + inside rooftop jacuzzi parapet!)
  addBox(27.8, 0.032, 0.04, 0.0, 0.16, 5.21, coveGlowMat);
  addBox(5.9, 0.035, 0.04, 0.0, 4.90, 4.49, coveGlowMat);

  // Machined dark bronze sconce bezels + soft vertical wall light-wash cones on central projecting block
  const coneGeo = new THREE.ConeGeometry(0.34, 1.05, 16, 1, true);
  const washMat = new THREE.MeshBasicMaterial({
    color: '#ffcf86',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (const sx of [2.20, 2.78]) {
    addBox(0.15, 0.48, 0.09, sx, 2.75, 4.88, darkMetalMat, true, false);
    const up = new THREE.Mesh(coneGeo, washMat);
    up.position.set(sx, 3.28, 4.91);
    up.rotation.x = Math.PI;
    group.add(up);

    const down = new THREE.Mesh(coneGeo, washMat);
    down.position.set(sx, 2.22, 4.91);
    group.add(down);
  }

  // === 12. PLEATED SHEER CREAM LINEN CURTAINS ===
  const addCurtain = (x, yBase, z, height = 2.52, width = 0.72) => {
    const geo = new THREE.PlaneGeometry(width, height, 10, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      p.setZ(i, Math.sin((px / width) * Math.PI * 5.0) * 0.065);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, curtainMat);
    mesh.position.set(x, yBase + height * 0.5, z);
    group.add(mesh);
  };
  addCurtain(-8.28, 4.08, 1.08, 2.52, 0.85);
  addCurtain(-3.82, 4.08, 1.08, 2.52, 0.85);
  addCurtain(3.82, 4.08, 1.08, 2.52, 0.85);
  addCurtain(8.28, 4.08, 1.08, 2.52, 0.85);
  addCurtain(3.85, 0.24, 3.28, 2.86, 0.90);
  addCurtain(8.45, 0.24, 3.28, 2.86, 0.90);
  addCurtain(-2.90, 0.24, 4.22, 2.86, 0.65);

  // === 13. ROOFTOP JACUZZI (replaced by bespoke src/rooftopSpa.js sanctuary) ===

  // === 14. INTERIOR ARCHVIZ DRESSING: Area Rugs, Framed Wall Art, Dining Pendants & Ceiling Glow ===
  const createArtTexture = (accentHex, secondaryHex) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ece6db';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(28, 30, 128, 132);
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(166, 98, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#26282a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 134);
    ctx.quadraticCurveTo(128, 42, 214, 120);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const rugMatA = new THREE.MeshStandardMaterial({ color: '#dcd5c7', roughness: 0.96 });
  const rugMatB = new THREE.MeshStandardMaterial({ color: '#c4bcb0', roughness: 0.96 });

  // Woven area rugs grounding outdoor & indoor seating zones
  addBox(4.3, 0.018, 3.2, -6.0, 0.212, 1.55, rugMatA, false, true);  // Left loggia lounge rug
  addBox(3.8, 0.018, 2.8, 6.1, 0.272, 1.65, rugMatB, false, true);   // Right living pavilion rug
  addBox(3.2, 0.018, 2.9, -5.9, 4.062, -1.10, rugMatA, false, true); // Upper left suite rug
  addBox(3.2, 0.018, 2.9, 5.9, 4.062, -1.10, rugMatA, false, true);  // Upper right suite rug

  // Minimalist framed abstract gallery wall art visible through the glass
  const addWallArt = (x, y, z, ry, w, h, c1, c2) => {
    const artGroup = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.045), darkMetalMat);
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: createArtTexture(c1, c2), roughness: 0.78 })
    );
    canvas.position.z = 0.025;
    artGroup.add(frame, canvas);
    artGroup.position.set(x, y, z);
    artGroup.rotation.y = ry;
    group.add(artGroup);
  };
  addWallArt(6.1, 1.85, -3.92, 0, 1.75, 1.15, '#b67d52', '#d2c8b8');
  addWallArt(-5.9, 5.55, -3.98, 0, 1.65, 1.05, '#7a8a78', '#ded7ca');
  addWallArt(5.9, 5.55, -3.98, 0, 1.65, 1.05, '#4b5b6b', '#d8d0c4');
  addWallArt(0.0, 5.55, -3.98, 0, 2.05, 1.15, '#b58d5c', '#cfc6b8');

  // 3 Sculptural Dining Pendant Lights suspended over the 12-seat teak dining table
  for (const pz of [0.55, 1.55, 2.55]) {
    addBox(0.016, 1.18, 0.016, -10.85, 2.56, pz, darkMetalMat);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.24, 0.19, 18, 1, false),
      darkMetalMat
    );
    shade.position.set(-10.85, 1.94, pz);
    shade.castShadow = true;
    group.add(shade);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 18), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-10.85, 1.842, pz);
    group.add(rim);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), pendantBulbMat);
    bulb.position.set(-10.85, 1.86, pz);
    group.add(bulb);
  }

  // Soft warm glowing interior ceiling panels (visible brightly at Golden Hour & Twilight)
  for (const [cx, cy, cz, cw, cd] of [
    [-1.4, 3.08, 2.2, 2.2, 2.8],
    [6.1, 3.08, 1.2, 4.0, 3.6],
    [-5.9, 6.50, -0.6, 3.6, 3.2],
    [5.9, 6.50, -0.6, 3.6, 3.2],
    [0.0, 6.50, -1.8, 3.2, 2.4],
  ]) {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), interiorCeilMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(cx, cy, cz);
    group.add(glow);
  }

  // === 15. MINIMALIST STONE PATHWAY BOLLARDS ===
  for (const [bx, bz] of [
    [-3.65, 6.05], [-3.65, 8.55],
    [3.25, 6.05], [3.25, 8.55],
    [12.3, 12.1], [12.3, 18.2],
  ]) {
    addBox(0.14, 0.42, 0.14, bx, 0.21, bz, darkMetalMat, true, true);
    addBox(0.146, 0.07, 0.146, bx, 0.34, bz, bollardGlowMat);
  }

  function setMood(moodKey) {
    if (moodKey === 'midday') {
      soffitLightMat.color.set('#e8e4dc');
      coveGlowMat.color.set('#d8cfc0');
      bollardGlowMat.color.set('#b8b2a8');
      pendantBulbMat.color.set('#e8e2d8');
      interiorCeilMat.opacity = 0.0;
      washMat.opacity = 0.0;
    } else if (moodKey === 'sunset') {
      soffitLightMat.color.set('#ffdfaa');
      coveGlowMat.color.set('#ffd594');
      bollardGlowMat.color.set('#ffd08a');
      pendantBulbMat.color.set('#ffe2a8');
      interiorCeilMat.opacity = 0.14;
      washMat.opacity = 0.28;
    } else {
      soffitLightMat.color.set('#ffe5b8');
      coveGlowMat.color.set('#ffda96');
      bollardGlowMat.color.set('#ffcf7a');
      pendantBulbMat.color.set('#ffe9b8');
      interiorCeilMat.opacity = 0.28;
      washMat.opacity = 0.62;
    }
  }

  return { group, setMood };
}
