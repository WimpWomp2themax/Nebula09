import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { NEBULA_PRESETS } from '../src/nebulaPresets.js';
import { getGalaxyThemes } from '../src/themes.js';

const HOME = 'nebula';
const galaxies = [HOME, ...NEBULA_PRESETS.map((preset) => preset.key)];

test('no two nebulas share a number', () => {
  const owners = new Map();
  for (const { key, number } of NEBULA_PRESETS) {
    assert.ok(!owners.has(number), `"${key}" and "${owners.get(number)}" both have the number ${number}.`);
    owners.set(number, key);
  }
});

test('no nebula has the number 9, which belongs to Home', () => {
  const withNine = NEBULA_PRESETS.filter((preset) => preset.number === 9).map((preset) => preset.key);
  assert.deepEqual(withNine, [], 'Give these the next free number in src/nebulaPresets.js.');
});

test('every galaxy offers four looks', () => {
  for (const galaxy of galaxies) {
    assert.equal(getGalaxyThemes(galaxy).length, 4, `"${galaxy}" does not have four looks.`);
  }
});

test('every color of every look is written in the long form, such as #ff9a4d', () => {
  for (const { key, theme } of galaxies.flatMap(getGalaxyThemes)) {
    const colors = [theme.accent, theme.bg, theme.core, theme.halo, theme.ring, ...theme.stops, ...theme.nebula];
    for (const color of colors) {
      assert.match(color, /^#[0-9a-f]{6}$/i, `"${key}" has the color ${color}.`);
    }
  }
});

test('the count that the vault shows before the script runs agrees with the nebulas', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const shown = page.match(/id="vault-count">(\d+) of (\d+) /)?.slice(1).map(Number);
  const fromTheStart = NEBULA_PRESETS.filter((preset) => !preset.viaShip).length;
  assert.deepEqual(shown, [fromTheStart, NEBULA_PRESETS.length], 'Correct the two numbers in "vault-count" in index.html.');
});
