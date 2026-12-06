import * as THREE from 'three';

function mulberry32(seed) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nebulaTextureCache = new Map();

/** Soft radial glow, used by the galactic core and distant galaxies. */
let glowTextureCache = null;

export function makeGlowTexture() {
  if (glowTextureCache) return glowTextureCache;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.14, 'rgba(255, 255, 255, 0.82)');
  gradient.addColorStop(0.38, 'rgba(255, 255, 255, 0.28)');
  gradient.addColorStop(0.68, 'rgba(255, 255, 255, 0.07)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  glowTextureCache = texture;
  return texture;
}

/** A tiny round dot for particle sprites. */
let dotTextureCache = null;

export function makeDotTexture() {
  if (dotTextureCache) return dotTextureCache;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.72, 'rgba(255, 255, 255, 0.16)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  dotTextureCache = texture;
  return texture;
}

/**
 * A procedural wispy nebula cloud. Several seeded variants are made at
 * startup, so the scene has layered, irregular clouds instead of
 * perfect radial-gradient circles.
 */
export function makeNebulaTexture(seed = 1) {
  if (nebulaTextureCache.has(seed)) return nebulaTextureCache.get(seed);

  const size = 512;
  const center = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(seed);

  ctx.save();
  ctx.filter = 'blur(16px)';
  ctx.globalCompositeOperation = 'lighter';

  // Soft body made of overlapping puffs.
  for (let i = 0; i < 30; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.pow(random(), 0.72) * size * 0.29;
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    const radius = size * (0.05 + random() * 0.18);
    const alpha = 0.06 + random() * 0.14;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.55, `rgba(255, 255, 255, ${alpha * 0.42})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Long, thin filaments.
  for (let i = 0; i < 18; i++) {
    ctx.save();
    ctx.translate(
      center + (random() - 0.5) * size * 0.4,
      center + (random() - 0.5) * size * 0.4,
    );
    ctx.rotate(random() * Math.PI * 2);
    ctx.scale(1, 0.12 + random() * 0.25);
    const radius = size * (0.06 + random() * 0.15);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${0.08 + random() * 0.09})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A few brighter knots, like newborn stars inside the cloud.
  for (let i = 0; i < 7; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.pow(random(), 0.6) * size * 0.24;
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    const radius = size * (0.012 + random() * 0.03);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${0.18 + random() * 0.2})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  nebulaTextureCache.set(seed, texture);
  return texture;
}

const ringTextureCache = new Map();

/**
 * A planetary-nebula style ring: a wobbly, puffy shell of gas around a
 * tiny central star, with a hollow middle so it reads as a ring rather
 * than another blob.
 */
export function makeRingNebulaTexture(seed = 1) {
  if (ringTextureCache.has(seed)) return ringTextureCache.get(seed);

  const size = 512;
  const center = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(seed);

  ctx.save();
  ctx.filter = 'blur(12px)';
  ctx.globalCompositeOperation = 'lighter';

  // A continuous base shell keeps the ring smooth; the puffs add structure.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = size * 0.06;
  ctx.beginPath();
  ctx.ellipse(center, center, size * 0.3, size * 0.285, 0, 0, Math.PI * 2);
  ctx.stroke();

  const puffs = 240;
  for (let i = 0; i < puffs; i++) {
    const angle = (i / puffs) * Math.PI * 2 + random() * 0.05;
    const wobble = 1 + Math.sin(angle * 3 + seed) * 0.06 + (random() - 0.5) * 0.08;
    const radius = size * 0.3 * wobble;
    const x = center + Math.cos(angle) * radius;
    const y = center + Math.sin(angle) * radius * 0.94;
    const puffRadius = size * (0.008 + random() * 0.022);
    const alpha = 0.05 + random() * 0.12;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, puffRadius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, ${alpha * 0.45})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, puffRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // A hotter inner rim.
  for (let i = 0; i < 110; i++) {
    const angle = random() * Math.PI * 2;
    const radius = size * (0.245 + random() * 0.035);
    const x = center + Math.cos(angle) * radius;
    const y = center + Math.sin(angle) * radius * 0.94;
    const puffRadius = size * (0.008 + random() * 0.018);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, puffRadius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${0.14 + random() * 0.14})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, puffRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint gas trapped inside the shell.
  const inner = ctx.createRadialGradient(center, center, 0, center, center, size * 0.26);
  inner.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  inner.addColorStop(0.6, 'rgba(255, 255, 255, 0.035)');
  inner.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = inner;
  ctx.fillRect(0, 0, size, size);

  // The leftover white-dwarf star at the middle.
  const core = ctx.createRadialGradient(center, center, 0, center, center, size * 0.022);
  core.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  core.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  core.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(center, center, size * 0.022, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  ringTextureCache.set(seed, texture);
  return texture;
}
