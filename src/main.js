import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import '@fontsource/orbitron/500.css';
import '@fontsource/orbitron/700.css';
import '@fontsource/space-grotesk/300.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import './style.css';

import { THEMES, getGalaxyThemes, resolveTheme } from './themes.js';
import { NEBULA_PRESETS } from './nebulaPresets.js';
import { createGalaxy } from './galaxy.js';
import { createShipFleet } from './ships.js';
import { SpaceAudio } from './audio.js';
import { appVersion, checkForUpdates } from './updateCheck.js';

const canvas = document.querySelector('#scene');
const starCountEl = document.querySelector('#star-count');
const toastEl = document.querySelector('#toast');
const soundButton = document.querySelector('#sound');
const soundLabel = document.querySelector('#sound-label');
const supernovaButton = document.querySelector('#supernova');
const tourButton = document.querySelector('#tour');
const themeButtons = [...document.querySelectorAll('.theme')];
const brandStar = document.querySelector('#brand-star');
const brandNumber = document.querySelector('#brand-number');
const vault = document.querySelector('#nebula-vault');
const vaultGrid = document.querySelector('#vault-grid');
const vaultClose = document.querySelector('.vault-close');
const vaultCountEl = document.querySelector('#vault-count');
const updateChip = document.querySelector('#update-chip');
const updateLabel = document.querySelector('#update-label');
const homeButton = document.querySelector('#home-button');
const vaultButton = document.querySelector('#vault-button');

const isSmallScreen = window.matchMedia('(max-width: 720px)').matches;
// iPads (and other tablets) report a desktop-sized viewport and, on iPadOS,
// a desktop user agent, but only have a phone-class GPU. Touch + coarse
// pointer identifies them; desktop touchscreens keep a fine mouse pointer.
const isTablet = !isSmallScreen &&
  navigator.maxTouchPoints > 1 &&
  window.matchMedia('(pointer: coarse)').matches;
const isLite = isSmallScreen || isTablet;
const STAR_COUNT_KEY = 'nebula09-stars';
const defaultStarCount = isLite ? 42000 : 95000;
// Stored values are untrusted — clamp into the slider's range.
let starCount = Math.min(
  Math.max(Math.round(Number(localStorage.getItem(STAR_COUNT_KEY)) || defaultStarCount), 10000),
  160000,
);
starCountEl.textContent = starCount.toLocaleString('en-US');

// --- Renderer -------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(THEMES.nebula.bg);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, isLite ? 20 : 17, isLite ? 47 : 39);

// --- Background stars -----------------------------------------------------
function makeStarTexture() {
  const size = 64;
  const starCanvas = document.createElement('canvas');
  starCanvas.width = size;
  starCanvas.height = size;
  const ctx = starCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.32, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.15)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(starCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarfield() {
  const group = new THREE.Group();
  const texture = makeStarTexture();
  const palette = ['#ffffff', '#cfe3ff', '#ffd8ef', '#fff0c2', '#a9c3ff'];
  const layers = [
    { count: isLite ? 1400 : 2600, size: 1.2, opacity: 0.7 },
    { count: isLite ? 260 : 520, size: 2.2, opacity: 0.75 },
    { count: isLite ? 40 : 80, size: 4.6, opacity: 0.65 },
  ];

  for (const layer of layers) {
    const positions = new Float32Array(layer.count * 3);
    const colors = new Float32Array(layer.count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < layer.count; i++) {
      const radius = 95 + Math.random() * 165;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      color.set(palette[Math.floor(Math.random() * palette.length)]);
      color.multiplyScalar(0.35 + Math.random() * 0.65);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: layer.size,
      map: texture,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: layer.opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(geometry, material);
    group.add(stars);
  }

  return group;
}

const starfield = createStarfield();
scene.add(starfield);

// --- Galaxy ---------------------------------------------------------------
let galaxy = createGalaxy({
  count: starCount,
  radius: 26,
  branches: 5,
  theme: THEMES.nebula,
});
scene.add(galaxy.group);

// Changing the star count swaps the whole galaxy out for a fresh one.
function disposeGalaxy(old) {
  old.group.traverse((obj) => {
    obj.geometry?.dispose();
    (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => {
      m?.map?.dispose();
      m?.dispose();
    });
  });
}

function buildGalaxy(count) {
  starCount = count;
  starCountEl.textContent = count.toLocaleString('en-US');
  scene.remove(galaxy.group);
  disposeGalaxy(galaxy);
  galaxy = createGalaxy({ count, radius: 26, branches: 5, theme: currentTheme });
  scene.add(galaxy.group);
}

// --- Visitor ships --------------------------------------------------------
// Hail Mary-style ships cruise past every so often. Click one and it
// delivers a brand-new nebula to the vault.
let shipHintShown = false;
const shipFleet = createShipFleet(scene, {
  maxShips: isLite ? 1 : 2,
  onSpawn: () => {
    if (shipHintShown || vaultOpen) return;
    shipHintShown = true;
    toast('🛸 a ship is flying by — click it for a new nebula!', 3400);
  },
});

// Dev-only helpers for the automated browser tests; production builds
// replace import.meta.env.DEV with false and drop this block.
if (import.meta.env.DEV) {
  window.__nebulaShips = {
    spawnNow: () => {
      shipFleet.spawn();
      return shipFleet.ships.some((ship) => ship.active);
    },
    screenPosition: () => {
      const ship = shipFleet.ships.find((item) => item.active);
      if (!ship) return null;
      const projected = ship.group.position.clone().project(camera);
      return {
        x: (projected.x * 0.5 + 0.5) * window.innerWidth,
        y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
      };
    },
  };
}

// --- Comets ---------------------------------------------------------------
function makeCometTexture() {
  const width = 256;
  const height = 32;
  const cometCanvas = document.createElement('canvas');
  cometCanvas.width = width;
  cometCanvas.height = height;
  const ctx = cometCanvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.28)');
  gradient.addColorStop(0.85, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = gradient;

  // A tapered streak, brightest at the head.
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.quadraticCurveTo(width * 0.55, height * 0.18, width, height * 0.32);
  ctx.lineTo(width, height * 0.68);
  ctx.quadraticCurveTo(width * 0.55, height * 0.82, 0, height / 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(cometCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const cometTexture = makeCometTexture();
const comets = [];

for (let i = 0; i < 7; i++) {
  const material = new THREE.SpriteMaterial({
    map: cometTexture,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  sprite.renderOrder = 2;
  scene.add(sprite);
  comets.push({
    sprite,
    material,
    active: false,
    life: 0,
    maxLife: 1,
    velocity: new THREE.Vector3(),
    length: 14,
  });
}

let nextCometAt = 0.9;
const cometRight = new THREE.Vector3();
const cometUp = new THREE.Vector3();
const cometDir = new THREE.Vector3();

function spawnComet() {
  const comet = comets.find((item) => !item.active);
  if (!comet) return;

  const angle = Math.random() * Math.PI * 2;
  const radius = 70 + Math.random() * 60;

  comet.active = true;
  comet.life = 0;
  comet.maxLife = 1.4 + Math.random() * 1.3;
  comet.length = 12 + Math.random() * 17;
  comet.sprite.position.set(
    Math.cos(angle) * radius,
    -30 + Math.random() * 70,
    Math.sin(angle) * radius,
  );

  // Fly roughly tangent to the galaxy, drifting slightly inward.
  comet.velocity
    .set(-Math.sin(angle), 0, Math.cos(angle))
    .multiplyScalar(Math.random() < 0.5 ? 1 : -1)
    .addScaledVector(comet.sprite.position.clone().normalize(), -(0.2 + Math.random() * 0.35))
    .normalize()
    .multiplyScalar(34 + Math.random() * 28);

  comet.sprite.scale.set(comet.length, comet.length * 0.125, 1);
  comet.material.opacity = 0;
  comet.material.color.set(
    Math.random() < 0.4 ? currentTheme.accent : '#ffffff',
  );
  comet.sprite.visible = true;
}

function updateComets(dt) {
  nextCometAt -= dt;
  if (nextCometAt <= 0) {
    spawnComet();
    if (Math.random() < 0.35) spawnComet();
    nextCometAt = 2.4 + Math.random() * 4.4;
  }

  cometRight.setFromMatrixColumn(camera.matrixWorld, 0);
  cometUp.setFromMatrixColumn(camera.matrixWorld, 1);

  for (const comet of comets) {
    if (!comet.active) continue;

    comet.life += dt;
    const progress = comet.life / comet.maxLife;
    if (progress >= 1) {
      comet.active = false;
      comet.sprite.visible = false;
      continue;
    }

    comet.sprite.position.addScaledVector(comet.velocity, dt);
    comet.material.opacity = Math.sin(Math.PI * Math.min(1, progress * 1.08)) * 0.8;

    cometDir.copy(comet.velocity).normalize();
    comet.material.rotation = Math.atan2(
      cometDir.dot(cometUp),
      cometDir.dot(cometRight),
    );
  }
}

// --- Camera controls ------------------------------------------------------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 9;
controls.maxDistance = 95;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.75;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.32;
controls.target.set(0, 0, 0);

// --- Cinematic tour -------------------------------------------------------
const TOUR_STOPS = [
  camera.position.clone(),
  new THREE.Vector3(27, 6, 21),
  new THREE.Vector3(2, 46, 6),
  new THREE.Vector3(-23, 9, -24),
  camera.position.clone(),
];
const TOUR_SEGMENT = 3.4;
let tourTime = -1;

function startTour() {
  if (tourTime >= 0) {
    tourTime = -1;
    controls.enabled = true;
    controls.autoRotate = true;
    toast('tour cancelled');
    return;
  }
  tourTime = 0;
  controls.enabled = false;
  controls.autoRotate = false;
  toast('cinematic tour ◎');
}

function updateTour(dt) {
  if (tourTime < 0) return;

  tourTime += dt;
  const total = (TOUR_STOPS.length - 1) * TOUR_SEGMENT;

  if (tourTime >= total) {
    tourTime = -1;
    controls.enabled = true;
    controls.autoRotate = true;
    camera.position.copy(TOUR_STOPS[TOUR_STOPS.length - 1]);
    controls.target.set(0, 0, 0);
    return;
  }

  const index = Math.min(TOUR_STOPS.length - 2, Math.floor(tourTime / TOUR_SEGMENT));
  const t = (tourTime - index * TOUR_SEGMENT) / TOUR_SEGMENT;
  const eased = t * t * (3 - 2 * t);

  camera.position.lerpVectors(TOUR_STOPS[index], TOUR_STOPS[index + 1], eased);
  camera.lookAt(0, 0.6, 0);
}

// --- Post-processing ------------------------------------------------------
const composer = new EffectComposer(renderer);
composer.setPixelRatio(renderer.getPixelRatio());
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.9,
  0.6,
  0.16,
);
const outputPass = new OutputPass();

composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// --- UI helpers -----------------------------------------------------------
let toastTimer = 0;

function toast(message, duration = 1700) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), duration);
}

function hexToRgba(hex, alpha) {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

let currentGalaxy = 'nebula';
let currentTheme = THEMES.nebula;
let activePresetKey = null;
let bloomBase = THEMES.nebula.bloom;

function setBrandNumber(number = 9) {
  const padded = String(number).padStart(2, '0');
  if (!brandNumber || brandNumber.textContent === padded) return;

  brandNumber.textContent = padded;
  brandStar?.setAttribute('aria-label', `NEBULA ${padded} logo`);
  document.title = `NEBULA ${padded} — a galaxy you can poke`;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute(
      'content',
      `NEBULA ${padded} — an interactive 3D galaxy made with three.js. Drag, poke, and blow it up.`,
    );

  brandNumber.classList.remove('number-pop');
  void brandNumber.offsetWidth;
  brandNumber.classList.add('number-pop');
}

function applyTheme(key, { announce = true, immediate = false } = {}) {
  const resolved = resolveTheme(key);
  if (!resolved) return;
  const { galaxyKey, theme } = resolved;
  const preset = galaxyKey === 'nebula'
    ? null
    : NEBULA_PRESETS.find((item) => item.key === galaxyKey);

  currentGalaxy = galaxyKey;
  currentTheme = theme;
  activePresetKey = preset?.key ?? null;
  audio.setTrack(key);
  soundButton.title = `${audio.trackTitle} · procedural soundtrack`;
  setBrandNumber(preset?.number ?? 9);
  vaultGrid?.querySelectorAll('.vault-card').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.preset === activePresetKey);
  });
  galaxy.setTheme(theme, immediate);
  scene.background.set(theme.bg);
  bloomBase = theme.bloom;

  const root = document.documentElement;
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--accent-soft', hexToRgba(theme.accent, 0.16));
  root.style.setProperty('--bg', theme.bg);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bg);

  // The dock always shows the four looks of the current galaxy.
  const variantLabels = ['Home', 'Lava', 'Ice', 'Acid'];
  themeButtons.forEach((button, index) => {
    const entry = getGalaxyThemes(galaxyKey)[index];
    if (!entry) return;
    button.dataset.theme = entry.key;
    button.querySelector('.swatch')?.style.setProperty('--swatch', entry.theme.accent);
    const label = button.querySelector('.theme-label');
    if (label) {
      label.textContent = index === 0
        ? (galaxyKey === 'nebula' ? 'Home' : entry.theme.label)
        : variantLabels[index];
    }
    const active = entry.key === key;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  homeButton.hidden = galaxyKey === 'nebula';

  if (preset) {
    pulse = Math.max(pulse, 0.55);
    galaxy.stirNebulae(new THREE.Vector3(0, 0, 0), Infinity, 0.5);
  }

  if (announce) {
    const prefix = preset ? `✦ ${preset.label} · Nebula ${preset.number}` : `${theme.label} mode`;
    toast(`${prefix}${audio.enabled ? ` · ♪ ${audio.trackTitle}` : ''}`);
  }
}

themeButtons.forEach((button) => {
  button.addEventListener('click', () => applyTheme(button.dataset.theme));
});

// --- Secret Nebula Vault --------------------------------------------------
// Seven taps on the logo unlock nine hidden nebulas.
const VAULT_TAPS = 7;
const VAULT_RESET_MS = 1400;
let vaultTaps = 0;
let vaultTapTimer = 0;
let vaultOpen = false;
let vaultOpenedAt = 0;

// Taps that opened the vault keep landing on the backdrop for a moment.
// Ignore those so a fast tapper doesn't close the menu they just opened.
const VAULT_CLOSE_GRACE_MS = 900;

function makeVaultCard(preset, index) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'vault-card';
  card.dataset.preset = preset.key;
  if (preset.viaShip) card.dataset.ship = 'true';
  card.setAttribute('aria-label', `${preset.label} · Nebula ${preset.number}`);
  card.style.setProperty('--c1', preset.nebula[0]);
  card.style.setProperty('--c2', preset.nebula[1]);
  card.style.setProperty('--c3', preset.nebula[2]);
  card.style.setProperty('--card-bg', preset.bg);
  card.style.setProperty('--card-accent', preset.accent);
  card.innerHTML = `
    <span class="vault-swatch" aria-hidden="true"></span>
    <span class="vault-card-body">
      <span>
        <span class="vault-name">${preset.label}</span>
        <span class="vault-subtitle">${preset.subtitle}</span>
      </span>
      <span class="vault-num">${String(preset.number ?? index + 1).padStart(2, '0')}</span>
    </span>
  `;
  card.addEventListener('click', () => {
    applyTheme(preset.key);
    closeVault();
  });
  return card;
}

// The vault holds 20 nebulae: nine from the start, plus eleven delivered
// by the spaceships that fly past. Unlocks are remembered in localStorage.
const VAULT_UNLOCKS_KEY = 'nebula09-unlocks';
const defaultPresets = NEBULA_PRESETS.filter((preset) => !preset.viaShip);
const shipPresets = NEBULA_PRESETS.filter((preset) => preset.viaShip);
let unlockedShipKeys = new Set();

try {
  const stored = JSON.parse(localStorage.getItem(VAULT_UNLOCKS_KEY) ?? '[]');
  if (Array.isArray(stored)) unlockedShipKeys = new Set(stored.filter((key) => typeof key === 'string'));
} catch {
  // A broken store just means a fresh collection.
}

function updateVaultCount() {
  if (!vaultCountEl) return;
  const have = defaultPresets.length + unlockedShipKeys.size;
  const total = NEBULA_PRESETS.length;
  vaultCountEl.textContent = have >= total
    ? `all ${total} nebulae collected — the vault is full!`
    : `${have} of ${total} nebulae collected · catch ships for more`;
}

function unlockNextNebula() {
  const next = shipPresets.find((preset) => !unlockedShipKeys.has(preset.key));

  if (!next) {
    toast(`all ${NEBULA_PRESETS.length} nebulae collected — the ships wave hello!`, 2400);
    return;
  }

  unlockedShipKeys.add(next.key);
  try {
    localStorage.setItem(VAULT_UNLOCKS_KEY, JSON.stringify([...unlockedShipKeys]));
  } catch {
    // Private mode or a full store — the unlock still works this session.
  }

  vaultGrid.appendChild(makeVaultCard(next, 0));
  updateVaultCount();
  applyTheme(next.key, { announce: false });
  openVault();
  toast(`🛸 ${next.label} delivered — enjoy the new galaxy!`, 3000);
}

defaultPresets.forEach((preset, index) => {
  vaultGrid.appendChild(makeVaultCard(preset, index));
});

// Put the ship nebulae back in number order (11, 12, 13, …).
shipPresets
  .filter((preset) => unlockedShipKeys.has(preset.key))
  .forEach((preset, index) => {
    vaultGrid.appendChild(makeVaultCard(preset, index));
  });

updateVaultCount();

// The vault button appears once the vault has been found — either by the
// seven logo taps or by catching a ship (unlocks persist across visits).
if (unlockedShipKeys.size > 0) vaultButton.hidden = false;

vaultButton?.addEventListener('click', openVault);
homeButton?.addEventListener('click', () => applyTheme('nebula'));

function openVault() {
  if (vaultOpen) return;
  vaultOpen = true;
  vaultOpenedAt = performance.now();
  vaultButton.hidden = false;
  vault.classList.add('is-open');
  vault.setAttribute('aria-hidden', 'false');
  [...vaultGrid.children].forEach((card) => {
    card.classList.toggle('is-active', card.dataset.preset === activePresetKey);
  });
  toast('✦ the nebula vault opens', 1800);
  vaultClose?.focus({ preventScroll: true });
}

function closeVault() {
  if (!vaultOpen) return;
  vaultOpen = false;
  vault.classList.remove('is-open');
  vault.setAttribute('aria-hidden', 'true');
  brandStar?.focus({ preventScroll: true });
}

vault.addEventListener('click', (event) => {
  if (event.target.classList.contains('vault-backdrop')) {
    if (performance.now() - vaultOpenedAt >= VAULT_CLOSE_GRACE_MS) closeVault();
    return;
  }

  if (event.target.closest('[data-vault-close]')) closeVault();
});

// --- Star settings --------------------------------------------------------
const settingsPanel = document.querySelector('#settings-panel');
const starRange = document.querySelector('#star-range');
const starRangeCount = document.querySelector('#star-range-count');
let settingsOpen = false;

function openSettings() {
  if (settingsOpen) return;
  settingsOpen = true;
  starRange.value = String(starCount);
  starRangeCount.textContent = starCount.toLocaleString('en-US');
  settingsPanel.classList.add('is-open');
  settingsPanel.setAttribute('aria-hidden', 'false');
  settingsPanel.querySelector('.vault-close')?.focus({ preventScroll: true });
}

function closeSettings() {
  if (!settingsOpen) return;
  settingsOpen = false;
  settingsPanel.classList.remove('is-open');
  settingsPanel.setAttribute('aria-hidden', 'true');
  brandStar?.focus({ preventScroll: true });
}

document.querySelector('#settings')?.addEventListener('click', openSettings);
settingsPanel.addEventListener('click', (event) => {
  if (
    event.target.classList.contains('vault-backdrop') ||
    event.target.closest('[data-settings-close]')
  ) {
    closeSettings();
  }
});

// The label updates live while dragging; the galaxy rebuilds on release.
starRange.value = String(starCount);
starRangeCount.textContent = starCount.toLocaleString('en-US');
starRange.addEventListener('input', () => {
  starRangeCount.textContent = Number(starRange.value).toLocaleString('en-US');
});
starRange.addEventListener('change', () => {
  const next = Number(starRange.value);
  if (next === starCount) return;
  buildGalaxy(next);
  try {
    localStorage.setItem(STAR_COUNT_KEY, String(next));
  } catch {
    // Private mode or a full store — the choice just doesn't persist.
  }
  toast(`✦ ${next.toLocaleString('en-US')} stars`, 1800);
});

// --- Ship frequency + hints ------------------------------------------------
const shipRange = document.querySelector('#ship-range');
const shipRangeLabel = document.querySelector('#ship-range-label');
const hintsToggle = document.querySelector('#hints-toggle');
const hintsEl = document.querySelector('.hints');
const SHIPS_KEY = 'nebula09-ships';
const HINTS_KEY = 'nebula09-hints';
const SHIP_MODES = [
  { label: 'Off', every: 0 },
  { label: 'Often', every: 0.45 },
  { label: 'Default', every: 1 },
  { label: 'Rare', every: 2.2 },
  { label: 'Very rare', every: 4.5 },
];

function setShipMode(index) {
  const mode = SHIP_MODES[index] ?? SHIP_MODES[2];
  shipFleet.setCadence(mode.every);
  shipRange.value = String(SHIP_MODES.indexOf(mode));
  shipRangeLabel.textContent = mode.label;
}

const storedShips = localStorage.getItem(SHIPS_KEY);
setShipMode(storedShips === null ? 2 : Math.round(Number(storedShips)));
shipRange.addEventListener('input', () => {
  shipRangeLabel.textContent = SHIP_MODES[Number(shipRange.value)]?.label ?? '';
});
shipRange.addEventListener('change', () => {
  setShipMode(Number(shipRange.value));
  try {
    localStorage.setItem(SHIPS_KEY, shipRange.value);
  } catch {
    // Private mode — the choice just doesn't persist.
  }
});

function setHints(on) {
  hintsEl.style.display = on ? '' : 'none';
  hintsToggle.textContent = on ? 'Shown' : 'Hidden';
  hintsToggle.setAttribute('aria-pressed', String(on));
}

const storedHints = localStorage.getItem(HINTS_KEY);
setHints(storedHints === null ? true : storedHints === '1');
hintsToggle.addEventListener('click', () => {
  const on = hintsEl.style.display === 'none';
  setHints(on);
  try {
    localStorage.setItem(HINTS_KEY, on ? '1' : '0');
  } catch {
    // Private mode — the choice just doesn't persist.
  }
});

// --- Clear progress --------------------------------------------------------
const clearButton = document.querySelector('#clear-progress');
const clearLabel = document.querySelector('#clear-progress-label');
let clearArmed = false;
let clearTimer = 0;

clearButton?.addEventListener('click', () => {
  if (!clearArmed) {
    // Two taps: the first just arms the button, so a stray click can't wipe saves.
    clearArmed = true;
    clearLabel.textContent = 'Tap again to confirm';
    clearTimer = window.setTimeout(() => {
      clearArmed = false;
      clearLabel.textContent = 'Clear progress';
    }, 3000);
    return;
  }

  window.clearTimeout(clearTimer);
  clearArmed = false;
  clearLabel.textContent = 'Clear progress';

  try {
    localStorage.removeItem(VAULT_UNLOCKS_KEY);
    localStorage.removeItem(STAR_COUNT_KEY);
    localStorage.removeItem(SHIPS_KEY);
    localStorage.removeItem(HINTS_KEY);
  } catch {
    // Private mode — the in-memory reset still happens this session.
  }

  unlockedShipKeys = new Set();
  vaultGrid.querySelectorAll('[data-ship]').forEach((card) => card.remove());
  updateVaultCount();
  vaultButton.hidden = true;
  buildGalaxy(defaultStarCount);
  starRange.value = String(defaultStarCount);
  starRangeCount.textContent = defaultStarCount.toLocaleString('en-US');
  setShipMode(2);
  setHints(true);
  applyTheme('nebula', { announce: false, immediate: true });
  toast('✦ progress cleared — a fresh galaxy awaits', 2400);
});

function registerLogoPress() {
  vaultTaps += 1;
  window.clearTimeout(vaultTapTimer);
  vaultTapTimer = window.setTimeout(() => {
    vaultTaps = 0;
  }, VAULT_RESET_MS);

  brandStar.classList.remove('logo-press');
  void brandStar.getBoundingClientRect();
  brandStar.classList.add('logo-press');
  window.setTimeout(() => brandStar.classList.remove('logo-press'), 320);

  if (vaultTaps >= VAULT_TAPS) {
    vaultTaps = 0;
    window.clearTimeout(vaultTapTimer);
    openVault();
  }
}

brandStar.addEventListener('click', registerLogoPress);
brandStar.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    registerLogoPress();
  }
});

// --- Sound ----------------------------------------------------------------
const audio = new SpaceAudio({
  onBeat: () => {
    pulse = Math.max(pulse, 1);
  },
});

async function toggleSound() {
  try {
    const playing = await audio.toggle();
    soundButton.classList.toggle('is-active', playing);
    soundButton.setAttribute('aria-pressed', String(playing));
    soundLabel.textContent = playing ? 'Sound on' : 'Sound off';
    soundButton.title = `${audio.trackTitle} · procedural soundtrack`;
    toast(playing ? `♪ ${audio.trackTitle}` : 'sound off', 1400);
  } catch (error) {
    console.error(error);
    toast('audio unavailable');
  }
}

soundButton.addEventListener('click', toggleSound);

// --- Updates --------------------------------------------------------------
console.info(`NEBULA 09 v${appVersion}`);

async function runUpdateCheck() {
  const update = await checkForUpdates();
  if (!update || !updateChip) return;

  updateChip.href = update.url;
  updateChip.title = `NEBULA 09 v${update.version} is ready to download`;
  updateLabel.textContent = `v${update.version} is out`;
  updateChip.hidden = false;
}

window.setTimeout(runUpdateCheck, 1500);
window.addEventListener('online', () => {
  if (updateChip && updateChip.hidden) runUpdateCheck();
});

// --- Supernova ------------------------------------------------------------
const SUPERNOVA_DURATION = 4.6;
let supernovaStart = -1;
let explode = 0;
let pulse = 0;
let elapsed = 0;
let lastTime = performance.now();

function triggerSupernova() {
  if (supernovaStart >= 0 && elapsed - supernovaStart < 1.2) return;
  supernovaStart = elapsed;
  audio.supernova();
  pulse = Math.max(pulse, 0.6);
  galaxy.stirNebulae(new THREE.Vector3(0, 0, 0), Infinity, 0.6);
  toast('supernova ✦ everything flies apart', 1900);
}

supernovaButton.addEventListener('click', triggerSupernova);
tourButton.addEventListener('click', startTour);

// --- Poking the galaxy ----------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const galaxyPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
let pointerDown = null;

canvas.addEventListener('pointerdown', (event) => {
  pointerDown = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    time: performance.now(),
  };
});

canvas.addEventListener('pointerup', (event) => {
  if (!pointerDown || pointerDown.id !== event.pointerId) return;

  const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
  const elapsed = performance.now() - pointerDown.time;
  pointerDown = null;

  if (distance > 6 || elapsed > 500) return;
  poke(event.clientX, event.clientY);
});

function poke(clientX, clientY) {
  pointer.set(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);

  // A click on a flying ship adds a nebula instead of poking the galaxy.
  const shipHits = raycaster.intersectObjects(shipFleet.hitTargets, false);
  if (shipHits.length > 0) {
    catchShip(shipHits[0].object.userData.shipRef);
    return;
  }

  if (!raycaster.ray.intersectPlane(galaxyPlane, hitPoint)) {
    hitPoint.set(0, 0, 0);
  }

  const rippleColor = galaxy.nebulaColorAt(hitPoint);
  const rippleHsl = rippleColor.getHSL({});
  const centerStrength = 1 - Math.min(hitPoint.length() / 38, 1);
  audio.poke({
    pan: (clientX / window.innerWidth) * 2 - 1,
    height: 1 - clientY / window.innerHeight,
    hue: rippleHsl.h,
    center: centerStrength,
  });

  if (hitPoint.length() > 38) hitPoint.setLength(38);

  const localPoint = galaxy.shock(hitPoint);
  galaxy.stirNebulae(localPoint, 24, 1);
  spawnShockRing(localPoint, rippleColor);
  spawnClickRipple(clientX, clientY, rippleColor);
  pulse = Math.max(pulse, 0.4);
}

function catchShip(ship) {
  if (!ship) return;
  shipFleet.boost(ship);
  audio.shipFound();
  spawnShipBurst(ship.group.position, '#7fe8ff');
  pulse = Math.max(pulse, 0.5);
  unlockNextNebula();
}

// --- Ship sparkles --------------------------------------------------------
// A little firework where the ship was caught.
const burstTexture = makeStarTexture();
const burstSparks = [];

function spawnShipBurst(worldPoint, colorHex) {
  const accent = new THREE.Color(colorHex);
  const white = new THREE.Color('#ffffff');

  for (let i = 0; i < 14; i++) {
    const material = new THREE.SpriteMaterial({
      map: burstTexture,
      color: i % 3 === 0 ? white : accent,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(worldPoint);
    sprite.scale.setScalar(0.9 + Math.random() * 1.2);
    sprite.renderOrder = 5;
    scene.add(sprite);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const velocity = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta),
    ).multiplyScalar(5 + Math.random() * 8);

    burstSparks.push({
      sprite,
      material,
      velocity,
      life: 0,
      maxLife: 0.7 + Math.random() * 0.5,
    });
  }
}

function updateBursts(dt) {
  for (let i = burstSparks.length - 1; i >= 0; i--) {
    const spark = burstSparks[i];
    spark.life += dt;
    const progress = spark.life / spark.maxLife;

    if (progress >= 1) {
      spark.sprite.removeFromParent();
      spark.material.dispose();
      burstSparks.splice(i, 1);
      continue;
    }

    spark.sprite.position.addScaledVector(spark.velocity, dt);
    spark.velocity.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    spark.material.opacity = 0.95 * (1 - progress);
    spark.sprite.scale.setScalar(spark.sprite.scale.x * (1 - dt * 0.55));
  }
}

const ringGeometry = new THREE.RingGeometry(0.93, 1, 96);
const shockRings = [];

function spawnShockRing(localPoint, color) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(ringGeometry, material);
  mesh.position.copy(localPoint);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.setScalar(0.1);
  mesh.renderOrder = 4;
  galaxy.group.add(mesh);
  shockRings.push({ mesh, material, life: 0 });
}

function spawnClickRipple(x, y, color) {
  const ripple = document.createElement('div');
  ripple.className = 'ripple';
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.style.borderColor = `#${color.getHexString()}`;
  ripple.style.color = `#${color.getHexString()}`;
  document.body.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
}

// --- Keyboard -------------------------------------------------------------
window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (vaultOpen) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeVault();
      return;
    }

    const presetNumber = event.key === '0' ? 10 : Number(event.key);
    const preset = NEBULA_PRESETS.find((item) => item.number === presetNumber);
    if (preset) {
      event.preventDefault();
      applyTheme(preset.key);
      closeVault();
    }
    return;
  }

  if (settingsOpen && event.key === 'Escape') {
    event.preventDefault();
    closeSettings();
    return;
  }

  if (event.code === 'Space') {
    event.preventDefault();
    triggerSupernova();
    return;
  }

  if (event.key.toLowerCase() === 'm') {
    event.preventDefault();
    toggleSound();
    return;
  }

  if (event.key.toLowerCase() === 't') {
    event.preventDefault();
    startTour();
    return;
  }

  const number = Number(event.key);
  if (Number.isInteger(number) && number >= 1 && number <= 4) {
    applyTheme(getGalaxyThemes(currentGalaxy)[number - 1]?.key);
  }
});

// --- Loop -----------------------------------------------------------------
function updateShockRings(dt) {
  for (let i = shockRings.length - 1; i >= 0; i--) {
    const ring = shockRings[i];
    ring.life += dt;
    const progress = ring.life / 1.15;

    if (progress >= 1) {
      ring.mesh.removeFromParent();
      ring.material.dispose();
      shockRings.splice(i, 1);
      continue;
    }

    const scale = 0.1 + progress * 24;
    ring.mesh.scale.setScalar(scale);
    ring.material.opacity = 0.6 * Math.pow(1 - progress, 1.8);
  }
}

function tick() {
  const now = performance.now();
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  controls.update();
  updateTour(dt);
  updateComets(dt);
  shipFleet.update(dt, elapsed);
  updateBursts(dt);
  galaxy.lookAtTime(elapsed);

  if (supernovaStart >= 0) {
    const progress = (elapsed - supernovaStart) / SUPERNOVA_DURATION;

    if (progress >= 1) {
      supernovaStart = -1;
      explode = 0;
    } else {
      explode = Math.pow(Math.sin(Math.PI * Math.max(0, progress)), 0.62);
    }
  } else {
    explode = 0;
  }

  pulse *= Math.exp(-dt * 6.5);
  if (pulse < 0.001) pulse = 0;

  updateShockRings(dt);
  galaxy.update(dt, elapsed, pulse, explode);

  bloomPass.strength = bloomBase + explode * 1.15 + pulse * 0.04;

  composer.render();
}

applyTheme('nebula', { announce: false, immediate: true });
renderer.setAnimationLoop(tick);

// --- Resize ---------------------------------------------------------------
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);

  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  galaxy.uniforms.uPixelRatio.value = renderer.getPixelRatio();
}

window.addEventListener('resize', onResize);

// Avoid a huge time jump when the tab wakes up.
document.addEventListener('visibilitychange', () => {
  lastTime = performance.now();
});
