---
name: update-the-website
description: Use when the owner asks to deploy, publish or update the website (GitHub Pages), or to put a change live for players. Covers what to check first, when to ask, and how to see that the site changed. For a new version to download, use make-a-release.
---

# Update the website

The website is https://wimpwomp2themax.github.io/Nebula09/ . Players see a deploy within minutes.
A deploy needs no new version number and no release.

## Before you ask

1. `git status` shows nothing uncommitted. `npm run deploy` publishes the files in this folder, committed or not.
2. `git fetch`, then `git log origin/main..HEAD` and `git log HEAD..origin/main` both show nothing: what goes live is
   what is on `main`. If commits are not pushed, ask the owner before you push them.
3. `npm run check` passes.
4. `npm run serve`, load http://localhost:4173, and look at what changed.
5. If anything about the sound changed, ask the owner to turn the sound on and listen here first.

## Ask

**Stop here.** Tell the owner what players will see that is new, and what you could not try. Ask whether to put it on
the website now. Go on only after a yes to this question.

## Deploy

```bash
npm run deploy
```

It builds the page and pushes the build to the branch `gh-pages` of `origin`. GitHub then puts it on the site: a run
named *pages build and deployment*, which has taken between half a minute and about three minutes. See whether it has
finished:

```bash
gh run list --branch gh-pages --limit 1
```

## Check that the site changed

The page names its script and its styles after what is in them, so the same page means the same build. This prints
nothing when the site holds the build in `dist/`:

```bash
curl -s https://wimpwomp2themax.github.io/Nebula09/ | diff - dist/index.html
```

If it prints a difference after the run has finished, wait a minute and try again. Then load the site and look at the
change there too.

If the site is broken, tell the owner at once and say what you propose. A second deploy needs a second yes.

## Tell the owner

- The address, and that a page already open must be reloaded.
- What is new, in words about the game, and how to see it.
- What you checked on the site itself, and what you could not try.
- That the Windows app and the Debian package have not changed: they change only with a release.
