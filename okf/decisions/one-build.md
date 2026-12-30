---
type: Decision
title: One build, in one script, for every way of running it
description: Why the built page uses relative addresses, why all of the app is one script, and why the build's size limit is raised.
tags: [build, vite, size]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/vite.config.js#L7
    title: Comment on relative addresses
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/vite.config.js#L11
    title: Comment on the size limit
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/294d87079caa2ef26db39339435bfb7a50e5fe68
    title: The commit that raised the size limit
---

# One build

The same `dist/` works on the website, with `npm start`, in the Windows app and in the Debian package.

The website is not at the root of its address: it is under `/Nebula09/`. The other three are at the root. So the built
page names its files by relative addresses, set by `base` in `vite.config.js`. An address that starts with `/` would
work in three of the four and fail on the website.

# One script

three.js and the app are built into one script. The galaxy needs all of it before it can show its first picture, so
splitting it would only add one more request to wait for.

At version 1.1.7 the script is about 660 kB, and about 167 kB when it is compressed. Vite warns about a script this
big. The warning was expected, so the limit in `vite.config.js` is raised to 700 kB. A new warning means that the
script grew past that.
