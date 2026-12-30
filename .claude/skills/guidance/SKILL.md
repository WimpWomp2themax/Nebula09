---
name: guidance
description: Use when the owner corrects an agent, says "always" or "never", or asks to change how agents work here, and before editing AGENTS.md or anything under .claude/skills/. Says where a rule goes so that the same mistake does not come back.
---

# Give a rule its home

## Where it goes

Try these in order, and stop at the first that works:

1. **Change the code**, so that the mistake cannot be made. The README held the version in its download link, and the
   link broke. The README now links to the newest release, so there is no version in it to get wrong.
2. **Add a check** to `tools/check.mjs`, or a test, so that the mistake is refused. Its message says what to do instead,
   in words that an agent can act on.
3. **Write it in a skill**, when it needs judgment and matters for one kind of work.
4. **Add one line to `AGENTS.md`**, last, because every session reads all of it.

A rule has one home. When a check holds it, delete the sentence that said it.

Steps 1 and 2 change code. If the owner did not ask for that, say what you propose and ask.

A fact or a reason is not a rule. It goes on a page in `okf/`: read `.claude/skills/okf/SKILL.md`.

## AGENTS.md

- It holds only what every session needs and no check can hold. Before you add a line, look for one that can go.
- A past mistake is written there only if it happened. Give the commit, and what to do instead.

## Skills

- One skill is for one kind of work that comes back. `git log --stat` shows which files change together, again and
  again. Work that came once gets no skill.
- Keep it near 60 lines. The `description` in its header says when to use it, because an agent sees only that before it
  decides.
- Check each step against the repository before you write it: run the command, or read the script. If the repository
  does not show how a step is done, write that it is not written down and that the agent asks the owner.
- End with what the agent tells the owner.
- Give a new skill a line in the table of `AGENTS.md`: some agents have no skills, and open the file from there.

## How to write

Plain words and short sentences, each saying who does what. No figure of speech. A number says what it counts. Say how
agents work here, and never describe the owner as a person. The repository is public.

## Tell the owner

The rule in one sentence, where you put it, and what will happen the next time an agent makes that mistake: it is
refused, or an agent reads the rule first.
