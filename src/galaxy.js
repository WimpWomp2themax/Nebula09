import * as THREE from 'three';
import { makeGlowTexture, makeNebulaTexture, makeRingNebulaTexture } from './textures.js';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uExplode;
  uniform float uShockAge;
  uniform float uPulse;
  uniform vec3 uShockPos;

  attribute float aScale;
  attribute float aRandom;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float d = length(p);

    // The whole disc breathes very slightly.
    p.y += sin(d * 0.5 - uTime * 0.8 + aRandom * 6.2831) * 0.14;
    p += normalize(p + 0.0001) * uPulse * (0.35 + aRandom * 0.65);

    // A gravity wave: an expanding ring that shoves stars outwards,
    // then lets them drift back into place.
    float age = uShockAge;
    if (age < 2.6) {
      vec3 toP = p - uShockPos;
      float sd = length(toP) + 0.0001;
      float ring = exp(-pow((sd - age * 17.0) * 0.42, 2.0));
      float fade = exp(-age * 1.25) * smoothstep(0.0, 0.07, age);
      float push = ring * fade * 7.5;
      p += (toP / sd) * push;
      p.y += push * 0.45 * sin(aRandom * 6.2831 + uTime * 0.7);
    }

    // Supernova: every star gets thrown outwards with a little chaos.
    vec3 outward = normalize(p + 0.0001);
    p += outward * uExplode * (7.0 + aRandom * 20.0);
    p.y += uExplode * (aRandom - 0.5) * 8.0;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.72 + 0.28 * sin(uTime * 2.1 + aRandom * 43.0);
    gl_PointSize = uSize * aScale * uPixelRatio * (34.0 / max(0.001, -mvPosition.z));
    gl_PointSize *= 1.0 + uPulse * 0.35;
    gl_PointSize = max(gl_PointSize, 1.0);

    vColor = aColor * (0.9 + 0.25 * sin(aRandom * 20.0));
    vAlpha = twinkle * (0.42 + min(aScale, 2.0) * 0.3);
    vAlpha *= 1.0 - uExplode * 0.3;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float edge = 1.0 - d * 2.0;
    float falloff = pow(edge, 2.2);
    float core = pow(edge, 8.0);

    gl_FragColor = vec4(vColor * (0.65 + core * 2.1), falloff * vAlpha);
  }
`;

/**
 * Builds the particle galaxy, its glowing core, accretion rings and
 * nebula haze. Everything is procedural — no image assets.
 */
export function createGalaxy({ count = 95000, radius = 26, branches = 5, theme }) {
  const group = new THREE.Group();
  group.rotation.z = 0.13;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const targetColors = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const randoms = new Float32Array(count);
  const radiusT = new Float32Array(count);

  const coreCount = Math.floor(count * 0.17);

  for (let i = 0; i < count; i++) {
    let x;
    let y;
    let z;
    let r;

    if (i < coreCount) {
      // Dense, slightly flattened galactic bulge.
      r = Math.pow(Math.random(), 1.65) * 8.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      x = Math.sin(phi) * Math.cos(theta) * r;
      z = Math.sin(phi) * Math.sin(theta) * r;
      y = Math.cos(phi) * r * 0.42;
      r = Math.sqrt(x * x + y * y + z * z);
    } else {
      // Spiral arms with soft scatter.
      const t = Math.sqrt(Math.random());
      r = t * radius;
      const arm = ((i % branches) / branches) * Math.PI * 2;
      const angle = arm + r * 0.235 + (Math.random() - 0.5) * 0.42;
      const spread = (0.35 + t * 1.5) * (0.35 + Math.random() * 1.3);
      x = Math.cos(angle) * r + (Math.random() - 0.5) * spread;
      z = Math.sin(angle) * r + (Math.random() - 0.5) * spread;
      y = (Math.random() - 0.5) * (1.4 + (1 - t) * 2.2);
    }

    // A handful of outlying halo stars.
    if (i > coreCount && Math.random() < 0.045) {
      const haloR = radius * (0.55 + Math.random() * 0.85);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      x = Math.sin(phi) * Math.cos(theta) * haloR;
      z = Math.sin(phi) * Math.sin(theta) * haloR;
      y = Math.cos(phi) * haloR * 0.5;
      r = haloR;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const t = Math.min(1, Math.max(0, r / (radius * 1.02)));
    radiusT[i] = Math.pow(t, 0.82);

    let scale = i < coreCount ? 0.55 + Math.random() * 0.95 : 0.4 + Math.random() * 0.9;
    if (Math.random() < 0.009) scale *= 2.4 + Math.random() * 1.6;
    scales[i] = scale;
    randoms[i] = Math.random();
  }

  function applyPalette(stopHexes, immediate) {
    const stops = stopHexes.map((hex) => new THREE.Color(hex));
    const stopCount = stops.length;
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const s = radiusT[i] * (stopCount - 1);
      const i0 = Math.min(Math.floor(s), stopCount - 2);
      const f = s - i0;
      tmp.copy(stops[i0]).lerp(stops[i0 + 1], f);
      // Add a touch of brightness variance.
      const v = 0.82 + randoms[i] * 0.36;
      const r = tmp.r * v;
      const g = tmp.g * v;
      const b = tmp.b * v;
      targetColors[i * 3] = r;
      targetColors[i * 3 + 1] = g;
      targetColors[i * 3 + 2] = b;
      if (immediate) {
        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;
      }
    }
    if (immediate) colorsAttribute.needsUpdate = true;
  }

  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  const colorsAttribute = new THREE.BufferAttribute(colors, 3);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('aColor', colorsAttribute);
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 4);

  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: 2.15 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uExplode: { value: 0 },
    uShockAge: { value: 999 },
    uShockPos: { value: new THREE.Vector3() },
    uPulse: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.renderOrder = 2;
  group.add(points);

  // --- Glowing core -------------------------------------------------------
  const glowTexture = makeGlowTexture();
  const coreGroup = new THREE.Group();

  const haloMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: new THREE.Color(theme.halo),
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMaterial);
  halo.scale.set(22, 22, 1);
  coreGroup.add(halo);

  const innerMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: new THREE.Color(theme.core),
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const inner = new THREE.Sprite(innerMaterial);
  inner.scale.set(7.5, 7.5, 1);
  coreGroup.add(inner);

  const pinpointMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const pinpoint = new THREE.Sprite(pinpointMaterial);
  pinpoint.scale.set(2.6, 2.6, 1);
  coreGroup.add(pinpoint);

  coreGroup.position.y = 0.35;
  coreGroup.renderOrder = 3;
  group.add(coreGroup);

  // --- Accretion rings ----------------------------------------------------
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(theme.ring),
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const ringMaterial2 = ringMaterial.clone();
  ringMaterial2.opacity = 0.1;

  const ring1 = new THREE.Mesh(new THREE.RingGeometry(10.4, 10.47, 256), ringMaterial);
  ring1.rotation.x = -Math.PI / 2;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.RingGeometry(7.3, 7.36, 256), ringMaterial2);
  ring2.rotation.x = -Math.PI / 2;
  ring2.rotation.z = 0.22;
  ring2.position.y = 0.15;
  group.add(ring2);

  // --- Nebula haze --------------------------------------------------------
  // Three seeded cloud textures + three depth layers create a much richer
  // sky: clouds inside the disc, a halo around it, and far-off nebula banks.
  const nebulaTextures = [
    makeNebulaTexture(11),
    makeNebulaTexture(29),
    makeNebulaTexture(73),
  ];

  const clouds = [];
  const cloudZones = [
    { count: 14, rMin: 5, rMax: 24, ySpread: 3, sMin: 12, sMax: 30, oMin: 0.08, oMax: 0.16 },
    { count: 12, rMin: 27, rMax: 46, ySpread: 7, sMin: 20, sMax: 40, oMin: 0.06, oMax: 0.12 },
    { count: 6, rMin: 60, rMax: 100, ySpread: 16, sMin: 34, sMax: 64, oMin: 0.025, oMax: 0.055 },
  ];

  let cloudIndex = 0;

  for (const zone of cloudZones) {
    for (let i = 0; i < zone.count; i++) {
      const color = new THREE.Color(theme.nebula[cloudIndex % theme.nebula.length]);
      const cloudMaterial = new THREE.SpriteMaterial({
        map: nebulaTextures[cloudIndex % nebulaTextures.length],
        color,
        transparent: true,
        opacity: zone.oMin + Math.random() * (zone.oMax - zone.oMin),
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        rotation: Math.random() * Math.PI * 2,
      });
      const cloud = new THREE.Sprite(cloudMaterial);
      const angle = Math.random() * Math.PI * 2;
      const dist = zone.rMin + Math.random() * (zone.rMax - zone.rMin);
      const baseY = (Math.random() - 0.5) * 2 * zone.ySpread;
      cloud.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);

      const sx = zone.sMin + Math.random() * (zone.sMax - zone.sMin);
      const sy = sx * (0.7 + Math.random() * 0.65);
      cloud.scale.set(sx, sy, 1);
      cloud.renderOrder = 0;
      group.add(cloud);

      clouds.push({
        sprite: cloud,
        material: cloudMaterial,
        baseY,
        sx,
        sy,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
      });

      cloudIndex++;
    }
  }

  // --- Ring nebulae -------------------------------------------------------
  // Planetary-nebula style shells: hollow rings with a tiny white-dwarf star.
  const ringTextures = [makeRingNebulaTexture(101), makeRingNebulaTexture(137)];
  const ringNebulae = [];
  const ringSpots = [
    { angle: 0.7, dist: 47, y: 9, scale: 34 },
    { angle: 2.6, dist: 58, y: -8, scale: 42 },
    { angle: 4.4, dist: 39, y: 14, scale: 26 },
  ];

  ringSpots.forEach((spot, index) => {
    const ringNebulaMaterial = new THREE.SpriteMaterial({
      map: ringTextures[index % ringTextures.length],
      color: new THREE.Color(theme.nebula[(index + 1) % theme.nebula.length]),
      transparent: true,
      opacity: 0.5 + Math.random() * 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(ringNebulaMaterial);
    sprite.position.set(
      Math.cos(spot.angle) * spot.dist,
      spot.y,
      Math.sin(spot.angle) * spot.dist,
    );
    sprite.scale.setScalar(spot.scale);
    sprite.renderOrder = 0;
    group.add(sprite);

    ringNebulae.push({
      sprite,
      material: ringNebulaMaterial,
      scale: spot.scale,
      baseY: spot.y,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.05,
      paletteIndex: (index + 1) % theme.nebula.length,
    });
  });

  // --- Dark dust lanes ----------------------------------------------------
  // Near-black, normal-blended clouds that dim whatever sits behind them,
  // giving the disc a mottled, real-galaxy texture.
  const dustLanes = [];

  for (let i = 0; i < 8; i++) {
    const dustMaterial = new THREE.SpriteMaterial({
      map: nebulaTextures[(i + 1) % nebulaTextures.length],
      color: 0x07050d,
      transparent: true,
      opacity: 0.24 + Math.random() * 0.26,
      depthWrite: false,
      blending: THREE.NormalBlending,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(dustMaterial);
    const angle = Math.random() * Math.PI * 2;
    const dist = 9 + Math.random() * 16;
    const baseY = (Math.random() - 0.5) * 3;
    sprite.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);

    const sx = 12 + Math.random() * 16;
    const sy = sx * (0.28 + Math.random() * 0.22);
    sprite.scale.set(sx, sy, 1);
    sprite.renderOrder = 1;
    group.add(sprite);

    dustLanes.push({
      sprite,
      material: dustMaterial,
      baseY,
      sx,
      sy,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
    });
  }

  // --- Star-forming knots -------------------------------------------------
  // Small, hot pockets of gas where new stars are being born.
  const knots = [];

  for (let i = 0; i < 11; i++) {
    const knotMaterial = new THREE.SpriteMaterial({
      map: nebulaTextures[i % nebulaTextures.length],
      color: new THREE.Color(theme.nebula[i % theme.nebula.length]),
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(knotMaterial);
    const angle = Math.random() * Math.PI * 2;
    const dist = 8 + Math.random() * 17;
    sprite.position.set(
      Math.cos(angle) * dist,
      (Math.random() - 0.5) * 2,
      Math.sin(angle) * dist,
    );

    const base = 1.8 + Math.random() * 2.4;
    const aspect = 0.7 + Math.random() * 0.5;
    sprite.scale.set(base, base * aspect, 1);
    sprite.renderOrder = 2;
    group.add(sprite);

    knots.push({
      sprite,
      material: knotMaterial,
      base,
      aspect,
      baseOpacity: 0.38 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.12,
      paletteIndex: i % theme.nebula.length,
    });
  }

  // --- Gas pillars --------------------------------------------------------
  // Tall, thin columns of gas standing out of the disc plane.
  const pillars = [];

  for (let i = 0; i < 4; i++) {
    const rotation = (Math.random() - 0.5) * 0.6;
    const pillarMaterial = new THREE.SpriteMaterial({
      map: nebulaTextures[(i * 2 + 1) % nebulaTextures.length],
      color: new THREE.Color(theme.nebula[(i + 2) % theme.nebula.length]),
      transparent: true,
      opacity: 0.09 + Math.random() * 0.05,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      rotation,
    });
    const sprite = new THREE.Sprite(pillarMaterial);
    const angle = (i / 4) * Math.PI * 2 + 0.5 + Math.random() * 0.4;
    const dist = 22 + Math.random() * 14;
    const baseY = (Math.random() - 0.5) * 6;
    sprite.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);

    const sx = 5 + Math.random() * 4;
    const sy = 20 + Math.random() * 14;
    sprite.scale.set(sx, sy, 1);
    sprite.renderOrder = 0;
    group.add(sprite);

    pillars.push({
      sprite,
      material: pillarMaterial,
      baseY,
      baseRotation: rotation,
      sx,
      sy,
      phase: Math.random() * Math.PI * 2,
      paletteIndex: (i + 2) % theme.nebula.length,
    });
  }

  // Every sprite whose color should follow the active theme.
  const tintedSprites = [
    ...clouds.map((cloud, index) => ({ material: cloud.material, paletteIndex: index })),
    ...ringNebulae.map((ring) => ({ material: ring.material, paletteIndex: ring.paletteIndex })),
    ...knots.map((knot) => ({ material: knot.material, paletteIndex: knot.paletteIndex })),
    ...pillars.map((pillar) => ({ material: pillar.material, paletteIndex: pillar.paletteIndex })),
  ];

  // --- Interactive nebulae ------------------------------------------------
  // Every cloud keeps a home position plus a little energy value. Poking the
  // galaxy (or a supernova) pushes nearby gas out, brightens it, and sets it
  // spinning before it settles back.
  const nebulaItems = [
    ...clouds,
    ...ringNebulae,
    ...dustLanes,
    ...knots,
    ...pillars,
  ];

  for (const item of nebulaItems) {
    item.baseX = item.sprite.position.x;
    item.baseZ = item.sprite.position.z;
    item.baseY ??= item.sprite.position.y;
    item.baseOpacity ??= item.material.opacity;

    const homeLength = Math.hypot(item.baseX, item.baseZ) || 1;
    item.homeX = item.baseX / homeLength;
    item.homeZ = item.baseZ / homeLength;
    item.energy = 0;
    item.dirX = 0;
    item.dirZ = 0;
    item.swirl = 0;
  }

  function stirNebulae(point, radius = 24, strength = 1) {
    for (const item of nebulaItems) {
      const dx = item.baseX - point.x;
      const dz = item.baseZ - point.z;
      const distance = Math.hypot(dx, dz);
      const falloff = radius === Infinity
        ? 1
        : Math.max(0, 1 - distance / radius);

      if (falloff <= 0) continue;

      const inverse = 1 / Math.max(distance, 0.001);
      item.energy = Math.min(1.8, item.energy + strength * falloff);
      item.dirX = dx * inverse;
      item.dirZ = dz * inverse;
      item.swirl = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.9);
    }
  }

  function decayKick(item, dt) {
    if (item.energy > 0.001) {
      item.energy *= Math.exp(-dt * 1.35);
    } else {
      item.energy = 0;
    }
    return item.energy;
  }

  // --- Theme transitions --------------------------------------------------
  const colorTargets = {
    halo: new THREE.Color(theme.halo),
    core: new THREE.Color(theme.core),
    ring: new THREE.Color(theme.ring),
    nebula: theme.nebula.map((hex) => new THREE.Color(hex)),
  };
  let paletteTransition = 1;

  function setTheme(nextTheme, immediate = false) {
    applyPalette(nextTheme.stops, immediate);
    colorTargets.halo.set(nextTheme.halo);
    colorTargets.core.set(nextTheme.core);
    colorTargets.ring.set(nextTheme.ring);
    colorTargets.nebula = nextTheme.nebula.map((hex) => new THREE.Color(hex));
    paletteTransition = immediate ? 1 : 0;
    if (immediate) {
      haloMaterial.color.copy(colorTargets.halo);
      innerMaterial.color.copy(colorTargets.core);
      ringMaterial.color.copy(colorTargets.ring);
      ringMaterial2.color.copy(colorTargets.ring);
      tintedSprites.forEach((item) => {
        item.material.color.copy(
          colorTargets.nebula[item.paletteIndex % colorTargets.nebula.length],
        );
      });
    }
  }

  // Start with the supplied theme, fully applied.
  applyPalette(theme.stops, true);

  let shockAge = 999;

  function update(dt, time, pulse, explode) {
    uniforms.uTime.value = time;
    uniforms.uPulse.value = pulse;
    uniforms.uExplode.value = explode;

    if (shockAge < 3) {
      shockAge += dt;
    }
    uniforms.uShockAge.value = shockAge;

    // Ease the palette toward the active theme.
    if (paletteTransition < 1) {
      paletteTransition = Math.min(1, paletteTransition + dt / 0.9);
      const blend = 1 - Math.exp(-dt * 6);
      for (let i = 0; i < count * 3; i++) {
        colors[i] += (targetColors[i] - colors[i]) * blend;
      }
      colorsAttribute.needsUpdate = true;
    }

    const colorEase = 1 - Math.exp(-dt * 3.5);
    haloMaterial.color.lerp(colorTargets.halo, colorEase);
    innerMaterial.color.lerp(colorTargets.core, colorEase);
    ringMaterial.color.lerp(colorTargets.ring, colorEase);
    ringMaterial2.color.lerp(colorTargets.ring, colorEase);

    tintedSprites.forEach((item) => {
      item.material.color.lerp(
        colorTargets.nebula[item.paletteIndex % colorTargets.nebula.length],
        colorEase,
      );
    });

    clouds.forEach((cloud) => {
      const kick = decayKick(cloud, dt);

      // Let each cloud drift and slowly turn like real gas, with a push
      // away from the last poke and a bigger shove during a supernova.
      cloud.sprite.position.x =
        cloud.baseX + cloud.dirX * kick * 5 + cloud.homeX * explode * 4;
      cloud.sprite.position.z =
        cloud.baseZ + cloud.dirZ * kick * 5 + cloud.homeZ * explode * 4;
      cloud.sprite.position.y =
        cloud.baseY + Math.sin(time * 0.1 + cloud.phase) * 0.9 + kick * 1.6 + explode * 1;

      cloud.material.rotation += cloud.spin * dt + cloud.swirl * kick * dt * 1.8;
      cloud.material.opacity = Math.min(
        1,
        cloud.baseOpacity * (1 + kick * 1.0 + explode * 0.25),
      );

      const breathe = 1 + Math.sin(time * 0.16 + cloud.phase) * 0.035;
      const kickScale = 1 + kick * 0.28 + explode * 0.18 + pulse * 0.04;
      cloud.sprite.scale.set(
        cloud.sx * breathe * kickScale,
        cloud.sy * breathe * kickScale,
        1,
      );
    });

    ringNebulae.forEach((ring) => {
      const kick = decayKick(ring, dt);

      ring.sprite.position.x =
        ring.baseX + ring.dirX * kick * 6 + ring.homeX * explode * 5;
      ring.sprite.position.z =
        ring.baseZ + ring.dirZ * kick * 6 + ring.homeZ * explode * 5;
      ring.sprite.position.y =
        ring.baseY + Math.sin(time * 0.07 + ring.phase) * 1.4 + kick * 2.2;

      ring.material.rotation += ring.spin * dt + ring.swirl * kick * dt * 1.4;
      ring.material.opacity = Math.min(
        1,
        ring.baseOpacity * (1 + kick * 0.9 + explode * 0.3),
      );

      const breathe = 1 + Math.sin(time * 0.11 + ring.phase) * 0.04;
      const kickScale = 1 + kick * 0.3 + explode * 0.2;
      ring.sprite.scale.setScalar(ring.scale * breathe * kickScale);
    });

    dustLanes.forEach((dust) => {
      const kick = decayKick(dust, dt);

      dust.sprite.position.x =
        dust.baseX + dust.dirX * kick * 4 + dust.homeX * explode * 3;
      dust.sprite.position.z =
        dust.baseZ + dust.dirZ * kick * 4 + dust.homeZ * explode * 3;
      dust.sprite.position.y =
        dust.baseY + Math.sin(time * 0.09 + dust.phase) * 0.5 + kick * 1.2;

      dust.material.rotation += dust.spin * dt + dust.swirl * kick * dt * 2;
      dust.material.opacity = Math.min(
        0.85,
        dust.baseOpacity * (1 + kick * 0.7 + explode * 0.2),
      );

      const kickScale = 1 + kick * 0.2 + explode * 0.15;
      dust.sprite.scale.set(dust.sx * kickScale, dust.sy * kickScale, 1);
    });

    knots.forEach((knot) => {
      const kick = decayKick(knot, dt);

      knot.sprite.position.x =
        knot.baseX + knot.dirX * kick * 5 + knot.homeX * explode * 4;
      knot.sprite.position.z =
        knot.baseZ + knot.dirZ * kick * 5 + knot.homeZ * explode * 4;
      knot.sprite.position.y = knot.baseY + kick * 2 + explode * 1.5;

      knot.material.opacity = Math.min(
        1,
        knot.baseOpacity *
          (0.72 + Math.sin(time * 1.4 + knot.phase) * 0.28) *
          (1 + kick * 1.8 + explode * 0.4),
      );
      knot.material.rotation += knot.spin * dt + knot.swirl * kick * dt * 3;

      const breathe = 1 + Math.sin(time * 0.8 + knot.phase) * 0.08;
      const kickScale = 1 + kick * 0.5 + explode * 0.25 + pulse * 0.08;
      knot.sprite.scale.set(
        knot.base * breathe * kickScale,
        knot.base * knot.aspect * breathe * kickScale,
        1,
      );
    });

    pillars.forEach((pillar) => {
      const kick = decayKick(pillar, dt);

      pillar.sprite.position.x =
        pillar.baseX + pillar.dirX * kick * 4 + pillar.homeX * explode * 4;
      pillar.sprite.position.z =
        pillar.baseZ + pillar.dirZ * kick * 4 + pillar.homeZ * explode * 4;
      pillar.sprite.position.y =
        pillar.baseY + Math.sin(time * 0.12 + pillar.phase) * 1.2 + kick * 1.6;

      pillar.material.rotation =
        pillar.baseRotation +
        Math.sin(time * 0.08 + pillar.phase) * 0.08 +
        pillar.swirl * kick * 0.25;
      pillar.material.opacity = Math.min(
        1,
        pillar.baseOpacity * (1 + kick * 1.1 + explode * 0.3),
      );

      const breathe = 1 + Math.sin(time * 0.14 + pillar.phase) * 0.05;
      const kickScale = 1 + kick * 0.22 + explode * 0.18;
      pillar.sprite.scale.set(
        pillar.sx * breathe * kickScale,
        pillar.sy * breathe * kickScale,
        1,
      );
    });

    const beat = 1 + pulse * 0.07 + explode * 1.3;
    coreGroup.scale.setScalar(beat);
    halo.scale.set(22 * (1 + pulse * 0.03), 22 * (1 + pulse * 0.03), 1);
    ringMaterial.opacity = 0.16 + pulse * 0.16;
    ringMaterial2.opacity = 0.1 + pulse * 0.1;
  }

  function shock(worldPoint) {
    group.updateMatrixWorld(true);
    const local = worldPoint.clone();
    group.worldToLocal(local);
    uniforms.uShockPos.value.copy(local);
    shockAge = 0.0001;
    return local;
  }

  function lookAtTime(time) {
    group.rotation.y = time * 0.022;
  }

  return {
    group,
    points,
    uniforms,
    setTheme,
    update,
    shock,
    stirNebulae,
    lookAtTime,
  };
}
