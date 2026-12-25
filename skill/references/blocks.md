# Block contract

A block is one reusable piece of an explainer, like a component in a designer's library. Claude picks blocks from `assets/blocks/INDEX.md` and copies them into a page; it never reads a whole kit.

## Folder

```
assets/blocks/<name>/   name: kebab-case, what it shows (node-graph, onion-diff)
  block.css             every class starts .ex-<name>; theme tokens only (assets/base/theme.css), no raw colours
  block.js              header (≤ 12 lines, see below) then one IIFE that sets EX.<camelName>
  example.html          the viewer: copy assets/blocks/_template/example.html; 3–6 examples with REAL-looking content
```

`block.js` header, exactly this shape. This header is the only part Claude reads when using a block (`head -12`):

```js
// <name>: one line, what it shows.
// USE: EX.<camelName>(el, data, opts?) → returns the root element (and an API object if interactive)
// data: {...the fields, types, which are optional}
// opts: {...optional switches}
// WHEN: the situations it fits (topic, need). NOT: when to pick another block instead.
```

## Rules

- Plain HTML/CSS/JS. Runs from `file://` with no server and no build. CDN libraries only from cdnjs.cloudflare.com or cdn.jsdelivr.net/npm, exact pinned version, loaded by the block itself (lazy) only when needed.
- Works in day and night: use tokens; canvas/SVG blocks read colours with `EX.css('--token')` and redraw on `EX.onTheme`.
- Works at phone width (390px): no horizontal page scroll; wide things scroll inside their own box.
- Anything the reader can choose or ask (a decision, a "send", a question) goes through `EX.send(text)` (the chat panel: `EX.ask`, `EX.notes`). Blocks never fetch a server themselves; base.js does.
- Minimal words. Labels on the picture, not paragraphs under it. Hover / click reveals detail.
- Never colour alone: pair colour with shape, line style or a label.
- No: gradients, glassmorphism, glows, big shadows, emoji, pill-badge spam, rounded > 6px, violet accents, coloured left-border callouts.
- Draw the mechanism, not the name: arrows carry verbs ("writes", "calls"), boxes carry what they do.
- Keep `block.js` small. If it passes ~300 lines, split into two blocks.

## Check before done

`python3 scripts/shot.py assets/blocks/<name>/example.html --phone` → screenshots every example in day + night, desktop + phone, prints console errors. Look at every screenshot. Fix and repeat until there are no errors and nothing overlaps, clips or is unreadable.

## Index line

Each block gets one line in `assets/blocks/INDEX.md`:

```
<name> · <what it shows, ≤ 12 words> · <when to use, ≤ 12 words>
```
