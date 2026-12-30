import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MUSIC_PROFILES, getMusicProfile } from '../src/musicProfiles.js';
import { NEBULA_PRESETS } from '../src/nebulaPresets.js';
import { THEME_KEYS } from '../src/themes.js';

const STEPS_PER_BAR = 16;
const BASS_NOTES_PER_BAR = 8;
const MELODY_BARS = 4;

function assertPlays(key) {
  const tune = getMusicProfile(key);
  for (const drum of ['kicks', 'snares', 'hats']) {
    assert.ok(tune.drums?.[drum]?.length, `The tune "${key}" has no ${drum} in its drums.`);
  }
  assert.equal(tune.bassFigure?.length, BASS_NOTES_PER_BAR, `The tune "${key}" has no whole bar of bass.`);
  assert.equal(tune.arpShape?.length, STEPS_PER_BAR, `The tune "${key}" has no whole bar of arpeggio.`);
  assert.equal(tune.motif?.length, MELODY_BARS, `The tune "${key}" has no whole melody.`);
}

test('every theme and every nebula has a tune of its own', () => {
  const galaxies = [...THEME_KEYS, ...NEBULA_PRESETS.map((preset) => preset.key)];
  const withoutTune = galaxies.filter((key) => !Object.hasOwn(MUSIC_PROFILES, key));
  assert.deepEqual(withoutTune, [], 'These have no tune in src/musicProfiles.js, so they would play the tune of Home.');
});

test('every tune has its drums, its bass, its arpeggio and its melody', () => {
  for (const key of Object.keys(MUSIC_PROFILES)) assertPlays(key);
});

test('every remix keeps its drums, its bass, its arpeggio and its melody', () => {
  for (const key of Object.keys(MUSIC_PROFILES)) {
    for (const remix of [1, 2, 3]) {
      assert.notEqual(getMusicProfile(`${key}#${remix}`), getMusicProfile(key), `Remix ${remix} of "${key}" is the tune itself.`);
      assertPlays(`${key}#${remix}`);
    }
  }
});
