// node-graph: boxes and arrows with verb labels, auto-laid-out in layers, optional groups; click a box for detail.
// USE: EX.nodeGraph(el, data, opts?) → root element; .api = {select(id), path([ids]), clear()}
// data: {nodes:[{id, label, sub?, group?, detail?, path?}], edges:[{from, to, label?}], groups?:[{id, label}]}
//   detail = text shown on click; path = file path shown in mono. group = groups[].id (drawn as a dashed box)
// opts: {dir:'LR'|'TB' (default LR; TB on narrow phones), path:[ids] highlight a route at start, select:id}
// WHEN: how a project / system / agent setup works; "what talks to what". Cycles are ok (drawn as loops below).
// NOT: ordered steps to play through (flow-steps), time order between actors (sequence), folders (file-map).
(function () {
  const EX = window.EX;
  const tw = (s, px, w) => { const c = tw.c || (tw.c = document.createElement('canvas').getContext('2d'));
    c.font = (w || 500) + ' ' + px + 'px ' + EX.css('--ui'); return c.measureText(s).width * 1.06 + 2; };

  function layout(nodes, edges) {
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

  EX.nodeGraph = function (el, data, opts) {
    opts = opts || {}; const LR = opts.dir ? opts.dir !== 'TB' : (el.clientWidth || innerWidth) >= 560;
    const nodes = data.nodes.map(n => Object.assign({}, n)), edges = data.edges.map(e => Object.assign({}, e));
    const groups = data.groups || [], gi = id => groups.findIndex(g => g.id === id);
    nodes.forEach(n => { n.w = Math.max(96, tw(n.label, 13, 600) + 28, n.sub ? tw(n.sub, 11) + 28 : 0); n.h = n.sub ? 50 : 38; });
    const layers = layout(nodes, edges);
    if (groups.length) layers.forEach(l => { l.sort((a, b) => (a.dummy || b.dummy ? 0 : gi(a.group) - gi(b.group)) || a.o - b.o); });
    const M = n => n.dummy ? 2 : LR ? n.w : n.h, C = n => n.dummy ? 10 : LR ? n.h : n.w;   // main / cross size
    const gapC = LR ? 22 : 30, pad = 28 + (groups.length ? 14 : 0);
    const lab = layers.map(l => Math.max(0, ...edges.filter(e => !e.back && e.label && l.includes(e.chain[0])).map(e => tw(e.label, 11) + 14)));
    const gapM = k => LR ? Math.max(70, lab[k] + 30) : Math.max(52, 40 + (lab[k] ? 16 : 0));
    const span = layers.map(l => l.reduce((s, n) => s + C(n), 0) + gapC * (l.length - 1)), maxS = Math.max(...span);
    let m = pad;
    layers.forEach((l, k) => {
      const mm = Math.max(...l.map(M)); let c = pad + (maxS - span[k]) / 2;
      l.forEach(n => { n.m = m + (mm - M(n)) / 2; n.c = c; c += C(n) + gapC; });
      m += mm + gapM(k);
    });
    layers.forEach(l => l.forEach(n => { n.x = LR ? n.m : n.c; n.y = LR ? n.c : n.m; }));
    const hasBack = edges.some(e => e.back), ex = hasBack ? 44 : 0;
    const Wd = (LR ? m - gapM(layers.length - 1) + pad : maxS + pad * 2) + (LR ? 0 : ex), Hd = (LR ? maxS + pad * 2 : m - gapM(layers.length - 1) + pad) + (LR ? ex : 0);
    const by = {}; nodes.forEach(n => by[n.id] = n);

    const root = EX.el('div', 'ex-node-graph'), box = EX.el('div', 'ng-scroll'), info = EX.el('div', 'ng-info');
    const svg = EX.svg('svg', { viewBox: '0 0 ' + Wd + ' ' + Hd, role: 'img' });
    svg.style.width = '100%'; svg.style.maxWidth = Wd + 'px'; svg.style.minWidth = Math.round(Wd * .85) + 'px';
    const uid = 'ng' + Math.random().toString(36).slice(2, 7);
    const defs = EX.svg('defs');
    ['', 'on'].forEach(k => { const mk = EX.svg('marker', { id: uid + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' });
      mk.append(EX.svg('path', { d: 'M1 1 L9 5 L1 9 z', class: 'ng-ah' + (k ? ' on' : '') })); defs.append(mk); });
    svg.append(defs);
    const gl = EX.svg('g'), el_ = EX.svg('g'), nl = EX.svg('g'); svg.append(gl, el_, nl);
    groups.forEach((g, k) => {
      const ns = nodes.filter(n => n.group === g.id); if (!ns.length) return;
      const x0 = Math.min(...ns.map(n => n.x)) - 14, y0 = Math.min(...ns.map(n => n.y)) - 26, x1 = Math.max(...ns.map(n => n.x + n.w)) + 14, y1 = Math.max(...ns.map(n => n.y + n.h)) + 14;
      const gg = EX.svg('g', { class: 'ng-group g' + (k % 5) });
      gg.append(EX.svg('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 6 }));
      const t = EX.svg('text', { x: x0 + 10, y: y0 + 15 }); t.textContent = g.label; gg.append(t); gl.append(gg);
    });
    const eEls = edges.map(e => {
      const a = by[e.from], b = by[e.to]; let d, mx, my;
      const mid = (p, q, k) => [(p[0] + 3 * k[0] + 3 * k[2] + q[0]) / 8, (p[1] + 3 * k[1] + 3 * k[3] + q[1]) / 8];
      if (!e.back && a !== b) {
        const pts = e.chain.map((n, i) => n.dummy ? [n.x + 0, n.y + 5] : i === 0 ? (LR ? [a.x + a.w, a.y + a.h / 2] : [a.x + a.w / 2, a.y + a.h]) : (LR ? [b.x, b.y + b.h / 2] : [b.x + b.w / 2, b.y]));
        if (LR) e.chain.forEach((n, i) => { if (n.dummy) pts[i][0] = n.m + 1; }); else e.chain.forEach((n, i) => { if (n.dummy) pts[i] = [n.c + 5, n.m + 1]; });
        d = 'M' + pts[0];
        pts.forEach((q, i) => { if (!i) return; const p = pts[i - 1], k = ((LR ? q[0] - p[0] : q[1] - p[1])) * .5;
          const c1 = LR ? [p[0] + k, p[1]] : [p[0], p[1] + k], c2 = LR ? [q[0] - k, q[1]] : [q[0], q[1] - k];
          d += ' C' + c1 + ' ' + c2 + ' ' + q; if (i === 1) [mx, my] = mid(p, q, [].concat(c1, c2)); });
      } else {                                                    // loop / back edge: arc under (LR) or to the right (TB)
        const p0 = LR ? [a.x + a.w / 2, a.y + a.h] : [a.x + a.w, a.y + a.h / 2], p3 = LR ? [b.x + b.w / 2, b.y + b.h] : [b.x + b.w, b.y + b.h / 2];
        const dp = 30 + (LR ? Math.abs(p0[0] - p3[0]) / 12 : Math.abs(p0[1] - p3[1]) / 12);
        const c1 = LR ? [p0[0], p0[1] + dp] : [p0[0] + dp, p0[1]], c2 = LR ? [p3[0], p3[1] + dp] : [p3[0] + dp, p3[1]];
        d = 'M' + p0 + ' C' + c1 + ' ' + c2 + ' ' + p3; [mx, my] = mid(p0, p3, [].concat(c1, c2));
      }
      const g = EX.svg('g', { class: 'ng-edge' + (e.back ? ' back' : '') });
      g.append(EX.svg('path', { d, 'marker-end': 'url(#' + uid + ')' }));
      if (e.label) { const t = EX.svg('text', { x: mx, y: my + 4, 'text-anchor': 'middle' }); t.textContent = e.label; g.append(t); }
      el_.append(g); return g;
    });
    const nEls = {};
    nodes.forEach(n => {
      const g = EX.svg('g', { class: 'ng-node' + (n.group ? ' g' + (gi(n.group) % 5) : ''), tabindex: 0, role: 'button', 'aria-label': n.label });
      g.append(EX.svg('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 4 }));
      const t = EX.svg('text', { x: n.x + n.w / 2, y: n.y + (n.sub ? 21 : n.h / 2 + 4.5), 'text-anchor': 'middle', class: 'ng-l' }); t.textContent = n.label; g.append(t);
      if (n.sub) { const s = EX.svg('text', { x: n.x + n.w / 2, y: n.y + 38, 'text-anchor': 'middle', class: 'ng-s' }); s.textContent = n.sub; g.append(s); }
      g.onclick = ev => { ev.stopPropagation(); select(n.id); };
      g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(n.id); } };
      nl.append(g); nEls[n.id] = g;
    });

    function paint(nset, eset) {
      const any = nset.size > 0;
      nodes.forEach(n => { const g = nEls[n.id]; g.classList.toggle('on', nset.has(n.id)); g.classList.toggle('dim', any && !nset.has(n.id)); });
      edges.forEach((e, i) => { const g = eEls[i], on = eset.has(i); g.classList.toggle('on', on); g.classList.toggle('dim', any && !on);
        g.querySelector('path').setAttribute('marker-end', 'url(#' + uid + (on ? 'on' : '') + ')'); });
    }
    function clear() { paint(new Set(), new Set()); info.innerHTML = ''; info.append(EX.el('span', 'ng-hint', 'click a box')); }
    function select(id) {
      const n = by[id]; if (!n) return;
      const ns = new Set([id]), es = new Set();
      edges.forEach((e, i) => { if (e.from === id || e.to === id) { es.add(i); ns.add(e.from); ns.add(e.to); } });
      paint(ns, es); info.innerHTML = '';
      info.append(EX.el('b', null, n.label));
      if (n.detail) info.append(EX.el('span', 'ng-d', n.detail));
      if (n.path) info.append(EX.el('code', 'ng-p', n.path));
      const lk = (arr, arrow) => arr.length ? EX.el('span', 'ng-c', arrow + ' ' + arr.join(', ')) : null;
      const ins = edges.filter(e => e.to === id).map(e => by[e.from].label + (e.label ? ' (' + e.label + ')' : '')), outs = edges.filter(e => e.from === id).map(e => (e.label ? e.label + ': ' : '') + by[e.to].label);
      [lk(ins, '←'), lk(outs, '→')].forEach(x => x && info.append(x));
    }
    function path(ids) {
      const ns = new Set(ids), es = new Set();
      for (let i = 0; i < ids.length - 1; i++) edges.forEach((e, k) => { if (e.from === ids[i] && e.to === ids[i + 1]) es.add(k); });
      paint(ns, es);
    }
    svg.onclick = clear;
    box.append(svg); root.append(box, info); el.append(root);
    clear(); if (opts.path) path(opts.path); if (opts.select) select(opts.select);
    root.api = { select, path, clear };
    return root;
  };
})();
