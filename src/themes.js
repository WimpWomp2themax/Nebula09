/**
 * Each theme is a palette for the galaxy plus the colors used by the
 * surrounding glow, rings, nebula clouds and the UI accent.
 *
 * `stops` are ordered from the galactic core (0) to the outer rim (1).
 */
export const THEMES = {
  nebula: {
    label: 'Home',
    accent: '#ff5ea8',
    bg: '#04030b',
    stops: ['#fff3cf', '#ff9a6a', '#ff4fa0', '#8b5cff', '#2ee6ff'],
    core: '#ffd2e8',
    halo: '#6b3cff',
    ring: '#ff6fb5',
    nebula: ['#ff3d9a', '#5b3cff', '#2ee6ff'],
    bloom: 1.0,
  },
  lava: {
    label: 'Sunny',
    accent: '#ff7a18',
    bg: '#0a0402',
    stops: ['#fffbd1', '#ffd23d', '#ff7a18', '#ff2d55', '#7a1cff'],
    core: '#ffe0a3',
    halo: '#ff2d00',
    ring: '#ff5a1f',
    nebula: ['#ff5a1f', '#ff1d6b', '#7a1cff'],
    bloom: 1.05,
  },
  ice: {
    label: 'Frosty',
    accent: '#7ee8ff',
    bg: '#02050d',
    stops: ['#f2fbff', '#b8ecff', '#5fd3ff', '#4f7cff', '#8b5cf6'],
    core: '#cdefff',
    halo: '#2f6bff',
    ring: '#8fe7ff',
    nebula: ['#2f6bff', '#22d3ee', '#8b5cf6'],
    bloom: 0.85,
  },
  toxic: {
    label: 'Zesty',
    accent: '#9dff3c',
    bg: '#020a05',
    stops: ['#f6ffb8', '#c8ff4d', '#7dff3c', '#00ffb3', '#00a6ff'],
    core: '#e6ffab',
    halo: '#00ff9d',
    ring: '#a8ff3e',
    nebula: ['#5cff3c', '#00ffb3', '#00a6ff'],
    bloom: 1.0,
  },
};

export const THEME_KEYS = Object.keys(THEMES);

export function themeIndex(key) {
  return THEME_KEYS.indexOf(key);
}

// --- Variants --------------------------------------------------------------
// The main galaxy has four themes (Home/Sunny/Frosty/Zesty). Every nebula
// preset gets the same treatment: itself plus three derived palettes, so
// the dock chips always offer four looks for whatever galaxy is active.

import { NEBULA_PRESETS } from './nebulaPresets.js';

const PRESET_KEYS = new Set(NEBULA_PRESETS.map((preset) => preset.key));

function hslToHex(h, s, l) {
  const hue = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) {
    const v = Math.round(l * 255).toString(16).padStart(2, '0');
    return `#${v}${v}${v}`;
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const to = (t) => Math.round(hue(p, q, t) * 255).toString(16).padStart(2, '0');
  return `#${to(h + 1 / 3)}${to(h)}${to(h - 1 / 3)}`;
}

function shiftHue(hex, deg, satMul) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = (((g - b) / d + (g < b ? 6 : 0)) / 6);
    else if (max === g) h = (b - r) / d / 6 + 1 / 3;
    else h = (r - g) / d / 6 + 2 / 3;
  }
  return hslToHex((h + deg / 360 + 1) % 1, Math.min(1, s * satMul), l);
}

// Matches the main galaxy's Sunny / Frosty / Zesty vibes.
const PALETTE_VARIANTS = {
  1: { label: 'Sunny', hue: 35, sat: 1.1, bloom: 1.06 },
  2: { label: 'Frosty', hue: 180, sat: 0.85, bloom: 0.88 },
  3: { label: 'Zesty', hue: -70, sat: 1.15, bloom: 1.0 },
};

function deriveTheme(base, kind) {
  const f = PALETTE_VARIANTS[kind];
  const map = (hex) => shiftHue(hex, f.hue, f.sat);
  return {
    ...base,
    label: `${base.label} — ${f.label}`,
    accent: map(base.accent),
    bg: map(base.bg),
    stops: base.stops.map(map),
    core: map(base.core),
    halo: map(base.halo),
    ring: map(base.ring),
    nebula: base.nebula.map(map),
    bloom: +(base.bloom * f.bloom).toFixed(2),
  };
}

const variantCache = new Map();

/** The four dock looks for a galaxy: the base themes, or a preset + derivatives. */
export function getGalaxyThemes(galaxyKey) {
  if (galaxyKey === 'nebula') {
    return THEME_KEYS.map((key) => ({ key, theme: THEMES[key] }));
  }
  if (!variantCache.has(galaxyKey)) {
    const base = NEBULA_PRESETS.find((preset) => preset.key === galaxyKey);
    if (!base) return [];
    variantCache.set(galaxyKey, [
      { key: base.key, theme: base },
      ...[1, 2, 3].map((kind) => ({
        key: `${base.key}#${kind}`,
        theme: deriveTheme(base, kind),
      })),
    ]);
  }
  return variantCache.get(galaxyKey);
}

/** Resolve any dock key — base theme, preset key, or `preset#variant`. */
export function resolveTheme(key) {
  if (key?.includes('#')) {
    const [galaxyKey, kind] = key.split('#');
    const list = getGalaxyThemes(galaxyKey);
    const entry = list[Number(kind)];
    return entry ? { galaxyKey, variant: Number(kind), theme: entry.theme } : null;
  }
  if (THEMES[key]) {
    return { galaxyKey: 'nebula', variant: THEME_KEYS.indexOf(key), theme: THEMES[key] };
  }
  if (PRESET_KEYS.has(key)) {
    return { galaxyKey: key, variant: 0, theme: NEBULA_PRESETS.find((p) => p.key === key) };
  }
  return null;
}
