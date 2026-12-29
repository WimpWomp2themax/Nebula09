---
type: Overview
title: What NEBULA 09 is
description: What the app does, what it is built with, and what it does without.
tags: [overview]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/README.md
    title: The README
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/AGENTS.md#L7
    title: What this is, in AGENTS.md
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/AGENTS.md#L41
    title: Conventions, in AGENTS.md
---

NEBULA 09 is one web page that shows a spiral galaxy in 3D. A person turns it, zooms in, clicks it to send a gravity
wave through the stars, changes its colors, throws all the stars outward with **Supernova**, and turns on music that
the page makes while it plays. Hidden in it is a vault of other galaxies to collect: see
[the nebula vault](../decisions/vault.md).

# What it is built with

- three.js draws the 3D scene, the browser's own audio plays the music, and Vite builds the page.
- The code is plain JavaScript modules, with no TypeScript and no framework, and as few packages as possible. The
  reason for these three is not written down.
- Everything seen and heard is [made in code](../decisions/made-in-code.md).

# What it does without

There are no accounts, no database, and no program on a server that the app needs. What a person collects or sets is
[saved in their own browser](../platforms/browsers.md). The page uses one other website: it asks GitHub
[whether a newer release exists](versions-and-updates.md).

# Words used here

| Word | What it means |
|---|---|
| Home | The first galaxy, the one numbered 09. |
| Poke | A click or a tap on the galaxy. |
| Gravity wave | The ring that a poke sends through the stars and the gas. |
| Nebula | In the vault: a whole galaxy with its own colors, number and tune. In the picture: one cloud of gas. |
| Look | One of the four color sets that every galaxy has. |
| Ship | The white spaceship that flies past and, when clicked, brings a nebula to the vault. |
| Mote | One small point of gas inside a cloud. |
