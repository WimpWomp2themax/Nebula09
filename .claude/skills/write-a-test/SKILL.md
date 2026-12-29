---
name: write-a-test
description: Use before fixing any bug, and when a change adds something that players or another file rely on. Says when a test is worth writing and when it is not, how to write one, and how to know that it works.
---

# Write a test

## When

- **A bug**: write the test first, and see it fail. Then fix the bug.
- **A promise that someone relies on**, such as "every nebula has a tune".

Write none for how the galaxy looks or how the music sounds: a person loads the page. Write none that repeats what the
code plainly says, such as that a color is the color in the file.

Example: from `04370c7` to `b339c6b`, the tunes had lost their drum patterns and played silence on the website. A test
that asks each tune for its drums would have refused that.

## How

1. Say the promise in one sentence. That sentence is the test's name.
2. Put it in `tests/`, in a file named `<subject>.test.js`. Look at the tests there first, and write yours like them.
   They use what Node has built in (`node:test`, `node:assert`), and need no browser and no package.
3. Run that file alone: `node --test tests/<subject>.test.js`.
4. **See it fail once, for the reason you expect.** For a bug, run it before the fix. For a promise that holds today,
   break the code on purpose, run it, and undo your change by hand. `git diff` must then show only what you meant.
   A test that has never failed may be testing nothing.
5. Fix the bug, see the test pass, then run `npm run check`.

## What a test can load

- Every file in `src/` except `main.js` loads without a browser. What draws or plays still needs one.
- `src/updateCheck.js` reads `__APP_VERSION__` and `__APP_REPO__`, which Vite fills in. Set both on `globalThis`
  before you import it.
- `src/main.js` needs the page. If the bug is there, do not move code to reach it unless the owner agrees. Mend it,
  check it by loading the page, and say that no test holds it.

## Tell the owner

What went wrong, in words about the game. What the test now refuses. That you saw it fail before the fix and pass
after it. If you wrote no test, say so and why.
