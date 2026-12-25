# Blocks

One line each: name · what it shows · when to use. API: `head -12 blocks/<name>/block.js`.

## Systems / software / decisions
system-design · Typed system diagram: db, queue, client, agent shapes, zones, sync/async arrows · SWE/infra: what runs where, how a request travels
node-graph · Boxes and arrows with verb labels, auto-layered, groups, click for detail · How a project, system or agent setup works
decision-tree · Question, choices, what each leads to; nested; pick button sends DECISION · Yes/no and multi-way decisions with consequences
yes-no · Big question box, whole green yes / red no cards clickable (DECISION), black Comment (COMMENT); pass an array → one at a time, ← → + answered dots, auto-advance; optional body(el) per decision draws its explanation above the cards · Plain yes/no sign-offs the user just clicks (several = one call with an array)
flow-steps · Clickable flowchart stepped with ← →, caption per step, fan-out counts · Pipelines, "what happens when I ask X"
sequence · Lifelines and messages over time, steppable with captions · Request flows, agent hand-offs
file-map · Folder tree or nested boxes, ≤8-word role each, click to open · What's in this repo or skill

## Compare
compare-page · Two explainer pages side by side, rows aligned, twin parts linked, verdict pinned · Compare mode: two versions/tools/models, each worth its own explainer
diff-verdict · Per-aspect same / intent-only / differs strip with automatic headline · Top of any two-way comparison; flags "only intent differs → reuse theirs"
onion-diff · Two versions of one diagram overlaid; slide or blink A↔B · Same system before/after, ours vs theirs; eye sees only changes
split-compare · Two aligned panes (diagrams or rows), differences marked, synced hover · Both sides must stay readable on their own, part by part
compare-table · Matrix of 3+ options; pick column, best/guess/unknown/worst cells · 3+ options, or when diagrams don't fit

## Math / physics
plot · Light SVG line/scatter plot: markers, hover readout, log axes · Any x-y curve or sweep; alone or fed by live-vars/sim-canvas
math · KaTeX equation; hover/tap terms, linked to legend and figure parts · Formulas the reader should decode term by term
live-vars · Sentence/equation with draggable numbers, live outputs, table, plot · "What happens if X doubles": scaling laws, sensitivity
sim-canvas · Small-sim shell: canvas, play/step/reset, sliders, drag handles, table · Any physical thing to poke; write a spec, or use presets
sim-presets · Ready sims: 1D chain wave at mass step, AMM/DMM interface, damped spring · Phonons at an interface, oscillators and damping

## Light / general
tldr · One-line answer at the very top, plus an optional 2–3 item why row · First viewport of every explainer, or the whole reply when one line is enough
checklist · Tickable things to know or do, saved progress, expandable lines or mini figures · Key info must not get lost; recaps and today's tasks; can send the unticked items
bullets · 3–7 short bullets, each with a show button that opens a diagram inline · Gist first, pictures only if asked
hover-note · Prose with terms that show a definition on hover or tap, plus bold, italic and highlight · Jargon in short text; links back to "explained earlier" anchors
analogy · Familiar thing and real thing in two columns, matching parts joined by lines, breaks dashed · Explaining something unfamiliar through something familiar and showing where the analogy fails
concept-map · Clusters of abstract ideas, links labelled by relation; hover isolates a node's links · Social science and general ideas with no flow (needs x,y 0–100 per node)
labelled-figure · Inline SVG or image with leader-line labels; hover a label and its region lights · Realistic anatomy or device pictures (needs at:[x,y] per part)

## Page
chat-button · "Chat" panel: talk to Claude about the page, notes to fix later · Every page, so the user can ask Claude about anything

## Code / algorithms (code-* need `code` too; add_blocks adds it)
algo-flow · Algorithm flowchart: diamonds with True/False, loops up left, exits merge right · CS logic with branches/loops; ← → trace with real values
code · Syntax-highlighted snippet: line numbers, highlighted lines, folds, per-line hover notes · Showing real code of a function or script
code-diagram · Code regions colour- and letter-linked to boxes-and-arrows; hover lights both · How a script works, stage by stage
code-diff · Before/after snippet, unified or split, +/− lines, one-line why per hunk · Exactly what changed in code and why
code-trace · Step through code with ← →: current line, variable values per step · An algorithm or tricky function with real values
