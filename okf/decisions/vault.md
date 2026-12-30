---
type: Decision
title: The nebula vault, and the ships that fill it
description: Which numbers a nebula can have, what a new nebula needs, how the vault opens and is cleared, and how ships behave.
tags: [vault, nebula, ships, themes]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/nebulaPresets.js#L1
    title: Comment at the top of the nebulas
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/themes.js#L1
    title: Comment at the top of the themes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/themes.js#L61
    title: Comment on the four looks
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L532
    title: Comment on fast taps
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L565
    title: Comment on what the vault holds
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L623
    title: Comment on the vault button
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L775
    title: Comment on clearing progress
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L1
    title: Comment at the top of the ships
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L37
    title: Comment on the click target
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L71
    title: Comment on the spin ring
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L175
    title: Comment on the path of a ship
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L194
    title: Comment on the helpers for development
---

# Numbers

- **No nebula has the number 9.** The logo shows the number of the galaxy on screen, and 09 belongs to Home and its
  other three looks.
- Numbers 1 to 8 and 10 are in the vault from the start.
- Numbers from 11 up are brought by ships, one for each ship caught. They arrive in the order of the list in
  `src/nebulaPresets.js`, so that list stays in number order. `viaShip` marks them.

# What a new nebula needs

- One set of colors in `src/nebulaPresets.js`. In `stops`, the first color is the galaxy's center and the last is its
  outer edge.
- One tune in `src/musicProfiles.js`, under the same key: see [music](music.md).

Every galaxy has four looks, because the four color buttons are always on screen. Home has Home, Lava, Ice and Acid.
A nebula has its own colors, and its Lava, Ice and Acid are worked out from them. So are the tunes that go with them.

In the code, Home has the key `nebula`, and Acid has the key `toxic`.

# Opening and clearing

- Seven quick taps on the logo open the vault.
- The **Vault** button stays hidden until a person has found the vault, by those taps or by catching a ship. The app
  remembers a caught ship, and does not remember the taps: after a reload, a person who has caught no ship finds the
  vault again by the taps. **Clear progress** hides the button.
- The **Home** button shows while a nebula is on screen, and stays hidden while Home or one of its other three looks is.
- For 0.9 seconds after the vault opens, a tap beside it does not close it. A person who taps fast is still tapping
  there, and would close the vault they just opened.
- **Clear progress** needs two taps, so that one stray click cannot wipe what a person has collected.

# Ships

- The shape of the ship refers to a spaceship called the Hail Mary: a long white hull, a spin ring, flat fins and a
  glowing drive. The ring carries small pods so that a person can see it turn.
- An invisible ball around the ship takes the click. It is wider than the ship, to be generous.
- A ship flies across the disc of the galaxy, where a person can see it.
- Only a ship in flight can be clicked: see [three.js](../platforms/three-js.md).
- To see one at once, run `npm run dev` and enter `__nebulaShips.spawnNow()` in the browser's console. The built app
  does not have this helper.
