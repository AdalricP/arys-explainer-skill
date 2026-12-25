# Build a block

`<skill>` = the explainer skill folder. Read `<skill>/references/blocks.md` first; it is the contract.

1. `cp -R <skill>/assets/blocks/_template <skill>/assets/blocks/<name>` (kebab-case, names what it shows).
2. Write `block.js` (12-line header first: what, USE, data, opts, WHEN/NOT) and `block.css` (`.ex-<name>` classes, theme tokens only). Style it like the blocks already there: same fonts, hairlines, spacing.
3. `example.html`: 3 to 6 examples with realistic content (real-sounding names, numbers, code from the user's kind of work), including one long/awkward case that tests wrapping and phone width.
4. `python3 <skill>/scripts/shot.py <skill>/assets/blocks/<name>/example.html --phone --out <scratch>`. Look at every screenshot (day, night, desk, phone). Fix anything that overlaps, clips, is unreadable or errors in the console. Repeat until clean.
5. Add one line to `<skill>/assets/blocks/INDEX.md`: `<name> · <what it shows, ≤ 12 words> · <when to use, ≤ 12 words>`.
6. `python3 <skill>/scripts/build_gallery.py` so the gallery shows it.

## Default: build silently

Don't show the user the block. Finish it, then use it in the page.

## Only when the user says "let me design it" (or similar)

`open <skill>/assets/blocks/<name>/example.html`: blank white/black page, the block alone in the centre, ←/→ through the examples, day/night bottom right. Tell them which example number shows what, in one line. Change the block from their feedback, re-run shot.py, and ask them to reload. Repeat until they say it's good, then steps 5 and 6.
