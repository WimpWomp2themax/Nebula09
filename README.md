# NEBULA 09

![NEBULA 09 — an interactive 3D galaxy](preview.jpg)

An interactive 3D spiral galaxy you can poke, spin, recolor, and blow up.

Built with **three.js** and **Vite**. Every star, glow, ring, and synth note is generated in code — there are no images or audio files hiding in here.

## Run it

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
- **Click or tap** the galaxy to fire a gravity wave through the stars and stir nearby nebulas.
- Hit **Supernova** and watch 95,000 stars get thrown into space, then drift back.
- Press **Tour** for a cinematic camera fly-around.
- Switch between **Nebula**, **Lava**, **Ice**, and **Toxic**.
- Turn on **Sound** for a procedural synthwave beat — the core and every nebula pulse on the kick.
- Watch for comets streaking past, glowing ring nebulae, dark dust lanes, and bright star-forming knots. Each nebula is packed with individual gas motes that ripple when a gravity wave passes through.

Keyboard shortcuts: `1`–`4` change theme, `Space` triggers a supernova, `T` starts the tour, `M` toggles sound.

## Under the hood

- `src/galaxy.js` — 95k GPU-billboarded particles, spiral arm generation, shockwave/displacement math in a custom shader, glowing core sprites, accretion rings, and drifting nebula banks.
- `src/textures.js` — procedural star, glow, and seeded wispy nebula textures (no image files).
- `src/main.js` — scene setup, bloom post-processing, camera controls, comets, cinematic tour, pointer interaction, and theme transitions.
- `src/audio.js` — a tiny WebAudio drum machine + synth (kick, snare, hats, bass, arp, pad).
- `src/themes.js` — all four color palettes.

Made for poking. ✦
