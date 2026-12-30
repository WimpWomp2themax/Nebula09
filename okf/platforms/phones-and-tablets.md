---
type: Platform Fact
title: Phones and tablets get a lighter galaxy
description: How the app knows a tablet from a computer, and what it makes smaller there.
tags: [ipad, tablet, phone, speed]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/main.js#L42
    title: Comment on how a tablet is found
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/galaxy.js#L345
    title: Comment on fewer clouds
  - resource: https://github.com/WimpWomp2themax/Nebula09/commit/3360ad96e8ed8198c217619c8412b5657909ac78
    title: The commit that gave tablets the lighter galaxy
---

# How a tablet is found

An iPad and other tablets have a screen as wide as a computer's. An iPad also gives the page the browser name of a
desktop computer. But its graphics chip is in the class of a phone's.

So neither the width nor the name of the browser is enough. The app looks for a touch screen whose main pointer is
coarse, which means a finger. A computer with a touch screen still has a mouse, which is a fine pointer, so it is
treated as a computer. A narrow screen counts as a phone, and so does a narrow window on a computer.

# What is lighter

- 42,000 stars at first, and not 95,000. The person can choose another number in **Settings**.
- Fewer stars in the background, and one ship at a time, not two.
- The camera starts farther away. The reason is not written down.

The number of large clouds follows the number of stars, not the device. With fewer than 60,000 stars, a computer gets
fewer clouds too.
