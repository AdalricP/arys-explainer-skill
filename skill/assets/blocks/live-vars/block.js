// live-vars: Tangle-style sentence or equation with draggable numbers; computed values, a small table and a plot update live.
// USE: EX.liveVars(el, data, opts?) → {el, set(key, value), get()}
// data: {text, vars:{k:{value,min,max,step?,unit?,log?}}, compute(v)→{outKey:number}, outputs?:{outKey:{label,unit?}}, table?:[outKey..],
//        compare?:'k' (adds a column "if k ×2"), plot?:{sweep:'k'|null, x:[..]|{from,to,n,log?}, series:[{name,y:(v,out,x)=>number,color?}], xlabel,ylabel,xlog,ylog,ymin,ymax}}
//       text: html; {k} = draggable var, [outKey] = computed value inline, e.g. "Slab {L} thick → [Q] flows. Q = &kappa;A&Delta;T / L"
// opts: {drag=220 (px for the full range)}
// WHEN: "what happens if X doubles": scaling laws, sensitivity, a formula the reader should push on. NOT: a fixed formula to decode (math); simulations (sim-canvas). Needs plot block for the plot.
(function () {
  const EX = window.EX;
  const fmt = v => { if (typeof v === 'string') return v; if (!isFinite(v)) return '–'; const a = Math.abs(v); if (v === 0) return '0'; if (a >= 1e5 || a < 1e-3) return v.toExponential(2).replace('e+', '×10^').replace('e-', '×10^-'); return String(+v.toPrecision(3)); };
  EX.liveVars = function (el, d, opts) {
    opts = opts || {}; const PX = opts.drag || 220;
    const root = EX.el('div', 'ex-live-vars'), p = EX.el('p', 'ex-lv-text');
    const V = {}; Object.keys(d.vars).forEach(k => V[k] = d.vars[k].value);
    p.innerHTML = d.text.replace(/\{(\w+)\}/g, '<span class="ex-lv-var" data-k="$1" tabindex="0" role="slider"></span>').replace(/\[(\w+)\]/g, '<span class="ex-lv-out" data-o="$1"></span>');
    root.append(p); el.append(root);
    const OUT = d.outputs || {}, vf = k => fmt(V[k]) + (d.vars[k].unit ? ' ' + d.vars[k].unit : '');
    // table
    let tab = null, rows = {};
    const keys = d.table || (d.outputs ? Object.keys(d.outputs) : []);
    if (keys.length) {
      const wrap = EX.el('div', 'ex-lv-tab-wrap'); tab = EX.el('table', 'ex-lv-tab');
      if (d.compare) { const h = EX.el('tr'); h.append(EX.el('th'), EX.el('th', null, 'now'), EX.el('th', null, 'if ' + d.compare + ' ×2')); tab.append(h); }
      keys.forEach(k => { const r = EX.el('tr'), a = EX.el('td', 'k', (OUT[k] || {}).label || k), b = EX.el('td'), c = EX.el('td', 'cmp'); r.append(a, b); if (d.compare) r.append(c); tab.append(r); rows[k] = [b, c]; });
      wrap.append(tab); root.append(wrap);
    }
    // plot
    let pl = null, plotCfg = d.plot, xs = null;
    if (plotCfg && EX.plot) {
      const box = EX.el('div'); root.append(box);
      const x = plotCfg.x; xs = Array.isArray(x) ? x : Array.from({ length: x.n || 80 }, (_, i) => { const t = i / ((x.n || 80) - 1); return x.log ? x.from * Math.pow(x.to / x.from, t) : x.from + (x.to - x.from) * t; });
      pl = EX.plot(box, Object.assign({}, plotCfg, { series: [] }), { height: plotCfg.height || 220, legend: plotCfg.legend !== undefined ? plotCfg.legend : (plotCfg.series.length > 1) });
    }
    function update() {
      const out = d.compute(V);
      p.querySelectorAll('.ex-lv-var').forEach(n => { const k = n.dataset.k, t = vf(k); if (n.textContent !== t) n.textContent = t; n.setAttribute('aria-valuenow', V[k]); n.setAttribute('aria-valuemin', d.vars[k].min); n.setAttribute('aria-valuemax', d.vars[k].max); });
      p.querySelectorAll('.ex-lv-out').forEach(n => { const o = OUT[n.dataset.o] || {}; n.textContent = fmt(out[n.dataset.o]) + (o.unit ? ' ' + o.unit : ''); });
      if (tab) {
        const out2 = d.compare ? d.compute(Object.assign({}, V, { [d.compare]: V[d.compare] * 2 })) : null;
        keys.forEach(k => { const o = OUT[k] || {}, u = o.unit ? ' ' + o.unit : ''; rows[k][0].textContent = fmt(out[k]) + u; if (out2) rows[k][1].textContent = fmt(out2[k]) + u + '  (×' + fmt(out2[k] / out[k]) + ')'; });
      }
      if (pl) {
        const sw = plotCfg.sweep, S = [];
        plotCfg.series.forEach((s, i) => {
          const f = x => { const v = sw ? Object.assign({}, V, { [sw]: x }) : V; return s.y(v, sw ? d.compute(v) : out, x); };
          const color = s.color || (i + 1);
          S.push({ name: s.name, x: xs, y: xs.map(f), color: color, dash: s.dash });
          if (sw) S.push({ name: 'now', x: [V[sw]], y: [f(V[sw])], kind: 'scatter', color: 'hl', big: true, marker: 'circle' });
        });
        pl.update({ series: S });
      }
    }
    p.querySelectorAll('.ex-lv-var').forEach(n => {
      const k = n.dataset.k, c = d.vars[k];
      const set = v => { v = Math.min(c.max, Math.max(c.min, v)); if (c.step && !c.log) v = Math.round(v / c.step) * c.step; V[k] = +v.toPrecision(6); update(); };
      let x0 = 0, v0 = 0;
      n.onpointerdown = e => { n.setPointerCapture(e.pointerId); x0 = e.clientX; v0 = V[k]; n.classList.add('drag'); e.preventDefault(); };
      n.onpointermove = e => { if (!n.classList.contains('drag')) return; const t = (e.clientX - x0) / PX; set(c.log ? v0 * Math.pow(c.max / c.min, t) : v0 + t * (c.max - c.min)); };
      n.onpointerup = n.onpointercancel = () => n.classList.remove('drag');
      n.onkeydown = e => { const s = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (!s) return; e.preventDefault(); set(c.log ? V[k] * Math.pow(c.max / c.min, s / 40) : V[k] + s * (c.step || (c.max - c.min) / 50)); };
    });
    update();
    return { el: root, get: () => Object.assign({}, V), set: (k, v) => { V[k] = v; update(); } };
  };
})();
