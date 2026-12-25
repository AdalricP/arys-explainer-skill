// sim-canvas: reusable small-sim shell: responsive canvas, rAF loop, play/pause/step/reset, parameter sliders or segmented buttons, drag handles, a small table, a one-line model statement.
// USE: EX.simCanvas(el, spec) → {el, S, P, play(), pause(), reset(), redraw()}
// spec: {model:'one line of honest physics', aspect=2 (w/h, or fn(W)), P0?:{extra params}, period?:s (auto-reset), params?:[{key,label,value,min,max,step?,log?,options?:[..]}],
//   init(S,P), step(S,dt,P,W,H,api), draw(g,S,P,W,H,C,api) (C = theme colours: ink,sub,faint,line,panel,soft,hl,c1..c5,c1-soft.., ui, mono),
//   pick?(S,x,y,P,W,H)→handle|null, drag?(S,x,y,handle,P,W,H,api), drop?(S,handle,P,api), table?(S,P)→[[label,value]..], onParam?(key,P,S,api)}
// opts: {paused:false}
// WHEN: any physical thing the reader should poke: waves, particles, oscillators. Presets (chain, dmm, spring) live in block sim-presets. NOT: static curves (plot).
(function () {
  const EX = window.EX, KEYS = ['bg', 'panel', 'soft', 'soft2', 'ink', 'text', 'sub', 'faint', 'line', 'line2', 'hl', 'hl-soft', 'c1', 'c2', 'c3', 'c4', 'c5', 'c1-soft', 'c2-soft', 'c3-soft', 'c4-soft', 'c5-soft'];
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  EX.simCanvas = function (el, spec, opts) {
    opts = opts || {};
    const root = EX.el('div', 'ex-sim-canvas'), cv = EX.el('canvas', 'ex-sim-cv'), g = cv.getContext('2d');
    const bar = EX.el('div', 'ex-sim-bar'), tab = EX.el('div', 'ex-sim-table'), model = EX.el('div', 'ex-sim-model', spec.model || '');
    root.append(cv, bar, tab, model); el.append(root);
    if (spec.pick) cv.classList.add('pick');
    const P = Object.assign({}, spec.P0), C = {}, S = {};
    (spec.params || []).forEach(p => P[p.key] = p.options ? p.value || p.options[0] : p.value);
    let W = 0, H = 0, playing = !(opts.paused || reduced), vis = true, raf = 0, last = 0, held = null, tick = 0, built = 0;
    const api = { el: root, S: S, P: P, play, pause, reset, redraw: draw };
    function colors() { KEYS.forEach(k => C[k] = EX.css('--' + k)); C.ui = EX.css('--ui') || 'sans-serif'; C.mono = EX.css('--mono') || 'monospace'; }
    function size() {
      const dpr = window.devicePixelRatio || 1; W = cv.clientWidth || 400; H = Math.round(W / (typeof spec.aspect === 'function' ? spec.aspect(W) : spec.aspect || 2));
      cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    function reset() { Object.keys(S).forEach(k => delete S[k]); spec.init(S, P); S.t = S.t || 0; held = null; draw(); }
    function draw() {
      g.clearRect(0, 0, W, H); spec.draw(g, S, P, W, H, C, api);
      if (spec.table && (!playing || tick++ % 6 === 0)) {
        const rows = spec.table(S, P);
        if (built !== rows.length) { built = rows.length; tab.innerHTML = ''; const t = EX.el('table'), h = EX.el('tr'), b = EX.el('tr'); rows.forEach(r => { h.append(EX.el('th', null, r[0])); b.append(EX.el('td')); }); t.append(h, b); tab.append(t); }
        const tds = tab.querySelectorAll('td'); rows.forEach((r, i) => { if (tds[i].textContent !== String(r[1])) tds[i].textContent = r[1]; });
      }
    }
    function frame(ts) {
      raf = 0; const dt = Math.min(.05, Math.max(0, (ts - last) / 1000)); last = ts;
      if (playing && vis) { spec.step(S, dt, P, W, H, api); S.t += dt; if (spec.period && S.t > spec.period) reset(); }
      draw(); if (playing && vis) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && playing && vis) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function play() { playing = true; bPlay.textContent = 'pause'; kick(); }
    function pause() { playing = false; bPlay.textContent = 'play'; draw(); }
    const mkb = (t, f) => { const b = EX.el('button', null, t); b.type = 'button'; b.onclick = f; bar.append(b); return b; };
    const bPlay = mkb(playing ? 'pause' : 'play', () => playing ? pause() : play());
    mkb('step', () => { pause(); spec.step(S, 1 / 60, P, W, H, api); S.t += 1 / 60; draw(); });
    mkb('reset', () => { reset(); kick(); });
    (spec.params || []).forEach(p => {
      if (p.options) {
        const seg = EX.el('span', 'ex-sim-seg');
        p.options.forEach(o => { const b = EX.el('button', P[p.key] === o ? 'on' : '', o); b.type = 'button'; b.onclick = () => { P[p.key] = o; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if (spec.onParam) spec.onParam(p.key, P, S, api); draw(); }; seg.append(b); });
        bar.append(seg); return;
      }
      const lab = EX.el('label', 'ex-sim-p'), inp = EX.el('input'), val = EX.el('b'); inp.type = 'range';
      const toS = v => p.log ? Math.log(v) : v, fromS = v => p.log ? Math.exp(v) : v;
      inp.min = toS(p.min); inp.max = toS(p.max); inp.step = p.log ? (toS(p.max) - toS(p.min)) / 100 : (p.step || (p.max - p.min) / 100); inp.value = toS(P[p.key]);
      const show = () => { val.textContent = p.fmt ? p.fmt(P[p.key]) : String(+P[p.key].toPrecision(3)); };
      inp.oninput = () => { P[p.key] = fromS(+inp.value); show(); if (spec.onParam) spec.onParam(p.key, P, S, api); draw(); };
      show(); lab.append(EX.el('span', null, p.label || p.key), inp, val); bar.append(lab);
    });
    // dragging the thing itself
    const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { if (!spec.pick) return; const q = xy(e); held = spec.pick(S, q[0], q[1], P, W, H); if (held) { cv.setPointerCapture(e.pointerId); e.preventDefault(); spec.drag(S, q[0], q[1], held, P, W, H, api); draw(); } });
    cv.addEventListener('pointermove', e => { if (!spec.pick) return; const q = xy(e); if (held) { spec.drag(S, q[0], q[1], held, P, W, H, api); draw(); } else cv.style.cursor = spec.pick(S, q[0], q[1], P, W, H) ? 'grab' : ''; });
    const up = () => { if (held) { const h = held; held = null; if (spec.drop) spec.drop(S, h, P, api); draw(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    colors(); EX.onTheme(() => { if (!root.isConnected) return; colors(); draw(); });
    if (window.ResizeObserver) new ResizeObserver(size).observe(cv);
    if (window.IntersectionObserver) new IntersectionObserver(es => { vis = es[0].isIntersecting; kick(); }).observe(cv);
    spec.init(S, P); S.t = S.t || 0; size(); kick();
    return api;
  };
})();
