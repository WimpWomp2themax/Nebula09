---
type: Decision
title: What the picture is meant to show, and the color a click takes
description: What each part of the galaxy is there for, and which color the ripple of a click has.
tags: [galaxy, clouds, color, click]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/textures.js#L66
    title: Comment on the cloud pictures
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/textures.js#L150
    title: Comment on the ring pictures
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/textures.js#L170
    title: Comment on the ring's smooth band
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L343
    title: Comment on the layers of cloud
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L467
    title: Comment on the dust lanes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L96
    title: Shader comment on how motes drift
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L619
    title: Comment on the motes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L643
    title: Comment on the share of motes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L15
    title: Comment on the light
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L984
    title: Comment on the color of a click
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L996
    title: Comment on clicks inside a ring
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L1022
    title: Comment on clicks between clouds
---

No test covers the picture. After a change to it, build the app, load the page and look.

# What each part is there for

- **Clouds** are painted from several different seeds, so that they look layered and irregular, and not like perfect
  circles. They lie at several distances, to make the sky richer: large ones close in, more around the disc, and faint
  ones far away.
- **Ring nebulas** are hollow, so that they look like rings and not like more clouds. A continuous band under the puffs
  keeps each ring smooth.
- **Dust lanes** are almost black. They dim what is behind them, which gives the disc the uneven look of a real
  galaxy. All the other clouds add light.
- **Motes** are the points of gas inside the clouds. The gravity wave moves them as it moves the stars, so a poke
  ripples through a cloud and does not slide the whole cloud. Each mote also drifts by itself, so that the gas does not
  move like one stiff sheet.
- **The large clouds** get more than their share of motes, so that they sparkle as much as they glow.
- **The light in the scene** is there for the ships, so that they look like solid metal.

# The color a click takes

The ripple has the color of the nebula that was clicked:

1. In the middle of the galaxy it is white, and takes no color from a cloud.
2. Inside a ring nebula it is always the ring's own color, even when a fainter cloud lies across the ring. The rings
   are meant to stand out.
3. Anywhere else it is the color of the cloud whose glow is nearest to the click, measured to the edge of the cloud
   and not to its middle. Measured to the middle, a small cloud could win over a large one whose glow
   covers the click.
