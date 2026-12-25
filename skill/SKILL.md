---
name: explainer
description: Explain a concept, system, codebase, idea or decision as a small visual page (or just bullets), or compare two things by drawing only where they differ. Use when the user asks to explain/compare/approve something, or when something complex, new or just built would lose them. Works in any project folder.
---

# Explainer

Job: the user gets it fast. They hate reading: show, don't tell. Every token you load or write must earn its place.

## 1. Should this be an explainer?

- The user asked for an explainer → yes.
- Temporary, boring, or checkable without them → don't explain.
- One or two lines do it → write them in chat. Stop.
- New to them, complex, or just built → go on.
- Comparing an existing tool/skill with what they want → always a compare page (never a chat table).

## 2. Read what they know and want (don't ask)

Before building, read the chat, their notes and the project for: what they already know, their words for things, and what they want out of this. Ask only when two readings would give different pages; one short question.

## 3. Start small, go deeper on request

Default first step: bullets or a checklist (blocks `tldr`, `bullets`, `checklist`). Make a full page only if they ask or it truly needs a picture. Then one thing per page, in depth.

## 4. Build a page

1. `python3 <skill>/scripts/add_blocks.py --list` → one line per block. Pick the fewest blocks that show the idea. Never read a block's code; for its API run `head -12 <skill>/assets/blocks/<name>/block.js`.
2. `python3 <skill>/scripts/add_blocks.py <out_dir> <blocks…>` copies them next to the page and prints the tags.
3. Start from `<skill>/assets/templates/page.html` (loose layout: title → what it's for → what's behind it → main figure → parts explained → Chat). Shape it to the content.
4. Real data only, read from real files; mark every guess as a guess.
5. Fill the page's "what Claude read" line with `python3 <skill>/scripts/cost.py <blocks…>`.
6. Save as `<project>/.construction/artifacts/<name>.html` and `open` it.

Pick by topic (examples, not boxes; mix freely):

| topic | first reach for |
|---|---|
| software, systems, projects | system-design, node-graph, flow-steps, sequence, file-map |
| decisions | decision-tree (choices show what happens; picks go to Claude); yes-no for plain sign-offs |
| algorithms, CS logic | algo-flow (code-diagram with `diagram:'algo'` to link code) |
| code-heavy | code, code-diagram, code-trace, code-diff |
| physics | sim-canvas, live-vars, plot, math |
| maths | math, live-vars, plot |
| biology, devices | labelled-figure |
| social science, general ideas | concept-map, analogy |

## 5. Compare mode (two things)

Compare = a page: start from `assets/templates/compare.html`, block `compare-page`. A = theirs, B = ours, two explainers side by side, same rows in the same order, built from normal blocks.
- The user doesn't know a side → give it an `intro` (a few lines) above that side.
- Rows are only the differences: intent, inputs, mechanism, output, cost. The pinned verdict flags "only the intent differs → reuse theirs"; say that case plainly.
- Diagram rows get an onion toggle (both drawings overlaid). `compare-table` only for 3+ options.

## 6. Talking to Claude

Buttons (decisions, yes/no, Chat) call `EX.send(text)`. 
- Page has buttons → serve it with `python3 <skill>/scripts/listen.py <page_dir>` under Monitor (or `--once` in the background for one answer) and open the URL it prints: each message lands in this session.
- The same listen.py runs the Chat panel: a real chat (`claude -p`, no tools, default `--model sonnet`). It saves notes on what to change to `<page_dir>/.explainer-notes.md`.
- The user asks to change an explanation → first read `<page_dir>/.explainer-notes.md`, apply the notes, then delete them (they're transient; delete the file when all are done).
- Opened as a plain file → messages are copied for the user to paste.

## Rules

- Minimal words: labels on the picture, detail on hover/click. Bold/italic for what matters.
- Every page gets `EX.theme()`.
- No block fits → `references/build-block.md`. "Let me design it" → they see the block alone in its viewer first.
