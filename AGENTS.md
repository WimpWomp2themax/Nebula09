# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

NEBULA 09 — an interactive 3D spiral galaxy you can poke, spin, recolor, and blow up. Built with **three.js** and **Vite**. Everything visual and audible (stars, glows, rings, synth notes) is generated in code; there are no image or audio asset files. Don't introduce any.

## Commands

```bash
npm install        # install dependencies
npm run dev        # vite dev server with HMR
npm run build      # build dist/
npm start          # node server.js — serves dist/ on port 4173
npm run serve      # build, then start
npm run build:exe  # Windows exe via @yao-pkg/pkg → release/NEBULA09.exe
npm run build:deb  # Debian package → release/
npm run deploy     # build + push dist/ to gh-pages branch
```

There is no test suite. Verify changes by building and loading the page (`npm run serve`).

## Layout

- `src/main.js` — entry point; wires everything together.
- `src/galaxy.js`, `src/ships.js`, `src/textures.js` — the 3D scene and generated textures.
- `src/audio.js`, `src/musicProfiles.js` — generated synth audio.
- `src/themes.js`, `src/nebulaPresets.js` — recoloring and vault presets.
- `src/updateCheck.js` — GitHub release check on launch.
- `server.js` — dependency-free static server for `dist/` (port 4173, `PORT`/`HOST` env overridable).
- `desktop/` — exe/deb packaging scripts.
- `dist/`, `release/` — build output. Never edit or commit changes to them by hand.

## server.js notes

- It identifies itself via `GET /__nebula09`, which returns the version from `package.json`. Keep this endpoint when touching the server.
- On startup it probes the port: same version already running → print "already live" and exit 0; an older copy (or anything serving this app's `dist/`, matched by the `NEBULA 09` page marker) → SIGTERM it and take the port; anything else → error and exit 1.
- Finding the PID to kill uses Linux `ss`; elsewhere it degrades to a manual message. Keep it dependency-free — no npm packages in the server.

## Conventions

- ESM everywhere (`"type": "module"`), vanilla JavaScript, no TypeScript, no frameworks.
- Keep dependencies minimal; prefer the platform and existing patterns in `src/`.
