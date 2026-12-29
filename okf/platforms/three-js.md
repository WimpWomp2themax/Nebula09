---
type: Platform Fact
title: What three.js does that is easy to miss
description: three.js reports clicks on hidden objects, and its lights do not touch the galaxy.
tags: [three.js, clicks, light]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L248
    title: Comment on clicks on hidden ships
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/2d1327a227c6d8bf51cb83e660c4a88914647c44
    title: The commit that repaired those clicks
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/ships.js#L15
    title: Comment on the light
---

- **A click finds hidden objects too.** When three.js looks for what is under the pointer, it tests every object that it
  is given, whether that object shows or not. A ship that has flown away is hidden but still exists. So the app gives
  three.js only the ships in flight. Do the same for anything else that a person can click and that is sometimes hidden.
- **The lights touch only the ships.** Everything else in the scene (the stars, the clouds, the rings) is drawn in a
  way that takes no light. Changing a light changes the ships and nothing else.
