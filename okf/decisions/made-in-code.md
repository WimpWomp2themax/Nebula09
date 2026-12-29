---
type: Decision
title: Everything seen and heard is made in code
description: NEBULA 09 has no image files and no audio files. Which files are the exceptions, and why.
tags: [images, audio, files]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/README.md
    title: The README
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/AGENTS.md#L7
    title: What this is, in AGENTS.md
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/musicProfiles.js#L1
    title: Comment at the top of the tunes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L1
    title: Comment at the top of the sound code
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L210
    title: Comment on the reverb
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/make-icon.cjs#L1
    title: Comments in the icon script
---

Every star, cloud, ring, ship, sound and tune is made by the code while the page runs. The repository holds no image
and no audio file for them, and none is to be added.

The reason is not written down. The README tells players about it, so a file added later would make the README untrue.

# What this means

- **Music.** The tunes are written as notes. That is what lets one sound engine play different tunes with no audio
  file: see [music](music.md). The echo and the reverb are made in code too.
- **Pictures.** Clouds, glows and stars are painted when the page starts: see [the picture](picture.md).
- **The icon** of the two apps is drawn by `desktop/make-icon.cjs` when they are built, with nothing but Node. Its
  corners are rounded so that it sits well on any background. Git ignores the files it makes. In an `.ico`
  file, a width or a height written as 0 means 256.

# The exceptions

- `preview.jpg` is the picture at the top of the README. The app does not use it.
- `public/favicon.svg` is the small icon in the browser's tab.
- The two fonts come from packages, and are built into `dist/`.
