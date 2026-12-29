---
name: add-a-control
description: Use when adding, moving, renaming or removing a button, a slider, a panel, a keyboard key, a hint or a setting that the browser remembers. Says which files change together and which places are easy to miss.
---

# Add or change a control

Three files change together: `index.html` has the control and its words, `src/main.js` has what it does, and
`src/style.css` has how it looks. Start from the control most like yours, and keep its `aria-` attributes.

## If the page remembers the choice

1. Give it a name that starts with `nebula09-`, beside the others (`git grep "'nebula09-"`).
2. Read it with `readSaved` in `src/main.js`, and save it inside a `try`. A browser can refuse both, and the control must
   still work for this visit.
3. Do not trust what comes back. An old or strange value must turn into a choice that the control has.
4. **Clear progress**, in `src/main.js`, forgets it and puts the control back to its default.
5. The sentence under that button, in `index.html`, says what it clears. `832758d` added two settings to what the
   button clears and left the sentence as it was.

## If it has a key

- The key works in `src/main.js`, and is written in the line under the buttons (`dock-note` in `index.html`) and under
  *Things to try* in the README.
- See which keys are taken, and what they do while the vault is open.

## If it starts hidden

`hidden` on an element does nothing when its class sets `display`. `src/style.css` has a rule for `.chip[hidden]` and
one for `.update-chip[hidden]`. Give a new class that sets `display` one too, and look at the page to see that the
control is gone.

## If you change its words

Run `git grep` for the old words. The same name can be on the button, in a message, in the README and in `okf/`.

## Look at it

1. `npm run check`.
2. `npm run serve`, and load the page at the width of a computer, a tablet and a phone. The row of buttons wraps on a
   phone, and the hints and the line of keys are not shown there.
3. Use the control with the mouse and with the keyboard. Reload: a remembered choice is still there. Press **Clear
   progress** twice: it is back to the default.
4. If it touches sound, tapping, saved settings or the number of stars, read the page on that in
   `okf/platforms/index.md`.

## Tell the owner

Where the control is, what it does, whether the page remembers it, what **Clear progress** does to it, and which
screens you looked at. Say that you did not try it on a real phone or iPad, if you did not.
