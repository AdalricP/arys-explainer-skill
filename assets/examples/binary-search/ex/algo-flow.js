// algo-flow: classic algorithm flowchart: start/end terminals, process boxes, decision diamonds with True/False branches, loops drawn back up the left, side exits merging down the right; optional ← → trace with real values.
// USE: EX.algoFlow(el, data, opts?) → root; root.api = {nodes:{id: svg <g>}, go(i), step()} (go/step only with a trace)
// data: {nodes:[{id, kind:'start'|'end'|'process'|'decision'|'io', label (short, wraps to ≤3 lines), note? (hover/tap), tone?:'err', col?, tag?, color?}], edges:[{from, to, label?}]}
//   List nodes top→down. A decision's FIRST listed forward edge goes straight down (main path), the next goes right into a side column.
//   Edges back to an earlier node are loops (routed up the left side); exits from a side column to a lower node route down the right and merge.
//   Edge labels short ('True', 'False', 'no'). col forces a column (0 = spine). tag 'A' + color '--c1' colour-link a node (code-diagram uses these).
// opts: {trace:[{at:id, vars?:{name:value}, caption?}], step: start index, onStep(i, s), onDraw(nodes) after each (re)draw}: ← → lights the path taken; on a decision it lights the branch to the next step
// WHEN: CS / algorithm logic with branches, loops and error exits (Banker's, binary search, retry, dedupe loops); trace to explain it with real numbers.
// NOT: a straight pipeline (flow-steps), parts of a system (node-graph), code mapped to stages (code-diagram, or code-diagram with diagram:'algo').
(function () {
  const EX = window.EX;
  const GY = 38, LANE = 12, PAD = 14, FS = 13, LS = 12;
  let CW = 150, GX = 54;   // set per draw (compact on narrow screens)
  const tw = (s, px, w) => { const c = tw.c || (tw.c = document.createElement('canvas').getContext('2d'));
    c.font = (w || 500) + ' ' + px + 'px ' + (EX.css('--ui') || 'sans-serif'); return c.measureText(s).width * 1.04; };
  const OP = /^(=|==|!=|\+=|-=|−=|×=|\*=|<|>|≤|≥|<=|>=|\+|−|-|\/\/|\*|×|·|→)$/;
  function wrap(s, max) {   // greedy, keeps "a = b" and "1 s" together when they fit; "\n" forces a break
    const out = [];
    String(s).split('\n').forEach(para => {
      const t = para.split(/\s+/).filter(Boolean), u = [];
      t.forEach((w, i) => { const glue = u.length && (OP.test(w) || OP.test(t[i - 1]) || (/^(s|ms|px|%)$/.test(w) && /\d$/.test(t[i - 1])));
        if (glue && tw(u[u.length - 1] + ' ' + w, FS) <= max) u[u.length - 1] += ' ' + w; else u.push(w); });
      let line = '';
      u.forEach(w => { const x = line ? line + ' ' + w : w; if (line && tw(x, FS) > max) { out.push(line); line = w; } else line = x; });
      if (line) out.push(line);
    });
    return out;
  }
  function size(n) {
    const k = n.kind || 'process';
    if (k === 'decision') {
      let best = null;
      [CW * .62, CW * .74, CW * .86].forEach(m => { const L = wrap(n.label, m), w = Math.max(...L.map(l => tw(l, FS))), th = L.length * 15;
        const h = Math.max(56, Math.ceil(th / Math.max(.2, 1 - w / (CW - 4)) + 10)); if (!best || h + 8 * L.length < best.h + 8 * best.L.length) best = { L, h, w: CW }; });
      return best;
    }
    const term = k === 'start' || k === 'end', L = wrap(n.label, k === 'io' ? CW - 40 : term ? CW - 30 : CW - 20), h = Math.max(term ? 34 : 40, L.length * 16 + 16);
    const w = term ? Math.min(CW, Math.max(...L.map(l => tw(l, FS))) + 36) : CW;
    return { L, h, w };
  }

  function layout(N, E) {
    const A = {}; N.forEach((n, i) => { A[n.id] = Object.assign({ n, i, out: [], inn: [] }, size(n)); });
    E.forEach(e => { A[e.from].out.push(e); A[e.to].inn.push(e); });
    const st = {}, dfs = id => { st[id] = 1; A[id].out.forEach(e => { if (st[e.to] === 1) e.back = true; else if (!st[e.to]) dfs(e.to); }); st[id] = 2; };
    N.forEach(n => { if (!st[n.id]) dfs(n.id); });
    // topological order, ties by listing order
    const deg = {}, topo = [], ready = []; N.forEach(n => deg[n.id] = A[n.id].inn.filter(e => !e.back).length);
    N.forEach(n => { if (!deg[n.id]) ready.push(n.id); });
    while (ready.length) { ready.sort((a, b) => A[a].i - A[b].i); const id = ready.shift(); topo.push(id);
      A[id].out.forEach(e => { if (!e.back && --deg[e.to] === 0) ready.push(e.to); }); }
    topo.forEach(id => { const a = A[id]; if (a.col == null) a.col = a.n.col != null ? a.n.col : 0; let k = 0;
      a.out.forEach(e => { if (e.back) return; const b = A[e.to]; if (b.col == null) b.col = b.n.col != null ? b.n.col : a.col + (k ? 1 : 0) + Math.max(0, k - 1); k++; }); });
    const occ = {}, all = topo.map(id => A[id]);
    all.forEach(a => { let r = 0;
      a.inn.forEach(e => { const p = A[e.from]; if (e.back || p.row == null) return; r = Math.max(r, p.col < a.col ? p.row : p.row + 1); });
      while (occ[a.col + ',' + r]) r++; a.row = r; occ[a.col + ',' + r] = 1; });
    // a node entered from the right needs its row clear to the right
    for (let it = 0; it < 50; it++) {
      const t = all.find(b => b.inn.some(e => !e.back && A[e.from].col > b.col) && all.some(m => m.row === b.row && m.col > b.col));
      if (!t) break; const r = t.row;
      all.forEach(m => { if (m.row > r || (m.row === r && m.col <= t.col)) m.row++; });
    }
    return A;
  }

  EX.algoFlow = function (el, data, o) {
    o = o || {};
    const T = o.trace && o.trace.length ? o.trace : null;
    const root = EX.el('div', 'ex-algo-flow'), sc = EX.el('div', 'ex-algo-flow-sc'), hint = EX.el('div', 'ex-algo-flow-hint', 'scroll →');
    const tip = EX.el('div', 'ex-algo-flow-tip'), box = EX.el('div', 'ex-algo-flow-box');
    box.append(sc, hint); root.append(box, tip); el.append(root);
    let cur = T ? Math.max(0, Math.min(T.length - 1, o.step || 0)) : 0, G = null;
    const api = root.api = { nodes: {} };

    let compact = false;
    function draw(c) {
      compact = !!c; CW = compact ? 124 : 150; GX = compact ? 44 : 54;
      const N = data.nodes, E = data.edges.filter(e => e.from !== e.to).map(e => Object.assign({}, e));
      const A = layout(N, E), all = N.map(n => A[n.id]);
      const nCol = Math.max(...all.map(a => a.col)) + 1, nRow = Math.max(...all.map(a => a.row)) + 1;
      // lanes: loops on the left (per target, short spans inside), rejoins on the right
      const lanes = side => { const m = {};
        E.forEach(e => { const a = A[e.from], b = A[e.to];
          const on = side === 'L' ? e.back : !e.back && (b.col < a.col || (b.col === a.col && all.some(c => c.col === a.col && c.row > a.row && c.row < b.row)));
          if (on) { e.lane = side; m[e.to] = Math.max(m[e.to] || 0, Math.abs(b.row - a.row)); } });
        const ks = Object.keys(m).sort((x, y) => m[x] - m[y]), r = {}; ks.forEach((k, i) => r[k] = i); return r; };
      const LL = lanes('L'), RL = lanes('R'), nL = Object.keys(LL).length, nR = Object.keys(RL).length;
      const leftLab = Math.max(0, ...E.filter(e => e.lane === 'L' && e.label && A[e.from].col === 0).map(e => tw(e.label, LS, 600) + 10));
      const inner = Math.max(16, leftLab + 8), x0 = PAD + (nL ? inner + (nL - 1) * LANE : 0);
      const colX = c => x0 + c * (CW + GX);
      const rowH = []; all.forEach(a => rowH[a.row] = Math.max(rowH[a.row] || 0, a.h));
      const rowY = []; let y = PAD + 6; for (let r = 0; r < nRow; r++) { rowH[r] = rowH[r] || 0; rowY[r] = y; y += rowH[r] + GY; }
      const right = colX(nCol - 1) + CW, W = right + (nR ? 18 + (nR - 1) * LANE + 10 : PAD), H = y - GY + PAD + (nL ? GY / 2 : 0) + 6;
      if (!compact && W * 11 / LS > (el.clientWidth || 1e9) - 2) return draw(true);
      all.forEach(a => { a.cx = colX(a.col) + CW / 2; a.cy = rowY[a.row] + rowH[a.row] / 2; a.x = a.cx - a.w / 2; a.y = a.cy - a.h / 2; });
      const sk = 9, side = (a, s) => [a.cx + s * (a.w / 2 - (a.n.kind === 'io' ? sk / 2 : 0)), a.cy];
      const top = a => [a.cx, a.y], bot = a => [a.cx, a.y + a.h];
      const lx = id => x0 - inner - LL[id] * LANE, rx = id => right + 18 + RL[id] * LANE;
      const gapBelow = a => rowY[a.row] + rowH[a.row] + GY * .58, gapAbove = b => rowY[b.row] - GY * .42;

      const svg = EX.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'ex-algo-flow-svg', role: 'img', 'aria-label': 'flowchart' });
      svg.style.minWidth = Math.ceil(W * 11 / LS) + 'px';
      const gE = EX.svg('g'), gN = EX.svg('g'); svg.append(gE, gN);
      const edges = {}, joins = {};
      E.forEach(e => {
        const a = A[e.from], b = A[e.to]; let P;
        if (e.lane === 'L') { const x = lx(e.to);
          P = a.col === 0 ? [side(a, -1), [x, a.cy]] : [bot(a), [a.cx, gapBelow(a)], [x, gapBelow(a)]];
          P = P.concat(b.col === 0 ? [[x, b.cy], side(b, -1)] : [[x, gapAbove(b)], [b.cx, gapAbove(b)], top(b)]);
        } else if (e.lane === 'R') { const x = rx(e.to); P = [side(a, 1), [x, a.cy], [x, b.cy], side(b, 1)]; }
        else if (b.col === a.col) P = [bot(a), top(b)];
        else if (b.row === a.row) P = [side(a, 1), side(b, -1)];
        else { const x = colX(a.col) + CW + GX / 2; P = [side(a, 1), [x, a.cy], [x, b.cy], side(b, -1)]; }
        e.P = P;
      });
      // vertical segments, so horizontal lines can hop over them (a crossing is not a junction)
      const V = []; E.forEach(e => e.P.forEach((q, i) => { const p = e.P[i - 1]; if (p && p[0] === q[0]) V.push({ e, x: q[0], y1: Math.min(p[1], q[1]), y2: Math.max(p[1], q[1]) }); }));
      const pathD = e => { const P = e.P; let d = 'M' + P[0].join(' ');
        for (let i = 1; i < P.length; i++) { const [x1, y1] = P[i - 1], [x2, y2] = P[i], dir = Math.sign(x2 - x1);
          if (y1 === y2 && dir) V.filter(v => v.e !== e && v.x > Math.min(x1, x2) + 6 && v.x < Math.max(x1, x2) - 6 && y1 > v.y1 + 2 && y1 < v.y2 - 2)
            .map(v => v.x).sort((u, w) => (u - w) * dir).forEach(x => { d += 'L' + (x - dir * 4.5) + ' ' + y1 + 'A4.5 4.5 0 0 ' + (dir > 0 ? 1 : 0) + ' ' + (x + dir * 4.5) + ' ' + y1; });
          d += 'L' + x2 + ' ' + y2; }
        return d; };
      E.forEach(e => {
        const P = e.P;
        if (e.lane) (joins[e.lane + e.to] = joins[e.lane + e.to] || []).push(P.find(p => p[0] === (e.lane === 'L' ? lx(e.to) : rx(e.to))));
        const g = EX.svg('g', { class: 'ex-algo-flow-e' });
        g.append(EX.svg('path', { d: pathD(e), class: 'ex-algo-flow-p' }));
        const [p, q] = P.slice(-2), dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]), [tx, ty] = q;
        g.append(EX.svg('path', { d: 'M' + tx + ' ' + ty + 'L' + (tx - dx * 8 - dy * 4) + ' ' + (ty - dy * 8 - dx * 4) + 'L' + (tx - dx * 8 + dy * 4) + ' ' + (ty - dy * 8 + dx * 4) + 'Z', class: 'ex-algo-flow-h' }));
        if (e.label) {
          const [s0, s1] = P, down = s1[1] > s0[1] && s1[0] === s0[0], left = s1[0] < s0[0];
          const t = EX.svg('text', { class: 'ex-algo-flow-l', x: s0[0] + (left ? -6 : 6), y: s0[1] + (down || left ? 14 : -6), 'text-anchor': left ? 'end' : 'start' });
          t.textContent = e.label; g.append(t);
        }
        gE.append(g); (edges[e.from + '>' + e.to] = edges[e.from + '>' + e.to] || g);
      });
      Object.keys(joins).forEach(k => { const ps = joins[k].slice().sort((p, q) => p[1] - q[1]); if (ps.length < 2) return;
        (k[0] === 'R' ? ps.slice(1) : ps.slice(0, -1)).forEach(p => gE.append(EX.svg('circle', { cx: p[0], cy: p[1], r: 2.6, class: 'ex-algo-flow-j' }))); });

      api.nodes = {};
      all.forEach(a => {
        const n = a.n, k = n.kind || 'process', g = EX.svg('g', { class: 'ex-algo-flow-n k-' + k + (n.tone === 'err' ? ' err' : '') });
        let s;
        if (k === 'decision') s = EX.svg('path', { d: 'M' + a.cx + ' ' + a.y + 'L' + (a.x + a.w) + ' ' + a.cy + 'L' + a.cx + ' ' + (a.y + a.h) + 'L' + a.x + ' ' + a.cy + 'Z' });
        else if (k === 'io') s = EX.svg('path', { d: 'M' + (a.x + sk) + ' ' + a.y + 'H' + (a.x + a.w) + 'L' + (a.x + a.w - sk) + ' ' + (a.y + a.h) + 'H' + a.x + 'Z' });
        else s = EX.svg('rect', { x: a.x, y: a.y, width: a.w, height: a.h, rx: k === 'start' || k === 'end' ? a.h / 2 : 3 });
        s.setAttribute('class', 'ex-algo-flow-s');
        if (n.color) { s.style.stroke = 'var(' + n.color + ')'; s.style.fill = 'var(' + n.color + '-soft)'; }
        g.append(s);
        const t = EX.svg('text', { x: a.cx, y: a.cy - (a.L.length - 1) * 7.5 + 4.5, 'text-anchor': 'middle', class: 'ex-algo-flow-t' });
        a.L.forEach((l, i) => { const ts = EX.svg('tspan', { x: a.cx, dy: i ? 15 : 0 }); ts.textContent = l; t.append(ts); });
        g.append(t);
        if (n.tag) { const b = EX.svg('g', { class: 'ex-algo-flow-tag' }), bx = k === 'decision' ? a.x + 10 : a.x - 7, by = a.y - 7;
          const r = EX.svg('rect', { x: bx, y: by, width: 16, height: 16, rx: 3 }); if (n.color) r.style.stroke = 'var(' + n.color + ')';
          const tt = EX.svg('text', { x: bx + 8, y: by + 12, 'text-anchor': 'middle' }); tt.textContent = n.tag; if (n.color) tt.style.fill = 'var(' + n.color + ')';
          b.append(r, tt); g.append(b); }
        if (n.note) { const ix = k === 'decision' ? a.x + a.w - 22 : a.x + a.w - 15, iy = k === 'decision' ? a.y + 2 : a.y + 3;
          const ib = EX.svg('g', { class: 'ex-algo-flow-i' }); ib.append(EX.svg('rect', { x: ix, y: iy, width: 12, height: 12, rx: 2 }));
          const it = EX.svg('text', { x: ix + 6, y: iy + 9.5, 'text-anchor': 'middle' }); it.textContent = 'i'; ib.append(it); g.append(ib);
          g.setAttribute('tabindex', '0'); g.classList.add('has-note');
          const show = () => { tip.textContent = n.note; tip.classList.add('on');
            const r = g.getBoundingClientRect(), R = root.getBoundingClientRect(), w = tip.offsetWidth;
            tip.style.left = Math.max(0, Math.min(R.width - w, r.left - R.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.bottom - R.top + 6) + 'px'; };
          const hide = () => tip.classList.remove('on');
          g.addEventListener('mouseenter', show); g.addEventListener('mouseleave', hide); g.addEventListener('focus', show); g.addEventListener('blur', hide);
          g.addEventListener('click', () => tip.classList.contains('on') ? hide() : show()); }
        const cnt = EX.svg('text', { class: 'ex-algo-flow-cnt', x: k === 'decision' ? a.cx - a.w / 4 - 6 : a.x + a.w + 4, y: k === 'decision' ? a.y + a.h * .75 + 12 : a.y - 3, 'text-anchor': k === 'decision' ? 'end' : 'start' });
        g.append(cnt); gN.append(g); api.nodes[n.id] = g;
      });
      sc.innerHTML = ''; sc.append(svg); G = { edges };
      if (o.onDraw) o.onDraw(api.nodes);
      paint(); hintUpd();
    }

    // trace
    let bar, cap, vars, prev, next, num;
    if (T) {
      bar = EX.el('div', 'ex-algo-flow-bar'); prev = EX.el('button', 'ex-algo-flow-btn', '←'); next = EX.el('button', 'ex-algo-flow-btn', '→');
      prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'previous step'); next.setAttribute('aria-label', 'next step');
      num = EX.el('span', 'ex-algo-flow-num'); cap = EX.el('div', 'ex-algo-flow-cap'); vars = EX.el('div', 'ex-algo-flow-vars');
      bar.append(prev, num, next, cap); root.insertBefore(bar, box); root.insertBefore(vars, box);
      prev.onclick = () => go(cur - 1); next.onclick = () => go(cur + 1); root.tabIndex = 0;
      root.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); e.stopPropagation(); }
        if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); e.stopPropagation(); }
      });
      api.go = go; api.step = () => cur;
    }
    function paint() {
      if (!T || !G) return;
      const s = T[cur], seen = {}, taken = new Set();
      for (let k = 0; k <= cur; k++) seen[T[k].at] = (seen[T[k].at] || 0) + 1;
      for (let k = 0; k < cur; k++) taken.add(G.edges[T[k].at + '>' + T[k + 1].at]);
      const nx = T[cur + 1] && (data.nodes.find(n => n.id === s.at) || {}).kind === 'decision' ? G.edges[s.at + '>' + T[cur + 1].at] : null;
      Object.keys(G.edges).forEach(k => { const g = G.edges[k]; g.classList.toggle('taken', taken.has(g) && g !== nx); g.classList.toggle('next', g === nx); });
      Object.keys(api.nodes).forEach(id => { const g = api.nodes[id];
        g.classList.toggle('cur', id === s.at); g.classList.toggle('past', !!seen[id] && id !== s.at);
        g.querySelector('.ex-algo-flow-cnt').textContent = seen[id] > 1 ? '×' + seen[id] : ''; });
      num.textContent = (cur + 1) + ' / ' + T.length; cap.textContent = s.caption || '';
      prev.disabled = cur === 0; next.disabled = cur === T.length - 1;
      const pv = cur ? T[cur - 1].vars || {} : {}, v = s.vars || {}; vars.innerHTML = '';
      Object.keys(v).forEach(k => { const c = EX.el('span', 'ex-algo-flow-var'), chg = cur && JSON.stringify(pv[k]) !== JSON.stringify(v[k]);
        if (chg) c.classList.add('chg'); c.append(EX.el('span', 'k', k), EX.el('span', 'v', Array.isArray(v[k]) ? '[' + v[k].join(', ') + ']' : String(v[k]))); vars.append(c); });
      vars.style.display = Object.keys(v).length ? '' : 'none';
      const g = api.nodes[s.at];
      if (g && sc.scrollWidth > sc.clientWidth) { const r = g.getBoundingClientRect(), R = sc.getBoundingClientRect();
        if (r.left < R.left || r.right > R.right) sc.scrollLeft += r.left - R.left - (R.width - r.width) / 2; }
      if (o.onStep) o.onStep(cur, s);
    }
    function go(i) { cur = Math.max(0, Math.min(T.length - 1, i)); paint(); }
    function hintUpd() { const more = sc.scrollWidth - sc.clientWidth - sc.scrollLeft > 4; hint.classList.toggle('on', more); }
    sc.addEventListener('scroll', hintUpd);
    let lastW = 0;
    if (window.ResizeObserver) new ResizeObserver(() => { hintUpd(); const w = el.clientWidth; if (lastW && Math.abs(w - lastW) > 40) draw(); lastW = w; }).observe(el);
    draw();
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (root.isConnected) draw(); });
    return root;
  };
})();
