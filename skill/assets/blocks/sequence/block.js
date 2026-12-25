// sequence: who calls whom over time: lifelines down, one message per row, steppable (← → or click).
// USE: EX.sequence(el, data, opts?) → root element; .api = {go(i), next(), prev(), play()}
// data: {actors:[{id, label, sub?}], messages:[{from, to, label, kind?:'return', note?}]}
//   from == to draws a self-call loop; kind:'return' draws a dashed reply; note = the caption line for that step (default: label)
// opts: {step:0 start index, steps:false (show everything, no controls)}
// WHEN: request flows, agent hand-offs, "what happens when X calls Y"; order in time matters.
// NOT: static structure of a system (node-graph), branching pipelines with fan-out (flow-steps).
(function () {
  const EX = window.EX;
  const tw = (s, px, w) => { const c = tw.c || (tw.c = document.createElement('canvas').getContext('2d'));
    c.font = (w || 500) + ' ' + px + 'px ' + EX.css('--ui'); return c.measureText(s).width * 1.06 + 2; };
  EX.sequence = function (el, data, opts) {
    opts = opts || {}; const A = data.actors, Ms = data.messages, idx = {}; A.forEach((a, i) => idx[a.id] = i);
    const aw = A.map(a => Math.max(104, tw(a.label, 13, 600) + 26, a.sub ? tw(a.sub, 11) + 26 : 0)), ah = A.some(a => a.sub) ? 50 : 38, pad = 22, row = 46, top = ah + 34;
    const gap = A.slice(1).map((a, i) => (aw[i] + aw[i + 1]) / 2 + 22);
    Ms.map(m => [idx[m.from], idx[m.to], m]).filter(t => t[0] !== t[1]).map(t => [Math.min(t[0], t[1]), Math.max(t[0], t[1]), tw(t[2].label, 12) + 34])
      .sort((a, b) => (a[1] - a[0]) - (b[1] - b[0])).forEach(([lo, hi, need]) => {
        let cur = 0; for (let k = lo; k < hi; k++) cur += gap[k]; if (cur < need) for (let k = lo; k < hi; k++) gap[k] += (need - cur) / (hi - lo); });
    const X = [pad + aw[0] / 2]; gap.forEach((g, i) => X.push(X[i] + g));
    const selfW = Math.max(0, ...Ms.filter(m => m.from === m.to && idx[m.from] === A.length - 1).map(m => tw(m.label, 12) + 40));
    const Wd = Math.max(X[X.length - 1] + aw[A.length - 1] / 2, X[X.length - 1] + selfW) + pad, Hd = top + Ms.length * row + 14;
    const root = EX.el('div', 'ex-sequence'), box = EX.el('div', 'sq-scroll'), bar = EX.el('div', 'sq-bar'), cap = EX.el('div', 'sq-cap');
    root.tabIndex = 0;
    const svg = EX.svg('svg', { viewBox: '0 -3 ' + Wd + ' ' + (Hd + 3), role: 'img' });
    svg.style.width = '100%'; svg.style.maxWidth = Wd + 'px'; svg.style.minWidth = Math.round(Wd * .85) + 'px';
    const uid = 'sq' + Math.random().toString(36).slice(2, 7), defs = EX.svg('defs');
    ['todo', 'done', 'cur'].forEach(k => { const mk = EX.svg('marker', { id: uid + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' });
      mk.append(EX.svg('path', { d: 'M1 1 L9 5 L1 9 z', class: 'sq-ah ' + k })); defs.append(mk); });
    svg.append(defs);
    const lg = EX.svg('g'), mg = EX.svg('g'), ag = EX.svg('g'); svg.append(lg, mg, ag);
    const aEls = A.map((a, i) => {
      lg.append(EX.svg('line', { x1: X[i], x2: X[i], y1: ah, y2: Hd - 6, class: 'sq-life' }));
      const g = EX.svg('g', { class: 'sq-actor' }); g.append(EX.svg('rect', { x: X[i] - aw[i] / 2, y: 0, width: aw[i], height: ah, rx: 4 }));
      const t = EX.svg('text', { x: X[i], y: a.sub ? 21 : ah / 2 + 4.5, 'text-anchor': 'middle', class: 'sq-l' }); t.textContent = a.label; g.append(t);
      if (a.sub) { const s = EX.svg('text', { x: X[i], y: 38, 'text-anchor': 'middle', class: 'sq-s' }); s.textContent = a.sub; g.append(s); }
      ag.append(g); return g; });
    const mEls = Ms.map((m, k) => {
      const y = top + k * row + 14, a = idx[m.from], b = idx[m.to], g = EX.svg('g', { class: 'sq-msg todo' + (m.kind === 'return' ? ' ret' : '') });
      let d, tx, ta = 'middle', ty = y - 7;
      if (a === b) { const r = 30; d = 'M' + X[a] + ' ' + (y - 8) + ' h' + r + ' v' + 18 + ' h' + (-r + 2); tx = X[a] + r + 8; ta = 'start'; ty = y + 5; }
      else { const dir = b > a ? -1 : 1; d = 'M' + X[a] + ' ' + y + ' L' + (X[b] + dir * 1) + ' ' + y; tx = (X[a] + X[b]) / 2; }
      g.append(EX.svg('rect', { x: Math.min(X[a], X[b]) - 6, y: y - 20, width: Math.abs(X[a] - X[b]) + (a === b ? 60 + tw(m.label, 12) : 12), height: 34, class: 'sq-hit' }));
      g.append(EX.svg('path', { d })); const t = EX.svg('text', { x: tx, y: ty, 'text-anchor': ta }); t.textContent = m.label; g.append(t);
      g.onclick = () => go(k); mg.append(g); return g; });
    const prev = EX.el('button', 'sq-btn', '←'), next = EX.el('button', 'sq-btn', '→'), pl = EX.el('button', 'sq-btn', 'play'), num = EX.el('span', 'sq-num');
    [prev, next, pl].forEach(b => b.type = 'button'); bar.append(prev, num, next, pl);
    let i = 0, timer = 0;
    function go(k) {
      i = Math.max(0, Math.min(Ms.length - 1, k)); const all = opts.steps === false, cur = Ms[i];
      mEls.forEach((g, j) => { const c = all || j < i ? 'done' : j === i ? 'cur' : 'todo';
        g.setAttribute('class', 'sq-msg ' + c + (Ms[j].kind === 'return' ? ' ret' : '')); g.querySelector('path').setAttribute('marker-end', 'url(#' + uid + c + ')'); });
      aEls.forEach((g, j) => g.classList.toggle('cur', !all && (A[j].id === cur.from || A[j].id === cur.to)));
      cap.textContent = cur.note || cur.label; num.textContent = (i + 1) + ' / ' + Ms.length;
      prev.disabled = i === 0; next.disabled = i === Ms.length - 1;
    }
    function play() { if (timer) { clearInterval(timer); timer = 0; pl.textContent = 'play'; return; }
      if (i >= Ms.length - 1) go(0); pl.textContent = 'pause';
      timer = setInterval(() => { if (i >= Ms.length - 1) play(); else go(i + 1); }, 1500); }
    prev.onclick = () => go(i - 1); next.onclick = () => go(i + 1); pl.onclick = play;
    root.onkeydown = ev => { if (ev.key === 'ArrowRight') { go(i + 1); ev.preventDefault(); } if (ev.key === 'ArrowLeft') { go(i - 1); ev.preventDefault(); } };
    box.append(svg); root.append(box); if (opts.steps !== false) root.append(bar, cap); el.append(root); go(opts.steps === false ? Ms.length - 1 : (opts.step || 0));
    root.api = { go, next: () => go(i + 1), prev: () => go(i - 1), play };
    return root;
  };
})();
