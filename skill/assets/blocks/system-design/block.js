// system-design: a real system-design diagram: typed parts (db cylinder, queue pipe, client screen...), zones, sync/async/data arrows with verbs.
// USE: EX.systemDesign(el, data, opts?) → root element; .api = {select(id), link(i), step(n), clear()}
// data: {zones?:[{id,label,kind?:'machine'|'network'|'cloud'|'repo'}], parts:[{id, kind:'client'|'service'|'worker'|'db'|'queue'|'cache'|'store'|'external'|'agent'|'file', label, sub?, zone?, note?, file?, x?, y?}],
//        links:[{from, to, label, kind?:'sync'|'async'|'data', note?}]}   sync = solid arrow (waits), async = dashed open head (fire and forget), data = thin dotted (reads/writes)
//   note + file show on hover/tap; x,y = manual top-left px; layer = force flow column. Zones are columns (LR) or bands (TB), laid out by flow.
// opts: {dir:'LR'|'TB' (default LR; TB under 560px), zones:'cols'|'bands' (default cols; bands = zones as rows when cols is too wide), flow:[link indexes] step through a request with ← → and a caption, select:id}
// WHEN: SWE / infra: what runs where and how a request travels (web app, agent pipeline, local tool + server). NOT: generic boxes (node-graph), time order (sequence), folders (file-map).
(function () {
  const EX = window.EX;
  const tw = (s, px, w) => { const c = tw.c || (tw.c = document.createElement('canvas').getContext('2d'));
    c.font = (w || 500) + ' ' + px + 'px ' + EX.css('--ui'); return c.measureText(s).width * 1.06 + 2; };
  const XW = { agent: 18, queue: 34, file: 8, worker: 22, store: 18, client: 6 }, XH = { db: 12, client: 10, agent: 6, store: 4 };
  const ZP = 14, PAD = 16, KINDS = { sync: 'call, waits for the reply', async: 'fire and forget', data: 'reads / writes data' };

  function sizeOf(p) {
    p.w = Math.max(100, tw(p.label, 13, 600) + 28 + (XW[p.kind] || 0), p.sub ? tw(p.sub, 11) + 28 + (XW[p.kind] || 0) : 0);
    p.h = (p.sub ? 54 : 42) + (XH[p.kind] || 0);
  }
  function shape(p, g) {
    const w = p.w, h = p.h, S = (t, a, c) => { const e = EX.svg(t, a); e.setAttribute('class', c || 'sd-sh'); g.append(e); return e; };
    let off = 0;
    switch (p.kind) {
      case 'db': { const r = 7; off = r / 2;
        S('path', { d: `M0 ${r}A${w / 2} ${r} 0 0 1 ${w} ${r}V${h - r}A${w / 2} ${r} 0 0 1 0 ${h - r}Z` });
        S('path', { d: `M0 ${r}A${w / 2} ${r} 0 0 0 ${w} ${r}` }, 'sd-ln'); break; }
      case 'queue':
        S('rect', { width: w, height: h, rx: 6 }); S('path', { d: `M17 2V${h - 2}M${w - 17} 2V${h - 2}` }, 'sd-ln');
        S('path', { d: `M6 ${h / 2 - 5}L11 ${h / 2}L6 ${h / 2 + 5}M${w - 12} ${h / 2 - 5}L${w - 7} ${h / 2}L${w - 12} ${h / 2 + 5}` }, 'sd-ln'); break;
      case 'cache': S('rect', { width: w, height: h, rx: 4 }); S('path', { d: `M${w - 18} 0H${w}V18Z` }, 'sd-mk'); break;
      case 'store': off = 3; S('path', { d: `M0 0H${w}L${w - 9} ${h}H9Z` }); S('path', { d: `M1 8H${w - 1}` }, 'sd-ln'); break;
      case 'file': off = 3; S('path', { d: `M0 0H${w - 12}L${w} 12V${h}H0Z` }); S('path', { d: `M${w - 12} 0V12H${w}` }, 'sd-ln'); break;
      case 'worker': S('path', { d: `M12 0H${w - 12}L${w} ${h / 2}L${w - 12} ${h}H12L0 ${h / 2}Z` }); break;
      case 'client': off = 7; S('rect', { width: w, height: h, rx: 4 }); S('path', { d: `M0 14H${w}` }, 'sd-ln');
        [8, 15, 22].forEach(x => S('circle', { cx: x, cy: 7, r: 2 }, 'sd-mk')); break;
      case 'external': S('rect', { width: w, height: h, rx: 6 });
        S('path', { d: 'M0 9a3 3 0 0 1 1-5.8a4 4 0 0 1 7.6 .8a2.6 2.6 0 0 1-.6 5z', transform: `translate(${w - 22} 5) scale(1.2)` }, 'sd-ln'); break;
      case 'agent': S('rect', { width: w, height: h, rx: 4 }); S('rect', { x: 3, y: 3, width: w - 6, height: h - 6, rx: 2 }, 'sd-ln');
        S('circle', { cx: 13, cy: 14, r: 3.2 }, 'sd-mk'); S('path', { d: 'M7 25a6 6 0 0 1 12 0z' }, 'sd-mk'); break;
      default: S('rect', { width: w, height: h, rx: 4 });
    }
    const cy = h / 2 + off, T = (t, y, c) => { const e = EX.svg('text', { x: w / 2, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }); e.setAttribute('class', c); e.textContent = t; g.append(e); };
    T(p.label, p.sub ? cy - 7 : cy, 'sd-l'); if (p.sub) T(p.sub, cy + 9, 'sd-s');
  }

  EX.systemDesign = function (el, data, opts) {
    opts = opts || {};
    const LR = opts.dir ? opts.dir !== 'TB' : (el.clientWidth || innerWidth) >= 560;
    const parts = data.parts.map(p => Object.assign({}, p)), links = data.links.map(l => Object.assign({ kind: 'sync' }, l));
    const by = {}; parts.forEach((p, i) => { by[p.id] = p; p.i = i; sizeOf(p); });
    const zones = (data.zones || []).map(z => Object.assign({ kind: 'machine' }, z)), zby = {}; zones.forEach(z => zby[z.id] = z);
    // 1 flow layers (longest path, back edges dropped)
    const out = {}; parts.forEach(p => out[p.id] = []); links.forEach(l => out[l.from].push(l));
    const st = {};
    const walk = id => { st[id] = 1; out[id].forEach(l => { if (st[l.to] === 1) l.back = true; else if (!st[l.to]) walk(l.to); }); st[id] = 2; };
    parts.forEach(p => { if (!st[p.id]) walk(p.id); }); parts.forEach(p => p.L = 0);
    for (let k = 0; k < parts.length; k++) links.forEach(l => { if (!l.back && l.kind !== 'data' && by[l.to].L < by[l.from].L + 1) by[l.to].L = by[l.from].L + 1; });
    // a data link only places its target when nothing else does (stores sit beside their callers, not after every reader)
    const ranked = new Set(links.filter(l => !l.back && l.kind !== 'data').map(l => l.to));
    for (let k = 0; k < parts.length; k++) parts.forEach(p => { if (ranked.has(p.id)) return; const ins = links.filter(l => !l.back && l.to === p.id && l.kind === 'data');
      if (ins.length) p.L = Math.min(...ins.map(l => by[l.from].L)) + 1; });
    parts.forEach(p => { if (p.layer != null) p.L = p.layer; });
    // 2 zone order; stacks = (zone, layer)
    const zid = p => zby[p.zone] ? p.zone : '_', minL = {};
    parts.forEach(p => { minL[zid(p)] = Math.min(minL[zid(p)] == null ? 99 : minL[zid(p)], p.L); });
    const order = zones.map(z => z.id).filter(id => minL[id] != null);
    if (minL._ != null) { let at = order.findIndex(id => minL[id] > minL._); if (at < 0) at = order.length; order.splice(at, 0, '_'); }
    const Mz = p => LR ? p.w : p.h, Cz = p => LR ? p.h : p.w, gapC = LR ? 46 : 34, zl = z => tw(z.label + '  ' + z.kind, 12, 600);
    const lwBetween = (f, g) => Math.max(0, ...links.filter(l => f(by[l.from]) && g(by[l.to]) || f(by[l.to]) && g(by[l.from])).map(l => tw(l.label || '', 11) + 20));
    // 3 positions. bands=false: zones are blocks left to right (top to bottom on phone); bands=true: zones are rows, columns are shared flow layers
    const avail = (el.clientWidth || innerWidth) - 2 * (PAD + ZP) - 4;
    function lay(bands) {
      const cols = []; order.forEach(z => { [...new Set(parts.filter(p => zid(p) === z).map(p => p.L))].sort((a, b) => a - b)
        .forEach(L => { let rows = [[]], w = 0; parts.filter(p => zid(p) === z && p.L === L).forEach(p => {       // phone: wrap a wide stack into more rows
            const pr = rows[rows.length - 1][rows[rows.length - 1].length - 1];
            if (!LR && pr && w + Math.max(gapC, lwBetween(x => x === pr, y => y === p) + 4) + p.w > avail) { rows.push([]); w = 0; } rows[rows.length - 1].push(p); w += (w ? Math.max(gapC, lwBetween(x => x === pr, y => y === p) + 4) : 0) + p.w; });
          rows.forEach(ps => { const c = { z, L, ps }; ps.forEach(p => p.col = c); c.M = Math.max(...ps.map(Mz)); cols.push(c); }); }); });
      const gb = (p, q) => LR ? gapC : Math.max(gapC, lwBetween(x => x === p, y => y === q) + 4), span = c => c.ps.reduce((s, p, j) => s + Cz(p) + (j ? gb(c.ps[j - 1], p) : 0), 0), pc = LR ? PAD + (zones.length ? 20 : 0) : PAD;
      if (!bands) {
        if (LR) order.forEach(z => { const z0 = zby[z]; if (!z0) return; const cs = cols.filter(c => c.z === z);
          const wz = cs.reduce((s, c) => s + c.M, 0) + 90 * (cs.length - 1) + 24, need = zl(z0) + 24; if (wz < need) cs[cs.length - 1].M += need - wz; });
        let m = PAD + (zones.length ? ZP : 0); const maxS = Math.max(...cols.map(span));
        cols.forEach((c, k) => { c.m = m; c.lo = pc; c.hi = pc + maxS; const b = cols[k + 1]; if (b) m += c.M + (LR ? Math.max(66, lwBetween(p => p.col === c, p => p.col === b) + 12) : 62)
          + (c.z !== b.z ? 8 + (zby[c.z] ? ZP : 0) + (zby[b.z] ? ZP : 0) + (LR ? 0 : 18) : 0); });
      } else {
        const Ls = [...new Set(parts.map(p => p.L))].sort((a, b) => a - b); let m = PAD + ZP, cs = pc;
        Ls.forEach((L, k) => { const st = cols.filter(c => c.L === L), M = Math.max(...st.map(c => c.M)); st.forEach(c => { c.m = m; c.M = M; });
          if (Ls[k + 1] != null) m += M + Math.max(66, lwBetween(p => p.L === L, p => p.L === Ls[k + 1]) + 12); });
        order.forEach(z => { const st = cols.filter(c => c.z === z), sp = Math.max(...st.map(span)); st.forEach(c => { c.lo = cs; c.hi = cs + sp; }); cs += sp + (zby[z] ? 2 * ZP + 26 : 30); });
      }
      const place = c => { let q = c.start; c.ps.forEach((p, j) => { if (j) q += gb(c.ps[j - 1], p); p.cc = q + Cz(p) / 2; q += Cz(p); }); };
      cols.forEach(c => { c.start = c.lo + (c.hi - c.lo - span(c)) / 2; place(c); });
      const nbr = p => links.filter(l => by[l.from] === p || by[l.to] === p).map(l => by[l.from] === p ? by[l.to] : by[l.from]).filter(q => q.col !== p.col);
      for (let it = 0; it < 4; it++) cols.forEach(c => { if (c.ps.length > 1) { c.ps.forEach(p => { const n = nbr(p); p.b = n.length ? n.reduce((s, q) => s + q.cc, 0) / n.length : p.cc; });
          c.ps.sort((a, b) => a.b - b.b || a.i - b.i); place(c); }
        const ns = c.ps.flatMap(nbr); if (ns.length) { const want = ns.reduce((s, q) => s + q.cc, 0) / ns.length - span(c) / 2; c.start = Math.max(c.lo, Math.min(c.hi - span(c), want)); place(c); } });
      parts.forEach(p => { if (LR) { p.x = p.col.m + (p.col.M - p.w) / 2; p.y = p.cc - p.h / 2; } else { p.y = p.col.m + (p.col.M - p.h) / 2; p.x = p.cc - p.w / 2; } });
      data.parts.forEach((d, i) => { if (d.x != null) parts[i].x = d.x; if (d.y != null) parts[i].y = d.y; });
      const zb = zones.filter(z => minL[z.id] != null).map(z => { const ps = parts.filter(p => p.zone === z.id);
        const x0 = Math.min(...ps.map(p => p.x)) - ZP, y0 = Math.min(...ps.map(p => p.y)) - ZP - 18, x1 = Math.max(...ps.map(p => p.x + p.w)) + ZP, y1 = Math.max(...ps.map(p => p.y + p.h)) + ZP;
        return { z, x: x0, y: y0, w: Math.max(x1 - x0, zl(z) + 20), h: y1 - y0 }; });
      return { zb, W: Math.max(...parts.map(p => p.x + p.w), ...zb.map(b => b.x + b.w)) + PAD, H: Math.max(...parts.map(p => p.y + p.h), ...zb.map(b => b.y + b.h)) + PAD };
    }
    let bands = false; if (LR && zones.length > 1) bands = opts.zones ? opts.zones === 'bands' : lay(false).W > avail + 60 && lay(true).W <= avail + 60;
    const { zb, W, H } = lay(bands);

    // 4 ports and paths
    const ends = {}; const sideOf = (a, b) => {
      const hz = a.x + a.w + 8 < b.x || b.x + b.w + 8 < a.x, vt = a.y + a.h + 8 < b.y || b.y + b.h + 8 < a.y, H0 = LR ? (hz || !vt) : (!vt && hz);
      return H0 ? (a.x < b.x ? ['E', 'W'] : ['W', 'E']) : (a.y < b.y ? ['S', 'N'] : ['N', 'S']); };
    links.forEach((l, i) => { const a = by[l.from], b = by[l.to]; if (a === b) return; const s = sideOf(a, b); l.s = s;
      [[a, s[0], b], [b, s[1], a]].forEach(([p, sd, o]) => { const k = p.id + sd; (ends[k] = ends[k] || []).push({ l, p, sd, key: sd === 'E' || sd === 'W' ? o.y + o.h / 2 : o.x + o.w / 2 }); }); });
    Object.values(ends).forEach(arr => { arr.sort((u, v) => u.key - v.key); arr.forEach((e, j) => { const t = (j + 1) / (arr.length + 1), p = e.p;
      const pt = e.sd === 'E' ? [p.x + p.w, p.y + 5 + (p.h - 10) * t] : e.sd === 'W' ? [p.x, p.y + 5 + (p.h - 10) * t] : e.sd === 'S' ? [p.x + 5 + (p.w - 10) * t, p.y + p.h] : [p.x + 5 + (p.w - 10) * t, p.y];
      (e.l.pts = e.l.pts || {})[e.p === by[e.l.from] && e.sd === e.l.s[0] ? 'a' : 'b'] = pt; }); });

    // 5 draw
    const root = EX.el('div', 'ex-system-design'), hint = EX.el('div', 'sd-hint', 'drag sideways →'), box = EX.el('div', 'sd-scroll'), info = EX.el('div', 'sd-info');
    const svg = EX.svg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img' }); box.append(svg);
    const gz = EX.svg('g'), gl = EX.svg('g'), gp = EX.svg('g'); svg.append(gz, gp, gl);
    zb.forEach(b => { const g = EX.svg('g'); g.setAttribute('class', 'sd-zone z-' + b.z.kind);
      g.append(EX.svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 4 }));
      const t = EX.svg('text', { x: b.x + 10, y: b.y + 14 }); t.textContent = b.z.label + '  '; const k = EX.svg('tspan'); k.setAttribute('class', 'sd-zk'); k.textContent = b.z.kind; t.append(k); g.append(t); gz.append(g); });
    const lel = links.map((l, i) => { if (!l.pts) return null; const A = l.pts.a, B = l.pts.b, hz = l.s[0] === 'E' || l.s[0] === 'W', g = EX.svg('g');
      g.setAttribute('class', 'sd-link ' + l.kind); const dir = { E: [-1, 0], W: [1, 0], N: [0, 1], S: [0, -1] }[l.s[1]];
      const U = hz ? 0 : 1, V = 1 - U, sg = Math.sign(B[U] - A[U]) || 1, pt = (u, v) => hz ? [u, v] : [v, u], k = Math.max(26, Math.abs(B[U] - A[U]) / 2);
      let c1 = pt(A[U] + k * sg, A[V]), c2 = pt(B[U] - k * sg, B[V]), d = `M${A}C${c1} ${c2} ${B}`, mid = [(A[0] + 3 * c1[0] + 3 * c2[0] + B[0]) / 8, (A[1] + 3 * c1[1] + 3 * c2[1] + B[1]) / 8];
      const bl = parts.filter(q => q !== by[l.from] && q !== by[l.to] && [.2, .35, .5, .65, .8].some(t => { const u = A[U] + (B[U] - A[U]) * t, v = A[V] + (B[V] - A[V]) * t, r = hz ? [u, v] : [v, u];
        return r[0] > q.x - 6 && r[0] < q.x + q.w + 6 && r[1] > q.y - 6 && r[1] < q.y + q.h + 6; }));
      if (bl.length) { const lo = Math.min(...bl.map(q => hz ? q.y : q.x)), hi = Math.max(...bl.map(q => hz ? q.y + q.h : q.x + q.w)), mu = (Math.min(...bl.map(q => hz ? q.x : q.y)) + Math.max(...bl.map(q => hz ? q.x + q.w : q.y + q.h))) / 2;
        const lim = (hz ? H : W) - 14; let off = (lo + hi) / 2 < (A[V] + B[V]) / 2 + 1 ? hi + 16 : lo - 16; if (off > lim) off = lo - 16; if (off < 14) off = hi + 16;
        const kk = Math.abs(mu - A[U]) * .5 + 10, k2 = Math.abs(B[U] - mu) * .5 + 10;
        d = `M${A}C${pt(A[U] + kk * sg, A[V])} ${pt(mu - kk * sg, off)} ${pt(mu, off)}C${pt(mu + k2 * sg, off)} ${pt(B[U] - k2 * sg, B[V])} ${B}`; c1 = c2 = null; mid = pt(mu, off); }
      const hs = l.kind === 'data' ? 5 : 8;
      const pe = [B[0] + dir[0] * hs, B[1] + dir[1] * hs], n = [-dir[1], dir[0]], wing = l.kind === 'sync' ? 4.5 : hs * .7;
      const hit = EX.svg('path', { d }); hit.setAttribute('class', 'sd-hit'); const ln = EX.svg('path', { d }); ln.setAttribute('class', 'sd-ln2'); g.append(hit, ln);
      g.append(l.kind === 'sync' ? EX.svg('polygon', { points: `${B} ${[pe[0] + n[0] * wing, pe[1] + n[1] * wing]} ${[pe[0] - n[0] * wing, pe[1] - n[1] * wing]}` })
        : EX.svg('polyline', { points: `${[pe[0] + n[0] * wing, pe[1] + n[1] * wing]} ${B} ${[pe[0] - n[0] * wing, pe[1] - n[1] * wing]}` }));
      if (l.label) { const grp = links.map((m, j) => j).filter(j => links[j].pts && [links[j].from, links[j].to].sort().join() === [l.from, l.to].sort().join()), tt = .5 + (grp.indexOf(i) - (grp.length - 1) / 2) * .3;
        if (grp.length > 1 && c1) mid = [0, 1].map(a => (1 - tt) ** 3 * A[a] + 3 * (1 - tt) ** 2 * tt * c1[a] + 3 * (1 - tt) * tt * tt * c2[a] + tt ** 3 * B[a]);
        const hw = tw(l.label, 11) / 2 + 4, t = EX.svg('text', { x: Math.max(hw, Math.min(W - hw, mid[0])), y: mid[1] }); t.textContent = l.label; g.append(t); }
      g.onmouseenter = () => { hov = { t: 'l', i }; paint(); }; g.onmouseleave = () => { hov = null; paint(); };
      g.onclick = e => { e.stopPropagation(); pin = same(pin, { t: 'l', i }) ? null : { t: 'l', i }; stepN = 0; paint(); };
      gl.append(g); return g; });
    const pel = {}; parts.forEach(p => { const g = EX.svg('g', { transform: `translate(${p.x} ${p.y})`, tabindex: 0, role: 'button', 'aria-label': p.label });
      g.setAttribute('class', 'sd-part k-' + p.kind); shape(p, g); pel[p.id] = g;
      g.onmouseenter = () => { hov = { t: 'p', id: p.id }; paint(); }; g.onmouseleave = () => { hov = null; paint(); };
      const tog = e => { e.stopPropagation(); pin = same(pin, { t: 'p', id: p.id }) ? null : { t: 'p', id: p.id }; stepN = 0; paint(); };
      g.onclick = tog; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(e); } }; gp.append(g); });
    svg.onclick = () => { pin = null; stepN = 0; paint(); };

    // legend + flow + info
    const leg = EX.el('div', 'sd-legend'); const used = ['sync', 'async', 'data'].filter(k => links.some(l => l.kind === k));
    used.forEach(k => { const s = EX.el('span'), v = EX.svg('svg', { width: 34, height: 10, viewBox: '0 0 34 10' }), g = EX.svg('g'); g.setAttribute('class', 'sd-link ' + k);
      const ln = EX.svg('path', { d: 'M1 5H30' }); ln.setAttribute('class', 'sd-ln2'); g.append(ln, k === 'sync' ? EX.svg('polygon', { points: '33,5 26,1 26,9' }) : EX.svg('polyline', { points: '27,1.5 33,5 27,8.5' }));
      v.append(g); s.append(v, document.createTextNode(KINDS[k])); leg.append(s); });
    const flow = opts.flow || [], fbar = EX.el('div', 'sd-flow'), prev = EX.el('button', null, '←'), next = EX.el('button', null, '→'), cnt = EX.el('span');
    prev.type = next.type = 'button'; fbar.append(prev, next, cnt);
    let hov = null, pin = null, stepN = 0; const same = (a, b) => a && a.t === b.t && a.i === b.i && a.id === b.id;
    const cap = l => { const r = EX.el('span'); r.append(EX.el('b', null, l.label || ''), ' ', EX.el('span', 'sd-k', by[l.from].label + ' → ' + by[l.to].label + ' · ' + KINDS[l.kind])); return r; };
    function paint() {
      const cur = stepN ? { t: 'l', i: flow[stepN - 1] } : (hov || pin); info.innerHTML = '';
      Object.values(pel).forEach(g => g.classList.remove('on', 'dim')); lel.forEach(g => g && g.classList.remove('on', 'dim'));
      if (cur && cur.t === 'p') { const p = by[cur.id], touch = new Set([p.id]);
        links.forEach((l, i) => { const on = l.from === p.id || l.to === p.id; if (on) { touch.add(l.from); touch.add(l.to); } lel[i] && lel[i].classList.add(on ? 'on' : 'dim'); });
        parts.forEach(q => pel[q.id].classList.add(touch.has(q.id) ? (q === p ? 'on' : 'nb') : 'dim'));
        info.append(EX.el('b', null, p.label), EX.el('span', 'sd-k', p.kind + (p.zone && zby[p.zone] ? ' · ' + zby[p.zone].label : '')));
        if (p.file) info.append(EX.el('code', 'sd-p', p.file)); if (p.note) info.append(EX.el('span', 'sd-c', p.note));
      } else if (cur) { const l = links[cur.i];
        links.forEach((m, i) => lel[i] && lel[i].classList.add(i === cur.i ? 'on' : 'dim')); parts.forEach(q => pel[q.id].classList.add(q.id === l.from || q.id === l.to ? 'on' : 'dim'));
        info.append(cap(l)); if (l.note) info.append(EX.el('span', 'sd-c', l.note));
      } else info.append(EX.el('span', 'sd-hintline', 'hover a box for what it does · click an arrow to light both ends' + (flow.length ? ' · or step through the request with →' : '')));
      cnt.textContent = stepN ? stepN + ' / ' + flow.length : flow.length + ' steps'; prev.disabled = stepN === 0; next.disabled = stepN >= flow.length;
    }
    prev.onclick = () => { stepN = Math.max(0, stepN - 1); pin = null; paint(); };
    next.onclick = () => { stepN = Math.min(flow.length, stepN + 1); pin = null; paint(); };
    root.append(hint, box); if (flow.length) root.append(fbar); root.append(info, leg); el.append(root);
    const chk = () => hint.classList.toggle('on', box.scrollWidth > box.clientWidth + 2); chk(); setTimeout(chk, 60);
    if (window.ResizeObserver) new ResizeObserver(chk).observe(box);
    if (opts.select && by[opts.select]) pin = { t: 'p', id: opts.select };
    paint(); root.api = {
      select: id => { pin = { t: 'p', id }; stepN = 0; paint(); }, link: i => { pin = { t: 'l', i }; stepN = 0; paint(); },
      step: n => { stepN = Math.max(0, Math.min(flow.length, n)); paint(); }, clear: () => { pin = null; stepN = 0; paint(); } };
    return root;
  };
})();
