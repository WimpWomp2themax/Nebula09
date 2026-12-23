/**
 * A small procedural soundtrack for every galaxy palette.
 *
 * Roots are MIDI notes. Progressions are [semitones from the root, quality];
 * keeping the chords as note data lets one synth engine play genuinely
 * different tracks without shipping any audio files.
 */

const DRUMS = {
  four: {
    kicks: [0, 4, 8, 12],
    snares: [4, 12],
    hats: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15],
    openHats: true,
    fills: true,
  },
  drive: {
    kicks: [0, 4, 8, 12, 14],
    snares: [4, 12],
    hats: [0, 2, 4, 6, 8, 10, 12, 14],
    openHats: false,
    fills: true,
  },
  half: {
    kicks: [0, 10],
    snares: [8],
    hats: [4, 12],
    openHats: true,
    fills: false,
  },
  break: {
    kicks: [0, 6, 10],
    snares: [4, 12],
    hats: [2, 3, 6, 7, 10, 11, 14, 15],
    openHats: false,
    fills: true,
  },
  pulse: {
    kicks: [0, 4, 7, 8, 12],
    snares: [4, 12],
    hats: [1, 3, 5, 7, 9, 11, 13, 15],
    openHats: true,
    fills: false,
  },
  float: {
    kicks: [0],
    snares: [8],
    hats: [4, 12],
    openHats: true,
    fills: false,
  },
};

const BASS_FIGURES = {
  classic: [1, 0, 1, 2, 1, 0, 2, 1],
  pump: [1, 1, 1, 1, 1, 1, 1, 1],
  sparse: [1, 0, 0, 0, 2, 0, 1, 0],
  sync: [1, 0, 2, 1, 0, 1, 0, 2],
};

const ARP_SHAPES = {
  rise: [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2],
  fall: [3, 2, 1, 0, 1, 2, 1, 0, 3, 1, 2, 0, 1, 0, 2, 1],
  orbit: [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 2, 0, 1],
  pulse: [0, 0, 2, 2, 1, 1, 3, 3, 0, 2, 0, 2, 1, 3, 1, 3],
  drift: [0, 1, 2, 1, 3, 2, 1, 2, 0, 2, 3, 2, 1, 0, 1, 2],
  zig: [0, 3, 1, 2, 0, 3, 2, 1, 3, 0, 2, 1, 3, 0, 1, 2],
};

// Four bars, played in the second half of each eight-bar loop.
// `tone` selects a note from the current chord; `octave` adds another octave.
const MOTIFS = {
  sing: [
    [
      { step: 0, tone: 0, dur: 6 },
      { step: 6, tone: 1, dur: 2 },
      { step: 8, tone: 2, dur: 6 },
      { step: 14, tone: 1, dur: 2 },
    ],
    [
      { step: 0, tone: 1, dur: 6 },
      { step: 6, tone: 0, dur: 2 },
      { step: 8, tone: 3, dur: 8 },
    ],
    [
      { step: 0, tone: 2, dur: 4 },
      { step: 4, tone: 1, dur: 4 },
      { step: 8, tone: 1, dur: 6 },
      { step: 14, tone: 0, dur: 2 },
    ],
    [
      { step: 0, tone: 3, dur: 6 },
      { step: 6, tone: 2, dur: 2 },
      { step: 8, tone: 1, dur: 8 },
    ],
  ],
  hero: [
    [
      { step: 0, tone: 2, dur: 4 },
      { step: 4, tone: 3, dur: 4 },
      { step: 8, tone: 3, dur: 8, octave: 2 },
    ],
    [
      { step: 0, tone: 2, dur: 6 },
      { step: 8, tone: 1, dur: 4 },
      { step: 12, tone: 2, dur: 4 },
    ],
    [
      { step: 0, tone: 3, dur: 4 },
      { step: 4, tone: 2, dur: 4 },
      { step: 8, tone: 1, dur: 8 },
    ],
    [
      { step: 0, tone: 2, dur: 4, octave: 2 },
      { step: 6, tone: 3, dur: 2 },
      { step: 8, tone: 0, dur: 8, octave: 2 },
    ],
  ],
  sparkle: [
    [
      { step: 0, tone: 0, dur: 2 },
      { step: 2, tone: 2, dur: 2 },
      { step: 4, tone: 1, dur: 2 },
      { step: 6, tone: 3, dur: 2 },
      { step: 10, tone: 2, dur: 4 },
    ],
    [
      { step: 0, tone: 3, dur: 2 },
      { step: 4, tone: 2, dur: 2 },
      { step: 6, tone: 1, dur: 2 },
      { step: 8, tone: 0, dur: 6 },
    ],
    [
      { step: 0, tone: 1, dur: 2, octave: 2 },
      { step: 2, tone: 3, dur: 2 },
      { step: 6, tone: 2, dur: 2 },
      { step: 8, tone: 1, dur: 2 },
      { step: 12, tone: 0, dur: 4 },
    ],
    [
      { step: 0, tone: 3, dur: 4 },
      { step: 4, tone: 1, dur: 2 },
      { step: 6, tone: 2, dur: 2 },
      { step: 8, tone: 3, dur: 8 },
    ],
  ],
  ghost: [
    [
      { step: 0, tone: 2, dur: 12 },
      { step: 12, tone: 1, dur: 4 },
    ],
    [
      { step: 0, tone: 0, dur: 8 },
      { step: 8, tone: 3, dur: 8 },
    ],
    [
      { step: 0, tone: 1, dur: 6 },
      { step: 8, tone: 2, dur: 8 },
    ],
    [
      { step: 0, tone: 3, dur: 12 },
      { step: 12, tone: 0, dur: 4 },
    ],
  ],
  zigzag: [
    [
      { step: 0, tone: 0, dur: 2 },
      { step: 2, tone: 3, dur: 2 },
      { step: 4, tone: 1, dur: 2 },
      { step: 6, tone: 2, dur: 2 },
      { step: 8, tone: 0, dur: 4 },
      { step: 12, tone: 3, dur: 4 },
    ],
    [
      { step: 0, tone: 2, dur: 2 },
      { step: 2, tone: 1, dur: 2 },
      { step: 4, tone: 3, dur: 2 },
      { step: 6, tone: 0, dur: 2 },
      { step: 8, tone: 2, dur: 8 },
    ],
    [
      { step: 0, tone: 3, dur: 2, octave: 2 },
      { step: 4, tone: 0, dur: 2 },
      { step: 6, tone: 2, dur: 2 },
      { step: 8, tone: 1, dur: 4 },
      { step: 12, tone: 3, dur: 4 },
    ],
    [
      { step: 0, tone: 1, dur: 4 },
      { step: 4, tone: 3, dur: 4 },
      { step: 8, tone: 2, dur: 2 },
      { step: 10, tone: 0, dur: 2 },
      { step: 12, tone: 1, dur: 4 },
    ],
  ],
};

const DEFAULT_WAVES = {
  bass: 'sawtooth',
  arp: 'triangle',
  shimmer: 'square',
  pad: 'sawtooth',
  lead: 'sawtooth',
};

function defineProfile(profile) {
  return {
    swing: 0.06,
    brightness: 1,
    arpEvery: 1,
    ...profile,
    drums: DRUMS[profile.drums],
    bassFigure: BASS_FIGURES[profile.bassFigure],
    arpShape: ARP_SHAPES[profile.arp],
    motif: MOTIFS[profile.motif],
    waves: { ...DEFAULT_WAVES, ...profile.waves },
  };
}

export const MUSIC_PROFILES = {
  nebula: defineProfile({
    title: 'Neon Heart', bpm: 104, root: 57,
    progression: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    drums: 'four', bassFigure: 'classic', arp: 'rise', motif: 'sing',
  }),
  lava: defineProfile({
    title: 'Solar Run', bpm: 122, root: 52,
    progression: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    drums: 'drive', bassFigure: 'pump', arp: 'pulse', motif: 'hero',
    brightness: 1.2, waves: { arp: 'square', lead: 'square' },
  }),
  ice: defineProfile({
    title: 'Crystal Drift', bpm: 88, root: 62,
    progression: [[0, 'M'], [-5, 'M'], [-3, 'm'], [-7, 'M']],
    drums: 'half', bassFigure: 'sparse', arp: 'fall', motif: 'ghost',
    arpEvery: 2, brightness: 0.8,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'triangle', pad: 'triangle', lead: 'sine' },
  }),
  toxic: defineProfile({
    title: 'Acid Circuit', bpm: 128, root: 55,
    progression: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    drums: 'break', bassFigure: 'sync', arp: 'zig', motif: 'zigzag',
    swing: 0.1, brightness: 1.35, waves: { bass: 'square', arp: 'square', lead: 'square' },
  }),
  orion: defineProfile({
    title: 'Hunter’s Pulse', bpm: 112, root: 57,
    progression: [[0, 'm'], [-2, 'M'], [-4, 'M'], [-5, 'M']],
    drums: 'drive', bassFigure: 'classic', arp: 'orbit', motif: 'hero',
    brightness: 1.1,
  }),
  rosette: defineProfile({
    title: 'Petals in Space', bpm: 96, root: 57,
    progression: [[-4, 'M'], [5, 'm'], [0, 'm'], [-5, 'm']],
    drums: 'four', bassFigure: 'sparse', arp: 'fall', motif: 'sing',
    brightness: 0.9,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'triangle', pad: 'triangle', lead: 'triangle' },
  }),
  crab: defineProfile({
    title: 'Golden Fracture', bpm: 132, root: 55,
    progression: [[0, 'M'], [7, 'M'], [-3, 'm'], [5, 'M']],
    drums: 'break', bassFigure: 'pump', arp: 'pulse', motif: 'zigzag',
    brightness: 1.3, waves: { arp: 'square', lead: 'square' },
  }),
  helix: defineProfile({
    title: 'Ghost in Blue', bpm: 82, root: 57,
    progression: [[0, 'm'], [-5, 'm'], [5, 'm'], [-5, 'M']],
    drums: 'float', bassFigure: 'sparse', arp: 'drift', motif: 'ghost',
    arpEvery: 2, brightness: 0.7,
    waves: { bass: 'sine', arp: 'sine', shimmer: 'sine', pad: 'triangle', lead: 'sine' },
  }),
  carina: defineProfile({
    title: 'Amber Tides', bpm: 100, root: 60,
    progression: [[0, 'M'], [-5, 'M'], [-3, 'm'], [-7, 'M']],
    drums: 'four', bassFigure: 'classic', arp: 'drift', motif: 'sing',
    swing: 0.12,
  }),
  eagle: defineProfile({
    title: 'Starforge', bpm: 116, root: 57,
    progression: [[-5, 'm'], [-2, 'M'], [5, 'M'], [0, 'M']],
    drums: 'drive', bassFigure: 'pump', arp: 'rise', motif: 'hero',
    brightness: 1.15,
  }),
  lagoon: defineProfile({
    title: 'Violet Shallows', bpm: 92, root: 55,
    progression: [[0, 'm'], [5, 'm'], [-4, 'M'], [3, 'M']],
    drums: 'half', bassFigure: 'sparse', arp: 'fall', motif: 'ghost',
    brightness: 0.75, swing: 0.08,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'triangle', pad: 'triangle', lead: 'sine' },
  }),
  veil: defineProfile({
    title: 'Emerald Starlight', bpm: 108, root: 57,
    progression: [[0, 'm'], [3, 'M'], [-2, 'M'], [-5, 'm']],
    drums: 'pulse', bassFigure: 'sync', arp: 'orbit', motif: 'sparkle',
    brightness: 1.2,
  }),
  andromeda: defineProfile({
    title: 'Silver Sister', bpm: 86, root: 62,
    progression: [[0, 'M'], [-3, 'm'], [-7, 'M'], [-5, 'M']],
    drums: 'half', bassFigure: 'sparse', arp: 'drift', motif: 'ghost',
    arpEvery: 2, brightness: 0.85,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'sine', pad: 'triangle', lead: 'sine' },
  }),
  // Ship-delivered nebulae (vault numbers 11–23).
  bubble: defineProfile({
    title: 'Bubble Pop', bpm: 118, root: 57,
    progression: [[0, 'M'], [-5, 'M'], [3, 'm'], [8, 'M']],
    drums: 'four', bassFigure: 'pump', arp: 'rise', motif: 'sparkle',
    waves: { arp: 'square' },
  }),
  catseye: defineProfile({
    title: 'Whisker Groove', bpm: 96, root: 55,
    progression: [[0, 'm'], [5, 'm'], [-4, 'M'], [3, 'M']],
    drums: 'break', bassFigure: 'sync', arp: 'zig', motif: 'zigzag',
    swing: 0.09,
  }),
  eskimo: defineProfile({
    title: 'Cozy Cabin', bpm: 82, root: 60,
    progression: [[0, 'M'], [-7, 'M'], [-5, 'M'], [-3, 'm']],
    drums: 'float', bassFigure: 'sparse', arp: 'drift', motif: 'ghost',
    arpEvery: 2, brightness: 0.75,
    waves: { bass: 'sine', arp: 'sine', shimmer: 'sine', pad: 'triangle', lead: 'sine' },
  }),
  horsehead: defineProfile({
    title: 'Gentle Thunder', bpm: 108, root: 50,
    progression: [[0, 'm'], [-4, 'M'], [8, 'M'], [-2, 'M']],
    drums: 'drive', bassFigure: 'classic', arp: 'orbit', motif: 'hero',
    brightness: 1.1,
  }),
  ring: defineProfile({
    title: 'Halo Dance', bpm: 112, root: 57,
    progression: [[0, 'm'], [3, 'M'], [8, 'M'], [5, 'm']],
    drums: 'pulse', bassFigure: 'pump', arp: 'rise', motif: 'sing',
    brightness: 1.15,
  }),
  dumbbell: defineProfile({
    title: 'Crunchy Orbit', bpm: 124, root: 55,
    progression: [[0, 'M'], [5, 'M'], [-3, 'm'], [7, 'M']],
    drums: 'four', bassFigure: 'pump', arp: 'pulse', motif: 'zigzag',
    brightness: 1.25, waves: { arp: 'square' },
  }),
  pelican: defineProfile({
    title: 'Beak Boogie', bpm: 116, root: 53,
    progression: [[0, 'M'], [-5, 'M'], [-3, 'm'], [-7, 'M']],
    drums: 'four', bassFigure: 'classic', arp: 'orbit', motif: 'sparkle',
    swing: 0.08,
  }),
  egg: defineProfile({
    title: 'Sunny Side Up', bpm: 90, root: 62,
    progression: [[0, 'M'], [-3, 'm'], [-7, 'M'], [3, 'M']],
    drums: 'half', bassFigure: 'sparse', arp: 'fall', motif: 'sing',
    brightness: 0.85,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'triangle', pad: 'triangle', lead: 'sine' },
  }),
  cone: defineProfile({
    title: 'Confetti Cannon', bpm: 132, root: 57,
    progression: [[0, 'm'], [8, 'M'], [3, 'M'], [-4, 'M']],
    drums: 'break', bassFigure: 'sync', arp: 'zig', motif: 'zigzag',
    brightness: 1.35, waves: { bass: 'square', arp: 'square', lead: 'square' },
  }),
  trifid: defineProfile({
    title: 'Triple Scoop', bpm: 104, root: 57,
    progression: [[0, 'M'], [-5, 'm'], [3, 'M'], [-2, 'm']],
    drums: 'four', bassFigure: 'classic', arp: 'drift', motif: 'sing',
    swing: 0.1,
  }),
  boomerang: defineProfile({
    title: 'Boomerang Bounce', bpm: 120, root: 55,
    progression: [[0, 'm'], [5, 'M'], [-4, 'M'], [7, 'M']],
    drums: 'drive', bassFigure: 'pump', arp: 'pulse', motif: 'hero',
    brightness: 1.2,
  }),
  tarantula: defineProfile({
    title: 'Fuzzy Eight Legs', bpm: 98, root: 53,
    progression: [[0, 'm'], [3, 'M'], [-4, 'M'], [5, 'm']],
    drums: 'pulse', bassFigure: 'classic', arp: 'drift', motif: 'sing',
    swing: 0.08,
  }),
  butterfly: defineProfile({
    title: 'Wing Flutters', bpm: 110, root: 60,
    progression: [[0, 'M'], [8, 'M'], [-5, 'M'], [3, 'm']],
    drums: 'four', bassFigure: 'sync', arp: 'rise', motif: 'sparkle',
    brightness: 1.1,
  }),
};

// Sunny/Frosty/Zesty-style remixes, so every nebula gets four tracks just
// like the main galaxy. Same recipe for every base profile.
const TRACK_VARIANTS = {
  1: {
    title: 'Lava',
    bpm: +14, drums: 'drive', bassFigure: 'pump', arp: 'pulse', motif: 'hero',
    brightness: +0.18, waves: { arp: 'square', lead: 'square' },
  },
  2: {
    title: 'Ice',
    bpm: -18, drums: 'half', bassFigure: 'sparse', arp: 'fall', motif: 'ghost', arpEvery: 2,
    brightness: -0.15,
    waves: { bass: 'triangle', arp: 'sine', shimmer: 'triangle', pad: 'triangle', lead: 'sine' },
  },
  3: {
    title: 'Acid',
    bpm: +8, drums: 'break', bassFigure: 'sync', arp: 'zig', motif: 'zigzag', swing: 0.1,
    brightness: +0.3, waves: { bass: 'square', arp: 'square', lead: 'square' },
  },
};

const builtProfiles = new Map();

// Build a remix from an already-resolved profile; defineProfile() must only
// ever run once per profile or its name lookups (drums, motifs…) are lost.
function deriveProfile(defined, spec) {
  return {
    ...defined,
    title: `${defined.title} — ${spec.title}`,
    bpm: Math.min(138, Math.max(72, defined.bpm + spec.bpm)),
    drums: DRUMS[spec.drums],
    bassFigure: BASS_FIGURES[spec.bassFigure],
    arpShape: ARP_SHAPES[spec.arp],
    motif: MOTIFS[spec.motif],
    arpEvery: spec.arpEvery ?? defined.arpEvery,
    swing: spec.swing ?? defined.swing,
    brightness: defined.brightness + spec.brightness,
    waves: { ...defined.waves, ...spec.waves },
  };
}

export function getMusicProfile(key) {
  if (!key?.includes('#')) {
    return MUSIC_PROFILES[key] ?? MUSIC_PROFILES.nebula;
  }

  if (builtProfiles.has(key)) return builtProfiles.get(key);
  const [base, kind] = key.split('#');
  const profile = MUSIC_PROFILES[base] ?? MUSIC_PROFILES.nebula;
  const spec = TRACK_VARIANTS[kind];
  if (!spec) return profile;

  const derived = deriveProfile(profile, spec);
  builtProfiles.set(key, derived);
  return derived;
}
