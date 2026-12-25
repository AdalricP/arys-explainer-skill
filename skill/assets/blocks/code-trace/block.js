// code-trace: step through a function's execution: current line highlighted, a variables panel with the value at each step, ← → to step.
// USE: EX.codeTrace(el, {code, lang, title?, steps}, opts?) → root (root.api = {go(i), step}). Needs blocks/code (block.js + block.css) loaded first.
// data: steps [{line, vars:{name: value}, note?, out?, at?}] (line = line number; vars = ALL variables live at that step; value = string/number/array; changed ones are marked automatically); at {lo: 0, mid: 3} puts pointer labels under the cells of the first array variable
// opts: {start: first line number, step: initial step index}
// WHEN: explaining an algorithm or a tricky function with real values. NOT: the overall flow of a script (code-diagram), just reading code (code).
(function () {
  const EX = window.EX;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  EX.codeTrace = function (el, d, o) {
    o = o || {};
    const root = EX.el('div', 'ex-code-trace'); root.tabIndex = 0;
    const toks = EX.highlight(String(d.code).replace(/\n$/, ''), d.lang), start = o.start || d.start || 1, steps = d.steps;
    let cur = o.step || 0;

    const bar = EX.el('div', 'ex-code-trace-bar');
    const prev = EX.el('button', 'ex-code-trace-b', '←'), next = EX.el('button', 'ex-code-trace-b', '→');
    prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'previous step'); next.setAttribute('aria-label', 'next step');
    const rng = EX.el('input'); rng.type = 'range'; rng.min = 0; rng.max = steps.length - 1; rng.value = cur; rng.setAttribute('aria-label', 'step');
    const lab = EX.el('span', 'ex-code-trace-lab');
    bar.append(prev, rng, next, lab);
    const note = EX.el('div', 'ex-code-trace-note');

    const code = EX.el('div', 'ex-code'), head = EX.el('div', 'ex-code-head');
    head.append(EX.el('span', 'ex-code-title', d.title || ''), EX.el('span', 'ex-code-lang', d.lang || ''));
    const body = EX.el('div', 'ex-code-body'), inner = EX.el('div', 'ex-code-in'); body.append(inner); code.append(head, body);
    const rowOf = {};
    toks.forEach((tk, i) => {
      const n = start + i, row = EX.el('div', 'ex-code-l'), g = EX.el('span', 'ex-code-g');
      const t = EX.el('span', 'ex-code-t'); t.append(EX.hlNodes(tk));
      row.append(g, EX.el('span', 'ex-code-num', String(n)), t); inner.append(row); rowOf[n] = row;
    });

    const vars = EX.el('div', 'ex-code-trace-vars');
    const vh = EX.el('div', 'ex-code-head'); vh.append(EX.el('span', 'ex-code-title', 'variables'));
    const vb = EX.el('div', 'ex-code-trace-vb'); vars.append(vh, vb);
    const out = EX.el('div', 'ex-code-trace-out');
    const main = EX.el('div', 'ex-code-trace-main'); main.append(code, EX.el('div', 'ex-code-trace-side'));
    main.lastChild.append(vars, out);
    root.append(bar, note, main);

    function val(v, at) {
      if (Array.isArray(v)) {
        const w = EX.el('span', 'ex-code-trace-arr');
        v.forEach((x, i) => {
          const c = EX.el('span', 'ex-code-trace-cell'); c.append(EX.el('span', 'v', String(x)));
          const names = Object.keys(at || {}).filter(k => at[k] === i);
          c.append(EX.el('span', 'p', names.join(',') || ' '));
          if (names.length) c.classList.add('at');
          w.append(c);
        });
        return w;
      }
      return EX.el('span', 'ex-code-trace-v', String(v));
    }
    function show(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      const s = steps[cur], p = cur ? steps[cur - 1].vars : {};
      Object.keys(rowOf).forEach(n => { const r = rowOf[n], on = +n === s.line; r.classList.toggle('ex-code-hl', on); r.firstChild.textContent = on ? '▶' : ''; });
      const names = []; steps.forEach(x => Object.keys(x.vars).forEach(k => names.indexOf(k) < 0 && names.push(k)));
      vb.innerHTML = '';
      names.forEach(k => {
        if (!(k in s.vars)) return;
        const row = EX.el('div', 'ex-code-trace-r'), changed = !(k in p) || !same(p[k], s.vars[k]);
        if (changed && cur) row.classList.add('chg');
        row.append(EX.el('span', 'ex-code-trace-k', k));
        const v = EX.el('span', 'ex-code-trace-val'); v.append(val(s.vars[k], s.at));
        if (changed && cur && k in p && !Array.isArray(p[k])) v.append(EX.el('span', 'ex-code-trace-was', String(p[k])));
        row.append(v, EX.el('span', 'ex-code-trace-d', changed && cur ? 'new' : ''));
        vb.append(row);
      });
      note.textContent = s.note || '';
      const outs = steps.slice(0, cur + 1).map(x => x.out).filter(Boolean);
      out.textContent = outs.length ? 'output  ' + outs.join('  ') : ''; out.style.display = outs.length ? '' : 'none';
      lab.textContent = (cur + 1) + ' / ' + steps.length;
      rng.value = cur; prev.disabled = cur === 0; next.disabled = cur === steps.length - 1;
      const r = rowOf[s.line];
      if (r) { const top = r.offsetTop - body.offsetTop; if (top < body.scrollTop || top + r.offsetHeight > body.scrollTop + body.clientHeight) body.scrollTop = top - body.clientHeight / 3; }
    }
    prev.onclick = () => show(cur - 1); next.onclick = () => show(cur + 1);
    rng.oninput = () => show(+rng.value);
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); e.stopPropagation(); }
    });
    el.append(root); show(cur);
    root.api = { go: show, step: () => cur };
    return root;
  };
})();
