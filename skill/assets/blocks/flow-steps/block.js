// flow-steps: a flowchart you step through (← → or click); current box lit, passed ones solid, caption per step, counts on fan-out.
// USE: EX.flowSteps(el, data, opts?) → root element; .api = {go(i), next(), prev(), play()}
// data: {nodes:[{id, label, sub?, count?}], edges:[{from, to, label?}], steps:[{at:id|[ids], caption}]}
//   count = small tag shown once the box is reached ("×4"); edge label = verb or count ("×4"); steps[].at may list several boxes (fan-out).
// opts: {dir:'LR'|'TB' (default LR; TB on narrow phones), step:0 start step}
// WHEN: pipelines and "what happens when I ask X": the reader walks through it one beat at a time.
// NOT: static overview with detail on click (node-graph), who-talks-to-whom over time (sequence).
(function () {
  const EX = window.EX;
  const tw = (s, px, w) => { const c = tw.c || (tw.c = document.createElement('canvas').getContext('2d'));
    c.font = (w || 500) + ' ' + px + 'px ' + EX.css('--ui'); return c.measureText(s).width * 1.06 + 2; };

  function layout(nodes, edges, dir) {
    const by = {}; nodes.forEach((n, i) => { by[n.id] = n; n.i = i; });
    // drop back edges (DFS) so layering is acyclic
    const out = {}; nodes.forEach(n => out[n.id] = []);
    edges.forEach(e => out[e.from].push(e));
    const st = {}; edges.forEach(e => e.back = false);
    (function dfs(id) { st[id] = 1; out[id].forEach(e => { if (st[e.to] === 1) e.back = true; else if (!st[e.to]) dfs(e.to); }); st[id] = 2; });
    nodes.forEach(n => { if (!st[n.id]) { const d = id => { st[id] = 1; out[id].forEach(e => { if (st[e.to] === 1) e.back = true; else if (!st[e.to]) d(e.to); }); st[id] = 2; }; d(n.id); } });
    nodes.forEach(n => n.L = 0);
    for (let k = 0; k < nodes.length; k++) edges.forEach(e => { if (!e.back && by[e.to].L < by[e.from].L + 1) by[e.to].L = by[e.from].L + 1; });
    const all = nodes.slice();                                   // + dummy nodes so long edges route between layers
    edges.forEach(e => { e.chain = [by[e.from]];
      if (!e.back) for (let l = by[e.from].L + 1; l < by[e.to].L; l++) { const d = { dummy: true, L: l, i: all.length }; all.push(d); e.chain.push(d); }
      e.chain.push(by[e.to]); });
    const nL = Math.max(...nodes.map(n => n.L)) + 1, layers = Array.from({ length: nL }, () => []);
    all.forEach(n => layers[n.L].push(n)); layers.forEach(l => l.forEach((n, j) => n.o = j));
    const nbr = new Map(); all.forEach(n => nbr.set(n, []));
    edges.forEach(e => { for (let k = 0; k < e.chain.length - 1; k++) { nbr.get(e.chain[k]).push(e.chain[k + 1]); nbr.get(e.chain[k + 1]).push(e.chain[k]); } });
    const bary = n => { const a = nbr.get(n).filter(x => x.L !== n.L); return a.length ? a.reduce((s, x) => s + x.o, 0) / a.length : n.o; };
    for (let it = 0; it < 6; it++) (it % 2 ? layers.slice().reverse() : layers).forEach(l => {
      l.forEach(n => n.b = bary(n)); l.sort((a, b) => a.b - b.b || a.i - b.i); l.forEach((n, j) => n.o = j); });
    return layers;
  }


  EX.flowSteps = function (el, data, opts) {
    opts = opts || {}; const LR = opts.dir ? opts.dir !== 'TB' : (el.clientWidth || innerWidth) >= 560;
    const nodes = data.nodes.map(n => Object.assign({}, n)), edges = data.edges.map(e => Object.assign({}, e)), steps = data.steps;
    nodes.forEach(n => { n.w = Math.max(100, tw(n.label, 13, 600) + 30, n.sub ? tw(n.sub, 11) + 30 : 0); n.h = n.sub ? 52 : 40; });
    const layers = layout(nodes, edges), by = {}; nodes.forEach(n => by[n.id] = n);
    const M = n => n.dummy ? 2 : LR ? n.w : n.h, C = n => n.dummy ? 10 : LR ? n.h : n.w, gapC = LR ? 24 : 30, pad = 26;
    const lab = layers.map(l => Math.max(0, ...edges.filter(e => e.label && l.includes(e.chain[0])).map(e => tw(e.label, 11) + 14)));
    const gapM = k => LR ? Math.max(64, lab[k] + 28) : 56;
    const span = layers.map(l => l.reduce((s, n) => s + C(n), 0) + gapC * (l.length - 1)), maxS = Math.max(...span);
    let m = pad;
    layers.forEach((l, k) => { const mm = Math.max(...l.map(M)); let c = pad + (maxS - span[k]) / 2;
      l.forEach(n => { n.m = m + (mm - M(n)) / 2; n.c = c; c += C(n) + gapC; }); m += mm + gapM(k); });
    layers.forEach(l => l.forEach(n => { n.x = LR ? n.m : n.c; n.y = LR ? n.c : n.m; }));
    const Wd = LR ? m - gapM(layers.length - 1) + pad : maxS + pad * 2, Hd = LR ? maxS + pad * 2 : m - gapM(layers.length - 1) + pad;
    const root = EX.el('div', 'ex-flow-steps'), box = EX.el('div', 'fs-scroll'), bar = EX.el('div', 'fs-bar'), cap = EX.el('div', 'fs-cap');
    root.tabIndex = 0;
    const svg = EX.svg('svg', { viewBox: '0 0 ' + Wd + ' ' + Hd, role: 'img' });
    svg.style.width = '100%'; svg.style.maxWidth = Wd + 'px'; svg.style.minWidth = Math.round(Wd * .85) + 'px';
    const uid = 'fs' + Math.random().toString(36).slice(2, 7), defs = EX.svg('defs');
    ['todo', 'done', 'cur'].forEach(k => { const mk = EX.svg('marker', { id: uid + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' });
      mk.append(EX.svg('path', { d: 'M1 1 L9 5 L1 9 z', class: 'fs-ah ' + k })); defs.append(mk); });
    svg.append(defs);
    const el_ = EX.svg('g'), nl = EX.svg('g'); svg.append(el_, nl);
    const eEls = edges.map(e => {
      const pts = e.chain.map((n, i) => { const a = e.chain[0], b = e.chain[e.chain.length - 1];
        if (n.dummy) return LR ? [n.m + 1, n.y + 5] : [n.c + 5, n.m + 1];
        return i === 0 ? (LR ? [a.x + a.w, a.y + a.h / 2] : [a.x + a.w / 2, a.y + a.h]) : (LR ? [b.x, b.y + b.h / 2] : [b.x + b.w / 2, b.y]); });
      let d = 'M' + pts[0], mx, my;
      pts.forEach((q, i) => { if (!i) return; const p = pts[i - 1], k = (LR ? q[0] - p[0] : q[1] - p[1]) * .5;
        d += ' C' + (LR ? [p[0] + k, p[1]] : [p[0], p[1] + k]) + ' ' + (LR ? [q[0] - k, q[1]] : [q[0], q[1] - k]) + ' ' + q; if (i === 1) { mx = (p[0] + q[0]) / 2; my = (p[1] + q[1]) / 2; } });
      const g = EX.svg('g', { class: 'fs-edge todo' }); g.append(EX.svg('path', { d }));
      if (e.label) { const t = EX.svg('text', { x: mx, y: my - (LR ? 7 : 0) + (LR ? 0 : 4), 'text-anchor': 'middle' }); t.textContent = e.label; g.append(t); }
      el_.append(g); return g; });
    const nEls = {};
    nodes.forEach(n => {
      const g = EX.svg('g', { class: 'fs-node todo', tabindex: -1 }); g.append(EX.svg('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 4 }));
      const t = EX.svg('text', { x: n.x + n.w / 2, y: n.y + (n.sub ? 22 : n.h / 2 + 4.5), 'text-anchor': 'middle', class: 'fs-l' }); t.textContent = n.label; g.append(t);
      if (n.sub) { const s = EX.svg('text', { x: n.x + n.w / 2, y: n.y + 39, 'text-anchor': 'middle', class: 'fs-s' }); s.textContent = n.sub; g.append(s); }
      if (n.count) { const w = tw(n.count, 11, 500) + 10, cg = EX.svg('g', { class: 'fs-count' });
        cg.append(EX.svg('rect', { x: n.x + n.w - w + 6, y: n.y - 9, width: w, height: 17, rx: 3 }));
        const ct = EX.svg('text', { x: n.x + n.w - w / 2 + 6, y: n.y + 3, 'text-anchor': 'middle' }); ct.textContent = n.count; cg.append(ct); g.append(cg); }
      g.onclick = () => { const i = steps.findIndex(s => [].concat(s.at).includes(n.id)); if (i >= 0) go(i); };
      nl.append(g); nEls[n.id] = g; });
    const prev = EX.el('button', 'fs-btn', '←'), next = EX.el('button', 'fs-btn', '→'), pl = EX.el('button', 'fs-btn', 'play'), num = EX.el('span', 'fs-num');
    [prev, next, pl].forEach(b => b.type = 'button'); bar.append(prev, num, next, pl);
    let i = 0, timer = 0;
    function go(k) {
      i = Math.max(0, Math.min(steps.length - 1, k));
      const cur = new Set([].concat(steps[i].at)), seen = new Set();
      steps.slice(0, i + 1).forEach(s => [].concat(s.at).forEach(x => seen.add(x)));
      nodes.forEach(n => nEls[n.id].setAttribute('class', 'fs-node ' + (cur.has(n.id) ? 'cur' : seen.has(n.id) ? 'done' : 'todo')));
      edges.forEach((e, j) => { const c = seen.has(e.from) && seen.has(e.to) ? (cur.has(e.to) && !cur.has(e.from) ? 'cur' : 'done') : 'todo';
        eEls[j].setAttribute('class', 'fs-edge ' + c); eEls[j].querySelector('path').setAttribute('marker-end', 'url(#' + uid + c + ')'); });
      cap.textContent = steps[i].caption; num.textContent = (i + 1) + ' / ' + steps.length;
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
    }
    function play() { if (timer) { clearInterval(timer); timer = 0; pl.textContent = 'play'; return; }
      if (i >= steps.length - 1) go(0); pl.textContent = 'pause';
      timer = setInterval(() => { if (i >= steps.length - 1) { play(); } else go(i + 1); }, 1700); }
    prev.onclick = () => go(i - 1); next.onclick = () => go(i + 1); pl.onclick = play;
    root.onkeydown = ev => { if (ev.key === 'ArrowRight') { go(i + 1); ev.preventDefault(); } if (ev.key === 'ArrowLeft') { go(i - 1); ev.preventDefault(); } };
    box.append(svg); root.append(box, bar, cap); el.append(root); go(opts.step || 0);
    root.api = { go, next: () => go(i + 1), prev: () => go(i - 1), play };
    return root;
  };
})();
