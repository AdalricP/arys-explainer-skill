// math: an equation (KaTeX, lazy from jsdelivr) whose terms hover/tap to say what they mean, colour + underline-style linked to a legend and to parts of a nearby figure.
// USE: EX.math(el, data, opts?) → {el, hi(id|null)}
// data: {tex, plain?, terms:[{id, label, says}]}  tex marks a term with \T{id}{...} e.g. \T{k}{\kappa}=\T{c}{C}v\ell ; plain = fallback text with {id:text} e.g. "{k:kappa} = {c:C} v l" (shown first, and if KaTeX fails)
//       figure parts: give any element data-ex-term="id" (inside el's parent); hovering either side highlights both.
// opts: {display=true, forceFallback=false}
// WHEN: a formula the reader should decode term by term. NOT: when the numbers matter (use live-vars); a long derivation.
(function () {
  const EX = window.EX, BASE = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
  let kp = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve();
    if (kp) return kp;
    const one = (mk) => new Promise((res, rej) => { const n = mk(); n.onload = res; n.onerror = rej; document.head.append(n); });
    kp = Promise.all([
      one(() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'katex.min.css'; return l; }),
      one(() => { const s = document.createElement('script'); s.src = BASE + 'katex.min.js'; return s; })
    ]).then(() => { if (!window.katex) throw 0; });
    const timeout = new Promise((_, rej) => setTimeout(rej, 8000));
    return Promise.race([kp, timeout]);
  }
  EX.math = function (el, d, opts) {
    opts = opts || {};
    const root = EX.el('div', 'ex-math'), eq = EX.el('div', 'ex-math-eq'), say = EX.el('div', 'ex-math-say'), leg = EX.el('div', 'ex-math-leg');
    root.append(eq, say, leg); el.append(root);
    const ids = d.terms.map(t => t.id), T = {}; d.terms.forEach((t, i) => T[t.id] = Object.assign({ k: i % 5 }, t));
    let pinned = null, cur = null;
    const scope = () => el.parentNode || document;
    const hint = () => { say.innerHTML = '<span>Hover or tap a term</span>'; };
    function hi(id) {
      cur = id; root.classList.toggle('dim', !!id);
      root.querySelectorAll('[data-t],.ex-math-chip').forEach(n => n.classList.toggle('on', n.dataset.t === id || n.dataset.id === id));
      scope().querySelectorAll('[data-ex-term]').forEach(n => { n.classList.toggle('on', n.dataset.exTerm === id); n.classList.toggle('ex-dim', !!id && n.dataset.exTerm !== id); });
      if (!id) { hint(); return; }
      const t = T[id]; say.innerHTML = ''; say.append(EX.el('b', null, t.label), document.createTextNode(' '), EX.el('span', null, t.says ? '— ' + t.says : ''));
    }
    function wire() {
      ids.forEach(id => root.querySelectorAll('.t-' + id).forEach(n => { n.dataset.t = id; n.dataset.k = T[id].k; }));
      leg.innerHTML = '';
      ids.forEach(id => { const c = EX.el('button', 'ex-math-chip'); c.type = 'button'; c.dataset.id = id; c.dataset.k = T[id].k; c.append(EX.el('i'), document.createTextNode(T[id].label)); leg.append(c); });
      scope().querySelectorAll('[data-ex-term]').forEach(n => { const t = T[n.dataset.exTerm]; if (t) { n.classList.add('ex-lk'); n.dataset.k = t.k; } });
      hint();
    }
    // delegate on the shared parent so linked figure parts can be added later
    const idOf = e => { const n = e.target.closest && e.target.closest('[data-t],.ex-math-chip,[data-ex-term]'); return n ? (n.dataset.t || n.dataset.id || n.dataset.exTerm) : null; };
    const inScope = e => root.contains(e.target) || (e.target.closest && e.target.closest('[data-ex-term]') && scope().contains(e.target));
    scope().addEventListener('pointerover', e => { if (pinned || e.pointerType === 'touch' || !inScope(e)) return; const id = idOf(e); if (id && T[id] && id !== cur) hi(id); });
    scope().addEventListener('pointerout', e => { if (pinned || e.pointerType === 'touch' || !inScope(e)) return; if (!e.relatedTarget || !idOf({ target: e.relatedTarget })) hi(null); });
    scope().addEventListener('click', e => { if (!inScope(e)) return; const id = idOf(e); if (!id || !T[id]) { if (!root.contains(e.target)) return; pinned = null; hi(null); return; } pinned = pinned === id ? null : id; hi(pinned); });
    // fallback first (readable even offline), then KaTeX swaps in
    function plain() {
      eq.classList.add('ex-math-plain'); eq.innerHTML = '';
      const src = d.plain || d.tex.replace(/\\T\{(\w+)\}\{([^}]*)\}/g, '{$1:$2}'), re = /\{(\w+):([^}]*)\}/g; let last = 0, m;
      while ((m = re.exec(src))) { eq.append(document.createTextNode(src.slice(last, m.index)), Object.assign(EX.el('span', 't-' + m[1], m[2]))); last = re.lastIndex; }
      eq.append(document.createTextNode(src.slice(last))); wire();
    }
    plain();
    if (!opts.forceFallback) loadKatex().then(() => {
      eq.classList.remove('ex-math-plain');
      window.katex.render(d.tex, eq, { displayMode: opts.display !== false, throwOnError: false, trust: true, macros: { '\\T': '\\htmlClass{ex-t t-#1}{#2}' } });
      wire();
    }).catch(() => { root.dataset.fallback = '1'; });
    return { el: root, hi: hi };
  };
})();
