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
