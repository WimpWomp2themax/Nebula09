---
type: Overview
title: The four ways NEBULA 09 reaches people
description: "The website, npm start, the Windows app and the Debian package: what makes each one, where its files are published, and how they differ."
tags: [website, windows, debian, release]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/README.md
    title: The README, Windows app and Linux app
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/package.json#L7
    title: The scripts in package.json
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launcher.cjs#L1
    title: Comment at the top of the Windows launcher
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/build-exe.mjs#L1
    title: Comment at the top of the Windows build
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/build-deb.mjs#L1
    title: Comment at the top of the Debian build
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launch.py#L79
    title: Comment on what the Debian launcher prints
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/server.js#L83
    title: Comment on unknown addresses
---

All four give people the same built folder, `dist/`: see [one build, in one script](../decisions/one-build.md).

| Way | What a person gets | What makes it | Where it is published |
|---|---|---|---|
| Website | https://wimpwomp2themax.github.io/Nebula09/ | `npm run deploy` | the branch `gh-pages`, which GitHub Pages serves |
| `npm start` | the page, served from a copy of the source | `server.js` | nowhere: it runs on the person's computer |
| Windows app | `NEBULA09.exe`, one file | `desktop/build-exe.mjs` packs `desktop/launcher.cjs` | the GitHub release |
| Debian package | `nebula09_<version>_all.deb` | `desktop/build-deb.mjs` packs `desktop/launch.py` | the GitHub release |

# Who can open the page

- `npm start` answers every device on the same network. `HOST` and `PORT` change that.
- The two apps answer only the computer they run on, unless they are started with `--lan`.
- The reason for this difference is not written down.

# When port 4173 is taken

- The two apps try the next 20 ports. The Windows app does not when `PORT` is set.
- `npm start` may stop the program that holds the port: see
  [how npm start treats its port](../decisions/npm-start-port.md).

# The Windows app

- The whole built page is inside the one file, so that there are no loose files to lose.
- It is not code-signed, so Windows shows a warning the first time. Why it is not signed is not written down.
- `npm run build:exe` builds `dist/` first, unless it is given `--skip-build`.

# The Debian package

- It installs under `/opt/nebula09`, and adds the command `nebula09` and an entry in the app menu.
- It needs `python3` and `xdg-utils` on the person's computer. Building it needs the program `dpkg-deb`.
- `npm run build:deb` does **not** build `dist/`. It packs the `dist/` that is there, so an old `dist/` becomes an old
  app under a new version number.
- It prints nothing for each request, to keep the terminal quiet. `NEBULA09_VERBOSE=1` makes it print them.

# Addresses the app does not have

The app has one page. `npm start` answers an unknown address with that page. The two apps do too, except when the
address ends in a file name with a dot: then they answer "not found".
