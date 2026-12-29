---
type: Platform Fact
title: Sound on an iPhone or an iPad
description: The silent switch, older versions that keep the sound locked, and why the steps that start the sound stay inside the tap.
tags: [iphone, ipad, safari, sound]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L119
    title: Comment on the silent switch
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L133
    title: Comment on a tap that does not count
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L159
    title: Comment on versions that do not have the setting
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L163
    title: Comment on the silent sound
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/b60429be03f0230d2b74f695edadd5167028c376
    title: The commit that repaired sound on the iPad
---

| What the device does | What NEBULA 09 does |
|---|---|
| The Ring/Silent switch mutes a web page's sound, because a page gets an "ambient" audio session. | It asks for a "playback" session, which the switch does not mute. This works from iOS 16.4. |
| An older version has no such session, or refuses the request. | It goes on without it. There the switch still mutes the music. |
| An older version keeps the sound locked, even after the page asks it to resume. | It starts a silent sound, one sample long, inside the tap. That unlocks the sound. |
| An older Safari may not count the tap as a reason to unlock. | It ignores the error and goes on. |

All of this happens inside the tap on the **Sound** button, before anything that waits. Keep it there: a step that runs
later may no longer count as part of the tap.

This can be tried only on a real iPhone or iPad. After a change to how the sound starts, say so if none was at hand.
