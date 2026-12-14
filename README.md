# NEBULA 09

![NEBULA 09 — an interactive 3D galaxy](preview.jpg)

An interactive 3D spiral galaxy you can poke, spin, recolor, and blow up.

**[Play it live →](https://wimpwomp2themax.github.io/Nebula09/)**

Built with **three.js** and **Vite**. Every star, glow, ring, and synth note is generated in code — there are no images or audio files hiding in here.

## Windows app

Download **[NEBULA09.exe](https://github.com/WimpWomp2themax/Nebula09/releases/latest/download/NEBULA09.exe)** and double-click it. The galaxy opens in your browser in a moment — no install, no Node, no terminal.

- Keep the small black window open while you play; close it to stop the app.
- If Windows says “Windows protected your PC”, click **More info → Run anyway**. The app isn’t code-signed, so SmartScreen always asks the first time.
- It serves itself at <http://localhost:4173>. Launch it with `--lan` to open it to other devices on the same Wi-Fi.
- On launch it checks GitHub for a newer release and tells you if one is out.

Build the executable yourself with `npm run build:exe` — it lands in `release/NEBULA09.exe`.

## Linux app (Debian / Ubuntu)

Download **[nebula09_1.1.7_all.deb](https://github.com/WimpWomp2themax/Nebula09/releases/latest/download/nebula09_1.1.7_all.deb)** and install it:

```bash
sudo apt install ./nebula09_1.1.7_all.deb
```

Then open **NEBULA 09** from your app menu, or run `nebula09` in a terminal.

- It serves itself at <http://localhost:4173>; keep the terminal window open while you play.
- On launch it checks GitHub for a newer release and tells you if one is out.
- Use `nebula09 --lan` to let an iPad or phone on the same Wi-Fi connect.
- Build the package yourself with `npm run build:deb` — it lands in `release/`.

## Run it from source

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually <http://localhost:5173>).

To make a production build and serve it:

```bash
npm run serve
```

That builds the app and serves it at <http://localhost:4173> (also reachable from your phone on the same Wi-Fi via the network address it prints).

Set a different port with `PORT=8080 npm start`.

For development with instant reload:

```bash
npm run dev
```

## Things to try

- **Drag** to orbit, **scroll / pinch** to zoom.
- **Click or tap** the galaxy to fire a gravity wave through the stars and stir nearby nebulas. The ripple takes the color of the nearest nebula — orange by orange gas, blue by blue gas, a donut nebula’s own color on its ring, and white at the galactic core.
- Hit **Supernova** and watch 95,000 stars get thrown into space, then drift back.
- Press **Tour** for a cinematic camera fly-around.
- Switch between **Home**, **Sunny**, **Frosty**, and **Zesty**.
- Turn on **Sound** for a different procedural track in every nebula — 24 scores with their own tempo, chords, drums, bass, arpeggios and lead synths. Pokes play pitched sparks and energize the groove, with a brighter, saw-heavy zap near the galactic center; supernovas add a huge musical impact, and the core and nebulas pulse on the kick.
- Watch for comets streaking past, glowing ring nebulae, dark dust lanes, and bright star-forming knots. Each nebula is packed with individual gas motes that ripple when a gravity wave passes through.
- **Catch a spaceship.** Every so often a long white cruiser with a spin ring cruises past the galaxy. Click it before it flies off — it boosts away with a sparkle burst and a hello chime, and delivers a brand-new nebula to the vault (eleven to collect, from Bubble Bath 11 to Boomerang Buddy 21).
- **Tap the spiral logo seven times** to unlock the Nebula Vault — twenty friendly nebulas: nine from the start (Orion’s Welcome 1, Rosy Hello 2, Golden Giggles 3, Bluebird Lullaby 4, Amber Embrace 5, Soaring High Five 6, Violet Vacation 7, Emerald Wishes 8, and Sisterly Starlight 10) plus the eleven the spaceships deliver. Your collection is remembered between visits, and a counter tracks how many you have. Picking one changes the number in the logo to match; the normal Home, Sunny, Frosty and Zesty themes stay at **NEBULA 09**. Exit with the **Exit** button (top or bottom), press **Esc**, or click outside — and rapid taps on the logo won't slam it shut.

Keyboard shortcuts: `1`–`4` change theme, `Space` triggers a supernova, `T` starts the tour, `M` toggles sound.

## Under the hood

- `src/galaxy.js` — 95k GPU-billboarded particles, spiral arm generation, shockwave/displacement math in a custom shader, glowing core sprites, accretion rings, and drifting nebula banks.
- `src/textures.js` — procedural star, glow, and seeded wispy nebula textures (no image files).
- `src/main.js` — scene setup, bloom post-processing, camera controls, comets, cinematic tour, pointer interaction, and theme transitions.
- `src/ships.js` — the visitor ships that cruise past the galaxy: long white hulls with a spin ring, radiator fins and a glowing drive; catch one and it delivers a new vault nebula.
- `src/audio.js` — the reactive procedural synth engine: drums, sidechained pads, bass, arp, lead, poke notes, supernova impacts, ping-pong delay and a generated reverb impulse.
- `src/musicProfiles.js` — the 24 musical identities: tempo, chord progressions, drum patterns, bass figures, arpeggios, lead motifs and oscillator choices for every normal theme and vault nebula.
- `src/themes.js` — all four color palettes.
- `src/nebulaPresets.js` — the twenty secret Nebula Vault palettes: nine available from the start, eleven delivered by the ships.
- `desktop/launcher.cjs` — the tiny local server inside the Windows app; it serves the built game from memory and opens the browser.
- `desktop/build-exe.mjs` — bundles `dist/` and the launcher into one `NEBULA09.exe`, then stamps the galaxy icon.
- `desktop/launch.py` — the Linux launcher; serves the installed game and opens the default browser.
- `desktop/build-deb.mjs` — assembles the `.deb`, desktop entry, icon, and `nebula09` command.
- `src/updateCheck.js` — quietly asks GitHub for a newer release and shows a download nudge when one exists; the desktop launchers do the same in the terminal.

Made for poking. ✦
