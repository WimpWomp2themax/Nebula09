# AGENTS.md

How coding agents work in this repository.

## What NEBULA 09 is

A 3D galaxy that a player spins, pokes, recolors and blows up. It is one web page: three.js draws it, the browser's
own audio plays the music, and Vite builds it. Code makes everything a player sees and hears. One build reaches
players four ways: the website, `npm start`, the Windows app and the Debian package.

`src/main.js` puts the page together, and the other files in `src/` are named for what they hold. `desktop/` makes
the Windows app and the Debian package. `server.js` is what `npm start` runs.

## Rules for every session

- **Ask the owner before anything that publishes**: a push to `main`, a tag, a release, a deploy. A yes covers only
  what you asked about.
- Make one small change at a time. If you find something else that is wrong, tell the owner and leave it alone.
- Never invent a reason or a piece of history. If the repository does not say why, say that it is not written down.
- Write no comment that says what the code does: choose a name that says it. Three kinds of comment stay: a line that
  names a section of a long file, a `/* glsl */` mark, and a short reason inside a `catch` that ignores an error.
  Any other reason goes on a page in `okf/`.
- Write no document that says how the code works. A document says what is true, why, and where to look.

## Commands

```bash
npm install        # get the packages
npm run dev        # the page at http://localhost:5173, reloaded at each change
npm run check      # everything GitHub checks: lint, the repository's rules, tests, build
npm test           # the tests alone
npm run lint       # the linter alone
npm run serve      # build the page, then serve it at http://localhost:4173
npm start          # serve the last build
npm run build:exe  # the Windows app, in release/
npm run build:deb  # the Debian package, in release/ (packs the last build)
npm run deploy     # PUBLISHES: builds, and puts the build on the website
```

## Before you say a change is done

1. Run `npm run check`, and do what it says.
2. Read `git status` and `git diff`. Take out anything you added only to try something.
3. Run `npm run serve`, load the page and look at what you changed, at the width of a computer and of a phone. Read
   the browser's console. No test covers how the galaxy looks or how the music sounds. If the command says that
   NEBULA 09 is already live, that page can come from another folder: run `PORT=8080 npm start` and load the address
   it prints.
4. Tell the owner, in words about the game and not about the code: what changed, how to see it (which button, which
   nebula), and what you could not try, such as the sound, a phone, an iPad or the Windows app.

## Mistakes made here before

- **The website went silent** (`04370c7`, mended in `b339c6b`). A change to the tunes was deployed, and every tune but
  the remixes of the nebulas played silence until the fix. After a change to the sound, ask the owner to turn it on
  and listen before the change goes on the website.
- **A new name left the old one behind** (`91b8349`). The themes got new names in four files, and the README kept the
  old ones. Before you say that a new name is in place, run `git grep` for the old one.
- **The version went up with no release** (`bc620e7`). The README's download link then led nowhere. Change the
  version only as a step of the release skill.
- **Things made for a trial were committed** (a test hook in `d6ee5cf`, a compiled Python file in `3a4a660`). Step 2
  above finds them.

## What to read first

Open the file for your kind of work before you start. Each one is short.

| Your work | Read |
|---|---|
| Add, rename or recolor a nebula, a theme or a tune | `.claude/skills/add-a-nebula/SKILL.md` |
| Add or change a button, a slider, a panel, a key or a saved setting | `.claude/skills/add-a-control/SKILL.md` |
| Fix a bug, or write a test | `.claude/skills/write-a-test/SKILL.md` |
| Put changes on the website | `.claude/skills/update-the-website/SKILL.md` |
| Give players a new version to download | `.claude/skills/make-a-release/SKILL.md` |
| The owner corrected you, or a rule needs a home | `.claude/skills/guidance/SKILL.md` |
| Write down a fact, a decision or a reason | `.claude/skills/okf/SKILL.md` |
| Find out what is true and why | `okf/index.md`, then one area's `index.md`, then one page |
| Anything about phones, tablets, browsers or sound on them | `okf/platforms/index.md` |
| Something looks odd, and you are about to change it | `okf/decisions/index.md` |
| What NEBULA 09 is, and how it reaches players | `okf/project/index.md` |
