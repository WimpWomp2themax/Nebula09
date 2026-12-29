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

Download the `.deb` file from the **[newest release](https://github.com/WimpWomp2themax/Nebula09/releases/latest)**, then install it from the folder you saved it in:

```bash
sudo apt install ./nebula09_*_all.deb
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

Then open the URL Vite prints (usually <http://localhost:5173>). The page reloads when you save a change.

To make a production build and serve it:

```bash
npm run serve
```

That builds the app and serves it at <http://localhost:4173> (also reachable from your phone on the same Wi-Fi via the network address it prints).

Set a different port with `PORT=8080 npm start`.

## Things to try

- **Drag** to orbit, **scroll / pinch** to zoom.
- **Click or tap** the galaxy to fire a gravity wave through the stars and stir nearby nebulas. The ripple takes the color of the nearest nebula — orange by orange gas, blue by blue gas, a donut nebula’s own color on its ring, and white at the galactic core.
- Hit **Supernova** and watch every star get thrown into space, then drift back.
- Press **Tour** for a cinematic camera fly-around.
- Switch between **Home**, **Lava**, **Ice**, and **Acid**.
- Turn on **Sound** for a different procedural track in every nebula, each with its own tempo, chords, drums, bass, arpeggios and lead synths. Pokes play pitched sparks and energize the groove, with a brighter, saw-heavy zap near the galactic center; supernovas add a huge musical impact, and the core and nebulas pulse on the kick.
- Watch for comets streaking past, glowing ring nebulae, dark dust lanes, and bright star-forming knots. Each nebula is packed with individual gas motes that ripple when a gravity wave passes through.
- **Catch a spaceship.** Every so often a long white cruiser with a spin ring cruises past the galaxy. Click it before it flies off — it boosts away with a sparkle burst and a hello chime, and delivers a brand-new nebula to the vault.
- **Tap the spiral logo seven times** to unlock the Nebula Vault. Some friendly nebulas are there from the start, and the spaceships deliver the rest. Your collection is remembered between visits, and a counter tracks how many you have. Picking one changes the number in the logo to match; the normal Home, Lava, Ice and Acid themes stay at **NEBULA 09**. Exit with the **Exit** button (top or bottom), press **Esc**, or click outside — and rapid taps on the logo won't slam it shut.

Keyboard shortcuts: `1`–`4` change theme, `Space` triggers a supernova, `T` starts the tour, `M` toggles sound.

Made for poking. ✦
