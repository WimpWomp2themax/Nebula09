---
type: Platform Fact
title: "What browsers do: saved settings, and hidden tabs"
description: What the app saves in the browser, what happens when the browser refuses, and what a hidden tab does to time.
tags: [browser, storage, private mode, tabs]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L51
    title: Comment on the saved number of stars
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L565
    title: Comment on what is saved for the vault
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L576
    title: Comment on a broken saved list
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L600
    title: Comment on private mode, for the vault
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L708
    title: Comment on private mode, for the stars
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L795
    title: Comment on private mode, for clearing
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L1197
    title: Comment on a tab that shows again
---

# Saved settings

The app saves four things in the browser's `localStorage`: the nebulas that ships brought, the number of stars, how
often ships come, and whether the hints show. They exist only in that browser, on that device.

- **The names they are saved under start with `nebula09-`.** If one of those names changes, everybody loses what was
  saved under the old one.
- **A browser in private mode, or one whose storage is full, may refuse to save.** The app goes on, and the choice lasts
  until the page closes.
- **A saved value is not trusted.** The number of stars is brought into the range of the slider, and a broken list of
  nebulas starts a new collection.
- **A browser may also refuse to let the page read what is saved**, and then even asking for `localStorage` is an error.
  The app starts as on a first visit, and every setting still works until the page closes.

# Hidden tabs

A browser stops drawing a tab that is hidden. When the tab shows again, the app sets its clock again, so that the
galaxy does not jump ahead by all the time it was away.
