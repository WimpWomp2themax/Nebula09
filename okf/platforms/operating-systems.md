---
type: Platform Fact
title: What differs between Linux, a Mac and Windows
description: Where npm start can find the program on its port, and what happens when a computer cannot open a browser.
tags: [linux, mac, windows, port, browser]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/server.js#L93
    title: Comment on finding the program that holds the port
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/AGENTS.md#L39
    title: server.js notes, in AGENTS.md
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launcher.cjs#L222
    title: Comment on computers with no way to open a browser
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launcher.cjs#L226
    title: Comment on a browser that cannot be opened
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launch.py#L166
    title: The Debian launcher's last way to open a browser
---

# Finding the program on a port

`npm start` finds the program that holds its port with `ss`, which only Linux has. Without `ss` it never stops another
program. On a Mac, as tried at version 1.1.7:

- when a different version of NEBULA 09 holds the port, `npm start` says that it cannot find the process, asks the
  person to stop it by hand, and ends;
- when any other program holds the port, `npm start` says so, as it does on Linux but without the number of the
  process, and ends. Another port avoids it: `PORT=8080 npm start`. Port 5000 is no good example there: a Mac can hold
  it itself.

What it does on Linux is in [how npm start treats its port](../decisions/npm-start-port.md).

# Opening the browser

The two apps open the page in the person's default browser. Some computers have no program that does this. The app then
goes on without an error, because it also prints the address, and the person can open that.
