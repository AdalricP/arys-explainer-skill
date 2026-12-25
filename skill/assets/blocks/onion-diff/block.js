// onion-diff: two versions of one diagram (A = theirs, B = ours) overlaid on ONE canvas; slide or blink A↔B.
// USE: EX.onionDiff(el, data, opts?) → root; root.api = {set(t 0..1), blink(on)}
// data: {a:{name?, nodes:[{id,label,note?,x?,y?}], edges:[{from,to,label?}]}, b:{same shape}}
//       ids shared across a/b. One shared layout (union of both). If every node has x,y (viewBox px) those are used.
// opts: {dir:'LR'|'TB' (default auto: LR, TB if LR would not fit), t: start 0..1 (default .5)}
// Marks: dashed box + A tag = only theirs · thick box + B tag = only ours · ≠ tag = label changed (both shown stacked).
// Auto headline: "Same wiring" when nothing is added or removed. Hover/tap a part → what differs.
// Also exposes EX.onionDiff.model(data, {dir, stacked}) and .scene(model, mode, onHover) (split-compare reuses them).
// WHEN: two versions of the same system / flow / mechanism, to see only what moves.
//   NOT: unrelated diagrams or text rows (split-compare), 3+ options (compare-table), per-aspect verdict (diff-verdict).
(function () {
  const EX = window.EX;
  let ctx;
  const tw = (s, px) => { ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = '500 ' + (px || 12.5) + 'px "Plus Jakarta Sans", sans-serif'; return ctx.measureText(s).width * 1.05; };
  const wrap = (s, n) => { s = String(s || ''); n = Math.ceil(s.length / Math.ceil(s.length / n)) + 5; const o = []; let c = ''; s.split(' ').forEach(w => { if (c && (c + ' ' + w).length > n) { o.push(c); c = w; } else c = c ? c + ' ' + w : w; }); if (c) o.push(c); return o; };
  const LH = 16;

  function diff(a, b) {
    const map = (xs, k) => new Map((xs || []).map(x => [k(x), x]));
    const ek = e => e.from + '>' + e.to, nk = n => n.id;
    const join = (A, B, same) => [...new Set([...A.keys(), ...B.keys()])].map(k => {
      const x = A.get(k) || null, y = B.get(k) || null;
      return { key: k, a: x, b: y, st: !x ? 'b' : !y ? 'a' : same(x, y) ? 'same' : 'chg' };
    });
    const nodes = join(map(a.nodes, nk), map(b.nodes, nk), (x, y) => x.label === y.label);
    const edges = join(map(a.edges, ek), map(b.edges, ek), (x, y) => (x.label || '') === (y.label || ''));
    edges.forEach(e => { const r = e.a || e.b; e.from = r.from; e.to = r.to; });
    const counts = { a: 0, b: 0, chg: 0, same: 0 };
    nodes.concat(edges).forEach(p => counts[p.st]++);
    return { nodes, edges, counts };
  }

  function place(d, N, dir, fixed, avail) {
    const P = 16, lr = dir === 'LR', rank = new Map(), V = new Map(), chain = new Map();
    const lw = e => Math.max(0, ...[e.a, e.b].filter(Boolean).map(x => x.label ? tw(x.label, 11.5) : 0));
    let W = 0, H = 0;
    const G = k => N.get(k) || V.get(k);
    if (fixed) {
      const fit = k => {
        const x0 = Math.min(...d.nodes.map(n => n.px * k - n.w / 2)), y0 = Math.min(...d.nodes.map(n => n.py - n.h / 2));
        W = 0; H = 0;
        d.nodes.forEach(n => { n.x = n.px * k - x0 + P; n.y = n.py - y0 + P + 8; W = Math.max(W, n.x + n.w / 2 + P); H = Math.max(H, n.y + n.h / 2 + P); });
        return !d.nodes.some((a, i) => d.nodes.some((b, j) => j > i && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 10 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 10));
      };
      let k = 1;   // narrow screen: squeeze x until it fits or boxes would touch
      fit(1);
      while (avail && W > avail && k > .5 && fit(k - .05)) k -= .05;
      fit(k);
    } else {
      const adj = new Map(d.nodes.map(n => [n.key, []])), seen = new Map(), fwd = [];
      d.edges.forEach(e => { if (e.from !== e.to) adj.get(e.from).push(e); });
      const dfs = u => { seen.set(u, 1); adj.get(u).forEach(e => { const s = seen.get(e.to); if (s === 1) return; fwd.push(e); if (!s) dfs(e.to); }); seen.set(u, 2); };
      d.nodes.forEach(n => { if (!seen.get(n.key)) dfs(n.key); });
      d.nodes.forEach(n => rank.set(n.key, 0));
      for (let i = 0; i < d.nodes.length; i++) fwd.forEach(e => rank.set(e.to, Math.max(rank.get(e.to), rank.get(e.from) + 1)));
      const L = [], segs = [], put = (k, r) => (L[r] = L[r] || []).push(k);
      d.nodes.forEach(n => put(n.key, rank.get(n.key)));
      fwd.forEach(e => {
        const ids = [e.from];
        for (let r = rank.get(e.from) + 1; r < rank.get(e.to); r++) { const k = 'v:' + e.key + ':' + r; V.set(k, { key: k, w: lr ? 8 : 26, h: lr ? 26 : 8 }); put(k, r); ids.push(k); }
        ids.push(e.to); chain.set(e.key, ids);
        for (let i = 1; i < ids.length; i++) segs.push([ids[i - 1], ids[i]]);
      });
      const at = new Map(), idx = () => L.forEach(l => (l || []).forEach((k, i) => at.set(k, i - (l.length - 1) / 2)));
      idx();
      for (let it = 0; it < 8; it++) {
        const down = it % 2 === 0;
        L.map((_, r) => down ? r : L.length - 1 - r).forEach(r => {
          const l = L[r] || [], bc = new Map(l.map(k => {
            const nb = segs.filter(s => s[down ? 1 : 0] === k).map(s => at.get(s[down ? 0 : 1]));
            return [k, nb.length ? nb.reduce((a, v) => a + v, 0) / nb.length : at.get(k)];
          }));
          l.sort((x, y) => bc.get(x) - bc.get(y)); idx();
        });
      }
      const gapIn = lr ? 22 : 22, span = l => l.reduce((s, k) => s + (lr ? G(k).h : G(k).w), 0) + gapIn * (l.length - 1);
      const cross = Math.max(...L.map(l => span(l || [])));
      let m = P;
      L.forEach((l, r) => {
        const thick = Math.max(...l.map(k => lr ? G(k).w : G(k).h));
        let c = P + (cross - span(l)) / 2;
        l.forEach(k => { const n = G(k); if (lr) { n.x = m + thick / 2; n.y = c + n.h / 2 + 8; c += n.h + gapIn; } else { n.y = m + thick / 2 + 8; n.x = c + n.w / 2; c += n.w + gapIn; } });
        const lab = Math.max(0, ...d.edges.filter(e => rank.get(e.from) === r && chain.has(e.key)).map(lw));
        m += thick + (lr ? Math.max(48, lab + 28) : (lab ? 64 : 48));
      });
      W = Math.max(...d.nodes.map(n => n.x + n.w / 2)) + P; H = Math.max(...d.nodes.map(n => n.y + n.h / 2)) + P;
    }
    const bez = (p0, p1, p2, p3) => [(p0[0] + 3 * p1[0] + 3 * p2[0] + p3[0]) / 8, (p0[1] + 3 * p1[1] + 3 * p2[1] + p3[1]) / 8];
    d.edges.forEach(e => {
      const s = N.get(e.from), t = N.get(e.to);
      let path, mid, c2, end;
      if (chain.has(e.key)) {
        const ids = chain.get(e.key), pts = ids.map((k, i) => { const n = G(k); return lr ? [n.x + (i === 0 ? n.w / 2 : i === ids.length - 1 ? -n.w / 2 : 0), n.y] : [n.x, n.y + (i === 0 ? n.h / 2 : i === ids.length - 1 ? -n.h / 2 : 0)]; });
        path = 'M' + pts[0];
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], c = lr ? (a[0] + b[0]) / 2 : (a[1] + b[1]) / 2;
          const p1 = lr ? [c, a[1]] : [a[0], c], p2 = lr ? [c, b[1]] : [b[0], c];
          path += 'C' + p1 + ' ' + p2 + ' ' + b;
          if (i === 1) mid = bez(a, p1, p2, b);
          c2 = p2; end = b;
        }
      } else {
        const clip = (b, q) => { const dx = q.x - b.x, dy = q.y - b.y, k = Math.min((b.w / 2 + 2) / Math.abs(dx || 1e-6), (b.h / 2 + 2) / Math.abs(dy || 1e-6)); return [b.x + dx * k, b.y + dy * k]; };
        const p0 = clip(s, t), p3 = clip(t, s);
        const bend = fixed ? 0 : 40, dx = p3[0] - p0[0], dy = p3[1] - p0[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len * bend, ny = dx / len * bend;
        const p1 = [p0[0] + dx / 3 + nx, p0[1] + dy / 3 + ny], p2 = [p0[0] + dx * 2 / 3 + nx, p0[1] + dy * 2 / 3 + ny];
        path = 'M' + p0 + 'C' + p1 + ' ' + p2 + ' ' + p3; mid = bez(p0, p1, p2, p3); c2 = p2; end = p3;
        if (!fixed) { H = Math.max(H, p1[1] + 20, p2[1] + 20); W = Math.max(W, p1[0] + 20, p2[0] + 20); }
      }
      const ax = end[0] - c2[0], ay = end[1] - c2[1], al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al;
      e.path = path; e.mid = mid;
      e.head = 'M' + end + 'L' + [end[0] - ux * 8 - uy * 4, end[1] - uy * 8 + ux * 4] + 'L' + [end[0] - ux * 8 + uy * 4, end[1] - uy * 8 - ux * 4] + 'Z';
    });
    return { W: Math.ceil(W), H: Math.ceil(H) };
  }

  function model(data, o) {
    o = o || {};
    const d = diff(data.a, data.b), names = { a: data.a.name || 'theirs', b: data.b.name || 'ours' };
    d.nodes.forEach(n => {
      const wl = o.avail && o.avail < 480 ? 16 : 26, la = n.a ? wrap(n.a.label, wl) : [], lb = n.b ? wrap(n.b.label, wl) : [];
      n.lines = { a: la, b: lb };
      const all = la.concat(lb);
      n.w = Math.max(72, Math.max(...all.map(s => tw(s))) + 24);
      const rows = n.st === 'chg' && o.stacked ? la.length + lb.length : Math.max(la.length, lb.length);
      n.h = rows * LH + 14 + (n.st === 'chg' && o.stacked ? 6 : 0);
      const src = n.b && n.b.x != null ? n.b : n.a;
      if (src && src.x != null) { n.px = src.x; n.py = src.y; }
    });
    const N = new Map(d.nodes.map(n => [n.key, n])), fixed = d.nodes.every(n => n.px != null);
    d.edges = d.edges.filter(e => N.has(e.from) && N.has(e.to));
    let dir = o.dir === 'TB' ? 'TB' : 'LR', box = place(d, N, dir, fixed, o.avail);
    if (!fixed && o.dir === 'auto' && o.avail && box.W > o.avail) {
      const tb = place(d, N, 'TB', fixed), sc = b => Math.min(1, o.avail / b.W);
      if (sc(tb) > sc(box) + .05 && tb.H * sc(tb) < 1000) { box = tb; dir = 'TB'; } else box = place(d, N, 'LR', fixed);
    }
    const W = box.W, H = box.H;
    return { d, N, W, H, dir, names, stacked: !!o.stacked, ew: o.avail && o.avail < 480 ? 12 : 40 };
  }

  const TAG = { a: 'A', b: 'B', chg: '≠' };
  // mode: 'onion' (both, stacked labels) | 'a' | 'b' (one side; missing parts drawn as empty slots)
  function scene(M, mode, onHover) {
    const svg = EX.svg('svg', { viewBox: '0 0 ' + M.W + ' ' + M.H, class: 'ex-onion-diff-svg', role: 'img' });
    const parts = new Map(), gE = EX.svg('g'), gN = EX.svg('g');
    svg.append(gE, gN);
    const side = mode === 'onion' ? null : mode;
    const op = st => mode === 'onion' && (st === 'a' || st === 'b') ? ' op-' + st : '';
    const text = (g, lines, x, y, cls) => lines.forEach((s, i) => { const t = EX.svg('text', { x, y: y + i * LH, class: cls || '' }); t.textContent = s; g.append(t); });
    const hook = (g, key, p) => {
      parts.set(key, g); g.__p = p;
      g.addEventListener('pointerenter', () => onHover && onHover(key, p));
      g.addEventListener('pointerleave', () => onHover && onHover(null));
      g.addEventListener('click', e => { e.stopPropagation(); onHover && onHover(key, p, true); });
    };
    M.d.edges.forEach(e => {
      if (side && !e[side]) return;
      const g = EX.svg('g', { class: 'ex-od-edge st-' + e.st + op(e.st) });
      g.append(EX.svg('path', { d: e.path, class: 'hit' }), EX.svg('path', { d: e.path, class: 'ln' }), EX.svg('path', { d: e.head, class: 'hd' }));
      const la = e.a && e.a.label, lb = e.b && e.b.label;
      const ew = s => wrap(s, M.ew), tl = (ls, y, c) => ls.forEach((s, i) => { const t = EX.svg('text', { x: e.mid[0], y: y + i * 13, class: c }); t.textContent = s; g.append(t); });
      if (e.st === 'chg' && !side) {
        const A2 = [la || '—'], B2 = [lb || '—'];
        tl(A2, e.mid[1] - 4 - (A2.length - 1) * 13, 'el ea op-a');
        tl(B2, e.mid[1] + 10, 'el eb op-b');
      } else {
        const l = side ? e[side].label : la || lb;
        if (l) { const L2 = ew(l); tl(L2, e.mid[1] + 4 - (L2.length - 1) * 6.5, 'el'); }
      }
      gE.append(g); hook(g, 'e:' + e.key, e);
    });
    M.d.nodes.forEach(n => {
      const slot = side && !n[side];
      const g = EX.svg('g', { class: 'ex-od-node st-' + n.st + op(n.st) + (slot ? ' slot' : ''), tabindex: '0' });
      const x = n.x - n.w / 2, y = n.y - n.h / 2;
      g.append(EX.svg('rect', { x, y, width: n.w, height: n.h, rx: 4, class: 'bx' }));
      if (!slot) {
        if (n.st === 'chg' && !side) {
          const na = n.lines.a.length;
          text(g, n.lines.a, n.x, y + 7 + LH * .78, 'nl op-a');
          g.append(EX.svg('line', { x1: x + 8, x2: x + n.w - 8, y1: y + 10 + na * LH, y2: y + 10 + na * LH, class: 'dv' }));
          text(g, n.lines.b, n.x, y + 13 + na * LH + LH * .78, 'nl op-b');
        } else {
          const ls = side ? n.lines[side] : (n.lines.b.length ? n.lines.b : n.lines.a);
          text(g, ls, n.x, n.y - (ls.length - 1) * LH / 2 + 4.5, 'nl');
        }
        if (n.st !== 'same') {
          const tg = EX.svg('g', { class: 'tg' });
          tg.append(EX.svg('rect', { x: x + n.w - 9, y: y - 7, width: 16, height: 14, rx: 2 }));
          text(tg, [TAG[n.st]], x + n.w - 1, y + 3.5);
          g.append(tg);
        }
      }
      gN.append(g); hook(g, 'n:' + n.key, n);
    });
    return { svg, parts };
  }

  function describe(M, p) {
    const A = M.names.a, B = M.names.b, lab = n => (n.b || n.a).label;
    const head = p.from ? lab(M.N.get(p.from)) + ' → ' + lab(M.N.get(p.to)) : p.st === 'chg' ? 'relabelled' : lab(p);
    const L = x => x ? (x.label || '(no label)') : '';
    const what = p.st === 'same' ? 'same in both' : p.st === 'a' ? 'only in ' + A : p.st === 'b' ? 'only in ' + B
      : A + ': ' + L(p.a) + '  →  ' + B + ': ' + L(p.b);
    const note = [p.a && p.a.note, p.b && p.b.note].filter(Boolean).filter((v, i, s) => s.indexOf(v) === i).join(' · ');
    return { head, what, note };
  }
  function headline(M) {
    const c = M.d.counts, n = st => M.d.nodes.filter(x => x.st === st).length, e = st => M.d.edges.filter(x => x.st === st).length;
    if (!c.a && !c.b) return c.chg ? 'Same wiring · only ' + c.chg + ' label' + (c.chg > 1 ? 's' : '') + ' differ' : 'Identical';
    const pl = (k, w) => k + ' ' + w + (k === 1 ? '' : (w === 'box' ? 'es' : 's'));
    const main = [n('b') && 'adds ' + pl(n('b'), 'box'), n('a') && 'drops ' + n('a'), n('chg') && 'relabels ' + n('chg')].filter(Boolean).join(', ');
    const ar = [e('b') && '+' + e('b'), e('a') && '−' + e('a'), e('chg') && e('chg') + ' relabelled'].filter(Boolean).join(', ');
    return (main ? M.names.b + ' ' + main : 'Same boxes') + (ar ? ' · arrows: ' + ar : '');
  }

  EX.onionDiff = function (el, data, opts) {
    opts = opts || {};
    const root = EX.el('div', 'ex-onion-diff');
    el.append(root);
    const M = model(data, { dir: opts.dir || 'auto', avail: el.clientWidth || 900, stacked: true });
    const head = EX.el('div', 'ex-onion-diff-head', headline(M));
    const box = EX.el('div', 'ex-onion-diff-box');
    const info = EX.el('div', 'ex-onion-diff-info');
    const setInfo = p => {
      info.innerHTML = '';
      if (!p) { info.append(EX.el('span', 'mute', 'hover a part to see what differs')); return; }
      const x = describe(M, p);
      info.append(EX.el('b', null, x.head), EX.el('span', null, ' · ' + x.what));
      if (x.note) info.append(EX.el('span', 'mute', ' · ' + x.note));
    };
    let pinned = null, cur = null;
    const sc = scene(M, 'onion', (k, p, click) => {
      if (click) pinned = pinned === k ? null : k;
      const show = k && !click ? k : pinned;
      if (cur) sc.parts.get(cur).classList.remove('on');
      cur = show; if (cur) sc.parts.get(cur).classList.add('on');
      setInfo(cur ? sc.parts.get(cur).__p : null);
    });
    sc.svg.style.maxWidth = Math.round(M.W * 1.1) + 'px';
    sc.svg.style.minWidth = Math.round(M.W * .66) + 'px';
    box.append(sc.svg);
    box.addEventListener('click', () => { pinned = null; if (cur) sc.parts.get(cur).classList.remove('on'); cur = null; setInfo(null); });
    const ctl = EX.el('div', 'ex-onion-diff-ctl');
    const endA = EX.el('button', 'end a'), endB = EX.el('button', 'end b');
    endA.append(EX.el('i', null, 'A'), EX.el('span', null, M.names.a));
    endB.append(EX.el('i', null, 'B'), EX.el('span', null, M.names.b));
    const sl = EX.el('input'); sl.type = 'range'; sl.min = 0; sl.max = 100; sl.setAttribute('aria-label', 'fade ' + M.names.a + ' to ' + M.names.b);
    const bl = EX.el('button', 'blink', 'blink');
    endA.type = endB.type = bl.type = 'button';
    ctl.append(endA, sl, endB, bl);
    const key = EX.el('div', 'ex-onion-diff-key');
    [['a', 'A', 'only in ' + M.names.a], ['b', 'B', 'only in ' + M.names.b], ['chg', '≠', 'changed']].forEach(([c, g, t]) => {
      if (!M.d.counts[c]) return;
      const s = EX.el('span', 'k ' + c); s.append(EX.el('i', null, g), document.createTextNode(t)); key.append(s);
    });
    root.append(head, box, info, ctl, key);
    function set(t) {
      t = Math.max(0, Math.min(1, t)); sl.value = Math.round(t * 100);
      root.style.setProperty('--oa', (1 - .85 * t).toFixed(3)); root.style.setProperty('--ob', (.15 + .85 * t).toFixed(3));
      root.dataset.side = t < .34 ? 'a' : t > .66 ? 'b' : 'both';
    }
    let timer = 0, keep = .5;
    function blink(on) {
      clearInterval(timer); timer = 0; bl.classList.toggle('on', !!on); bl.textContent = on ? 'stop' : 'blink';
      if (on) { keep = sl.value / 100; let s = 0; set(0); timer = setInterval(() => { s = 1 - s; set(s); if (!root.isConnected) clearInterval(timer); }, 700); }
      else set(keep);
    }
    sl.oninput = () => { if (timer) blink(false); set(sl.value / 100); };
    endA.onclick = () => { if (timer) blink(false); set(0); };
    endB.onclick = () => { if (timer) blink(false); set(1); };
    bl.onclick = () => blink(!timer);
    set(opts.t != null ? opts.t : .5); setInfo(null);
    root.api = { set, blink };
    return root;
  };
  EX.onionDiff.model = model;
  EX.onionDiff.scene = scene;
  EX.onionDiff.describe = describe;
  EX.onionDiff.headline = headline;
})();
