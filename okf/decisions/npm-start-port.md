---
type: Decision
title: How npm start treats its port
description: server.js uses no packages, answers /__nebula09 with its version, and replaces another copy of NEBULA 09 on its port.
tags: [server, port]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/AGENTS.md#L35
    title: server.js notes, in AGENTS.md
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/server.js#L93
    title: Comment on finding the program that holds the port
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/server.js#L103
    title: Comment on what holds the port
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/server.js#L109
    title: Comment on copies older than the endpoint
---

# What was decided

- **No packages.** `server.js` uses only what Node has built in. The reason is not written down.
- **`/__nebula09` answers with the version.** The next copy that starts asks this address, to learn whether NEBULA 09
  already holds the port, and which version. Keep it.
- **Another copy is replaced.** Why a new copy takes the place of the running one, and does not take the next port as
  the two apps do, is not written down.

# What happens when the port is taken

| What holds the port | What `npm start` does |
|---|---|
| another `npm start`, the same version | says that it is already live, and stops. The page then comes from the folder of that copy |
| another `npm start` of any other version, or one of the two apps | stops that copy and takes the port |
| a program that answers every address with a page, `/__nebula09` too | takes it for an older NEBULA 09, stops it and takes the port |
| any other program | leaves it alone, and stops |

"Any other version" includes a newer one: the server checks only whether the two versions are the same.

Any successful answer to `/__nebula09` that is not the same version counts as another copy. The Windows app, the Debian
package and copies from before the address existed answer it with their page, so they count. So does a program that has nothing
to do with NEBULA 09 and answers every address with a page.

If nothing useful comes from that address, the words `NEBULA 09` in the page at `/` mark another copy. Keep those words
in `index.html`.

Stopping the other copy works only on Linux: see [operating systems](../platforms/operating-systems.md).
