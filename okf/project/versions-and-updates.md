---
type: Reference
title: The version number, and how people hear of a new release
description: Where the version is written, what carries it into each way of running the app, and when the update message shows.
tags: [version, release, updates]
status: draft
generated:
  by: claude-code/claude-opus-5-6
  at: 2026-12-29T20:20:00Z
sources:
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/src/updateCheck.js#L1
    title: Comment at the top of the update check
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launcher.cjs#L17
    title: Comments on the version stamp of the Windows app
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launcher.cjs#L81
    title: Comment on the Windows app's update check
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launch.py#L25
    title: Comment on the version stamp of the Debian package
  - resource: https://github.com/WimpWomp2themax/Nebula09/blob/16addbc61f576579a8f0d2303f2c537165207c7f/desktop/launch.py#L177
    title: The Debian launcher's update check
---

# Where the version is

`package.json` holds the version, and `package-lock.json` repeats it. Every build copies it from `package.json` into
the page, the Windows app or the Debian package, and `npm start` reads it there.

The name of the Debian file holds the version, so a link to that file works only while the newest release is that
version. The Windows file has the same name in every release.

The launchers in `desktop/` get their version when they are packed. Neither one starts straight from the source: the
Windows one needs a file that `npm run build:exe` makes, and the Debian one does not find the page.

# When people hear of a new release

- The page, the Windows app and the Debian package each ask GitHub for the newest release when they start. They show
  a message only when its version is higher than their own.
- Any failure counts as "no update" and shows nothing: no network, or a refusal from GitHub because of too many
  requests. A check that is broken looks the same as a check that finds nothing.
- The page compares with the version it was built with. So when a release is newer than the website, everybody who
  opens the website sees the message until the website is deployed again.
- `NEBULA09_NO_UPDATE_CHECK=1` turns the check off in the two apps. It does not change the page.
