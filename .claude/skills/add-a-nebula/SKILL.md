---
name: add-a-nebula
description: Use when adding, renaming, renumbering or recoloring a nebula in the vault, a color theme (Home, Lava, Ice, Acid) or a tune. Says which files must agree, what never changes, and how to see the result.
---

# Add or change a nebula, a theme or a tune

What is true of the vault, its numbers and the tunes, and why, is in `okf/decisions/vault.md` and
`okf/decisions/music.md`.

## A new nebula

1. **`src/nebulaPresets.js`**: add an entry at the end of the list, with the same fields as the one above it.
   - `number`: the next free one.
   - `label` is a friendly name. `subtitle` is the real nebula's name, a dot, and a few friendly words.
   - `viaShip: true` means that a ship delivers it. Ships deliver in the order of the list. Without it, every player
     has the nebula from the start.
   - `stops` run from the center of the galaxy to its edge. Write every color in the long form, such as `#ff9a4d`:
     the other three looks are worked out from it.
2. **`src/musicProfiles.js`**: add a tune under the same `key`, with its own title. `drums`, `bassFigure`, `arp` and
   `motif` each take a name from the lists at the top of that file, spelled the same. A nebula with no tune plays
   Home's: two nebulas did so on the website for three days (`5c5a582` to `04370c7`).
3. **`index.html`**: the vault's count (`vault-count`) says how many nebulas there are until the script runs. If the
   new one is there from the start, the sentence above the count and the first number change too.

Add nothing for the other three looks and the three remixes: the app makes them.

## What never changes

The `key` of a nebula that is already out. Each player's browser saves its collection by key, so a new key takes the
nebula away from everyone who caught it. To rename a nebula, change `label` and leave `key`.

## A theme's name

It is written in `index.html` (the four buttons), `src/main.js` (`variantLabels`), `src/themes.js` (`THEMES` and
`PALETTE_VARIANTS`), `src/musicProfiles.js` (`TRACK_VARIANTS`) and the README. Change them all, leave the keys (`lava`,
`ice`, `toxic`), then run `git grep` for the old name.

## See it and hear it

1. `npm run check`. Its tests look for a tune for every nebula, and for a number used twice.
2. `npm run dev`, and load the page. To have a ship's nebula in the vault at once, run this in the browser's console
   and reload. It replaces the collection saved in that browser for that address:

   ```js
   localStorage.setItem('nebula09-unlocks', '["<key>"]')
   ```

3. Press **Vault**, pick the nebula, and look at its four looks with the keys `1` to `4`.
4. For the delivery itself, run `__nebulaShips.spawnNow()` in the console, and click the ship. It works only under
   `npm run dev`. The ship brings the first nebula in the list that is not in the collection.

## Tell the owner

The name and number, whether it is there from the start or comes by ship, the tune's title, and how to see it. Ask
them to turn the sound on and listen to the tune and its three remixes: you cannot judge how it sounds.
