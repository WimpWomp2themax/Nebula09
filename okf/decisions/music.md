---
type: Decision
title: "Music: how a tune is written, and choices in the sound"
description: What the numbers in a tune mean, the mistake that once silenced the tunes, and why some sounds are as they are.
tags: [music, sound, tunes]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/musicProfiles.js#L1
    title: Comment at the top of the tunes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/musicProfiles.js#L70
    title: Comment on the lead melody
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/musicProfiles.js#L386
    title: Comment on the remixes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/musicProfiles.js#L409
    title: Comment on defining a tune once
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/b339c6b8ae66c36430d4b84c11b05221a132af91
    title: The commit that repaired the silent tunes
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L66
    title: Comment on changing the tune
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L195
    title: Comment on the dip with each kick
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L342
    title: Comment on pokes and the beat
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L411
    title: Comment on the kick drum
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L643
    title: Comment on the lead
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/audio.js#L695
    title: Comment on the sound of a click
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/0c48d0dfdad5ef2bba03086757a8e41ce6214404
    title: The commit that tuned the mix for small speakers
---

No test plays the music. After a change to it, load the page, turn on **Sound** and listen.

# How a tune is written

Each look of Home, and each nebula, has a tune in `src/musicProfiles.js`. A nebula also has three remixes, for its
Lava, Ice and Acid looks, all worked out from its tune by the same recipe.

- `root` is a MIDI note number.
- `progression` lists the chords. Each is a distance from the root in semitones, and `M` for major or `m` for minor.
- In a melody, `tone` picks a note of the chord that is playing, and `octave: 2` plays it one octave higher.
- The melody has four bars. They play in the second half of each loop of eight bars.
- A key that has no tune plays Home's tune, and the page does not say so.

# Define each tune once

`defineProfile()` turns the names in a tune (its drums, its bass, its melody) into what plays. If it runs on a tune
that has already been through it, it no longer finds the names, and the tune is silent. This happened in December 2026:
every tune but the remixes of the nebulas was silent until the repair. So a remix is made from the finished tune, and
the finished tune does not go through `defineProfile()` again.

# Choices in the sound

| What | Why |
|---|---|
| The kick drum starts with a short click | It gives the kick some snap on small speakers. |
| The lead has a slow vibrato | It sounds sung, and not like a beep. |
| Everything but the drums gets quieter for a moment at each kick | The rest of the music rises and falls with the beat. |
| A new galaxy starts its tune at the first bar | The change is clean, while the last sounds of the old tune fade out. |

Two more choices have no reason written down. A poke sounds smooth at the outer edge of the galaxy, and brighter and
buzzing toward its center. After a poke, the beat gets extra hi-hats for a while.

How sound starts on an iPhone or an iPad has [its own page](../platforms/iphone-and-ipad-sound.md).
