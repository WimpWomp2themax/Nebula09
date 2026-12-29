---
name: okf
description: Use when looking up why something in NEBULA 09 is as it is, or what a phone, a browser or a library does, and when there is a fact, a decision or a reason to write down in okf/. Says how to find a page, what belongs on one, and how to add one.
---

# Read and write the knowledge pages

`okf/` holds what is true about NEBULA 09, why, and where to look. The pages follow the
[Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf).

## Read

Open `okf/index.md`, then the `index.md` of one area, then only the page you need. Each line there says what its page
answers. If a page and the code disagree, the code is what players get: tell the owner, and correct the page.

## What belongs on a page

- What the owner decided, and why, when they said why.
- What a phone, a browser or a library does that the code has to work around.
- What is true of the whole app and cannot be seen in one file, such as the ways it reaches players.

What does not: how the code works, a list of files, a count or a list that the app shows itself, steps to follow
(those go in a skill), and rules for agents (read `.claude/skills/guidance/SKILL.md`).

If the owner did not give a reason and the repository does not show one, write that the reason is not written down, or
ask.

## Add or change a page

1. Look for a page on the subject first. Add to it if there is one: one subject has one page.
2. Start the page with a header like the ones beside it:

   ```yaml
   ---
   type: Decision
   title: One short line
   description: One sentence that says what the page answers.
   tags: [vault, ships]
   status: draft
   generated: { by: <agent>/<model>, at: <date and time, such as 2026-01-31T09:00:00Z> }
   ---
   ```

   - `type` is one that the pages already use: `git grep -h '^type:' okf | sort -u`.
   - Put a title or a description that has a colon in quotation marks.
   - `status` is `draft` until the owner has read the page and says that it is right. Then it is `stable`.
   - Add `sources` when the page comes from somewhere: a commit, a file at a commit, a web page.
3. Keep it short. Name a file where the reader should look, and do not walk through a function.
4. Add its line to the area's `index.md`, saying what the page answers. A new area also needs a line in
   `okf/index.md`.
5. When a change makes a page untrue, correct the page in the same change.
6. Run `npm run check`.

## Tell the owner

What you wrote down, in one sentence, and on which page. If you were not sure of something, ask about it. Say that the
page is a draft until they have read it.
