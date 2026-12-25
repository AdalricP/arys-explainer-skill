// plot: light SVG line/scatter plot, axes + labels, several series (colour + marker + dash), hover readout, optional log axes.
// USE: EX.plot(el, data, opts?) → {el, update(data)}  (call update to redraw live)
// data: {series:[{name, x:[], y:[], kind?:'line'|'scatter'|'both'(default line), color?:1-5|'hl'|'ink', marker?:'circle'|'square'|'triangle'|'diamond', dash?:bool}],
//        xlabel?, ylabel?, xlog?, ylog?, xmin?, xmax?, ymin?, ymax?}
// opts: {height=240, legend=auto (on when >1 series; true/false forces), hover=true}
// WHEN: any x-y relation: a sweep, a measured curve, a scaling law; alone or fed by live-vars / sim-canvas. NOT: bars, many points >5k, 3D.
(function () {
  const EX = window.EX, MK = ['circle', 'square', 'triangle', 'diamond'];
  const cls = c => (c === 'hl' || c === 'ink') ? c : String(c);
  function nice(lo, hi, n) {
    const raw = (hi - lo || 1) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, t = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) t.push(+v.toPrecision(12));
    return { t, step };
  }
  function fmt(v) {
    if (v === 0) return '0'; const a = Math.abs(v);
    if ((a >= 1e4 || a < 1e-2) && Math.abs(Math.log10(a) % 1) < 1e-9) { const e = String(Math.round(Math.log10(a))).replace(/[-0-9]/g, c => '\u207b\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[c === '-' ? 0 : +c + 1]); return (v < 0 ? '-' : '') + '10' + e; }
    if (a >= 1e4 || a < 1e-2) return v.toExponential(1).replace('e+', 'e').replace('.0e', 'e');
    return String(+v.toPrecision(3));
  }
  function mark(type, x, y, r, c) {
    let e;
    if (type === 'square') e = EX.svg('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r });
    else if (type === 'triangle') e = EX.svg('polygon', { points: [x, y - r * 1.2, x + r * 1.15, y + r * .9, x - r * 1.15, y + r * .9].join(' ') });
    else if (type === 'diamond') e = EX.svg('polygon', { points: [x, y - r * 1.3, x + r * 1.3, y, x, y + r * 1.3, x - r * 1.3, y].join(' ') });
    else e = EX.svg('circle', { cx: x, cy: y, r: r });
    e.setAttribute('class', 'ex-plot-mk f' + c); return e;
  }
  EX.plot = function (el, data, opts) {
    opts = opts || {};
    const root = EX.el('div', 'ex-plot'), legend = EX.el('div', 'ex-plot-legend'), svg = EX.svg('svg', { class: 'ex-plot-svg' });
    root.append(legend, svg); el.append(root);
    let D = data, sc = null;
    const H = opts.height || 240;
    function draw() {
      const W = Math.max(200, root.clientWidth || 400);
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = ''; legend.innerHTML = '';
      const S = (D.series || []).map((s, i) => Object.assign({ kind: 'line', color: (i % 5) + 1, marker: MK[i % 4] }, s));
      const L = D.ylabel ? 50 : 40, R = 12, T = 8, B = D.xlabel ? 38 : 24, pw = W - L - R, ph = H - T - B;
      // domains
      function dom(axis, log, lo, hi) {
        let a = Infinity, b = -Infinity;
        S.forEach(s => (s[axis] || []).forEach(v => { if (isFinite(v) && (!log || v > 0)) { a = Math.min(a, v); b = Math.max(b, v); } }));
        if (!isFinite(a)) { a = log ? 1 : 0; b = log ? 10 : 1; }
        if (log) { a = Math.pow(10, Math.floor(Math.log10(a) + 1e-9)); b = Math.pow(10, Math.ceil(Math.log10(b) - 1e-9)); if (a === b) b = a * 10; return [lo || a, hi || b]; }
        if (a === b) { a -= 1; b += 1; }
        const n = nice(a, b, 5).step; return [lo != null ? lo : Math.floor(a / n) * n, hi != null ? hi : Math.ceil(b / n) * n];
      }
      const xd = dom('x', D.xlog, D.xmin, D.xmax), yd = dom('y', D.ylog, D.ymin, D.ymax);
      const sx = v => L + (D.xlog ? (Math.log10(v) - Math.log10(xd[0])) / (Math.log10(xd[1]) - Math.log10(xd[0])) : (v - xd[0]) / (xd[1] - xd[0])) * pw;
      const sy = v => T + ph - (D.ylog ? (Math.log10(v) - Math.log10(yd[0])) / (Math.log10(yd[1]) - Math.log10(yd[0])) : (v - yd[0]) / (yd[1] - yd[0])) * ph;
      sc = { sx, sy, S, L, T, pw, ph, W };
      const ticks = (d, log) => log ? (() => { const t = []; for (let e = Math.round(Math.log10(d[0])); e <= Math.round(Math.log10(d[1])); e++) t.push(Math.pow(10, e)); return t; })() : nice(d[0], d[1], 5).t;
      ticks(yd, D.ylog).forEach(v => {
        const y = sy(v); svg.append(EX.svg('line', { x1: L, x2: L + pw, y1: y, y2: y, class: 'ex-plot-grid' }));
        const t = EX.svg('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = fmt(v); svg.append(t);
      });
      ticks(xd, D.xlog).forEach(v => {
        const x = sx(v); svg.append(EX.svg('line', { x1: x, x2: x, y1: T + ph, y2: T + ph + 4, class: 'ex-plot-axis' }));
        const t = EX.svg('text', { x: x, y: T + ph + 16, 'text-anchor': 'middle' }); t.textContent = fmt(v); svg.append(t);
      });
      svg.append(EX.svg('path', { d: 'M' + L + ' ' + T + 'V' + (T + ph) + 'H' + (L + pw), class: 'ex-plot-axis' }));
      if (D.xlabel) { const t = EX.svg('text', { x: L + pw / 2, y: H - 4, 'text-anchor': 'middle', class: 'ex-plot-lab' }); t.textContent = D.xlabel; svg.append(t); }
      if (D.ylabel) { const t = EX.svg('text', { x: 12, y: T + ph / 2, 'text-anchor': 'middle', class: 'ex-plot-lab', transform: 'rotate(-90 12 ' + (T + ph / 2) + ')' }); t.textContent = D.ylabel; svg.append(t); }
      const cp = EX.svg('clipPath', { id: 'c' + (EX.plot.n = (EX.plot.n || 0) + 1) });
      cp.append(EX.svg('rect', { x: L - 4, y: T - 4, width: pw + 8, height: ph + 8 })); svg.append(cp);
      const g = EX.svg('g', { 'clip-path': 'url(#' + cp.id + ')' }); svg.append(g);
      S.forEach(s => {
        const c = cls(s.color), pts = [];
        (s.x || []).forEach((x, i) => { const y = s.y[i]; if (isFinite(x) && isFinite(y) && (!D.xlog || x > 0) && (!D.ylog || y > 0)) pts.push([sx(x), sy(y)]); });
        s._p = pts;
        if (s.kind !== 'scatter' && pts.length > 1) g.append(EX.svg('path', { d: 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), class: 'ex-plot-line s' + c, 'stroke-dasharray': s.dash ? '6 4' : 'none' }));
        if (s.kind !== 'line' || pts.length === 1) pts.forEach(p => g.append(mark(s.marker, p[0], p[1], s.kind === 'scatter' && s.big ? 6 : 4, c)));
        if (opts.legend === true || (S.length > 1 && opts.legend !== false)) {
          const sp = EX.el('span'), k = EX.svg('svg', { width: 26, height: 12 });
          if (s.kind !== 'scatter') k.append(EX.svg('line', { x1: 0, x2: 26, y1: 6, y2: 6, class: 'ex-plot-line s' + c, 'stroke-dasharray': s.dash ? '6 4' : 'none' }));
          if (s.kind !== 'line') k.append(mark(s.marker, 13, 6, 4, c));
          sp.append(k, document.createTextNode(s.name || '')); legend.append(sp);
        }
      });
      legend.style.display = legend.childNodes.length ? '' : 'none';
      const hv = EX.svg('g', { style: 'display:none' }); svg.append(hv);
      svg.onpointerleave = () => { hv.style.display = 'none'; };
      if (opts.hover !== false) svg.onpointermove = e => {
        const r = svg.getBoundingClientRect(), px = e.clientX - r.left;
        if (px < L || px > L + pw) { hv.style.display = 'none'; return; }
        let best = null, bd = 1e9;
        S.forEach(s => s._p.forEach((p, i) => { const d = Math.abs(p[0] - px); if (d < bd) { bd = d; best = s._p[i][0]; } }));
        if (best == null) return;
        hv.innerHTML = ''; hv.style.display = '';
        hv.append(EX.svg('line', { x1: best, x2: best, y1: T, y2: T + ph, class: 'ex-plot-guide' }));
        const rows = [];
        S.forEach(s => { let bi = -1, b = 1e9; s._p.forEach((p, i) => { const d = Math.abs(p[0] - best); if (d < b) { b = d; bi = i; } });
          if (bi >= 0 && b < 6) { hv.append(mark(s.marker, s._p[bi][0], s._p[bi][1], 5, cls(s.color))); rows.push([s, s._p[bi]]); } });
        if (!rows.length) return;
        const inv = (p, ax) => { const t = ax === 'x' ? (p - L) / pw : 1 - (p - T) / ph, d = ax === 'x' ? xd : yd, lg = ax === 'x' ? D.xlog : D.ylog; return lg ? Math.pow(10, Math.log10(d[0]) + t * (Math.log10(d[1]) - Math.log10(d[0]))) : d[0] + t * (d[1] - d[0]); };
        const lines = ['x = ' + fmt(inv(best, 'x'))].concat(rows.map(q => (q[0].name || 'y') + ' = ' + fmt(inv(q[1][1], 'y'))));
        const bw = Math.max.apply(null, lines.map(s => s.length)) * 6.6 + 14, bh = lines.length * 15 + 8, bx = best + 10 + bw > L + pw ? best - 10 - bw : best + 10;
        const b = EX.svg('g', { class: 'ex-plot-box' }); b.append(EX.svg('rect', { x: bx, y: T + 4, width: bw, height: bh, rx: 3 }));
        lines.forEach((s, i) => { const t = EX.svg('text', { x: bx + 7, y: T + 18 + i * 15 }); t.textContent = s; b.append(t); });
        hv.append(b);
      };
    }
    const ro = window.ResizeObserver ? new ResizeObserver(draw) : null; if (ro) ro.observe(root);
    draw();
    return { el: root, update(d) { D = Object.assign({}, D, d); draw(); } };
  };
})();
