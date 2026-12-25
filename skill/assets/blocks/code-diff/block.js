// code-diff: before/after of a snippet, unified or side-by-side, changed lines marked + / −, optional one-line "why" per change.
// USE: EX.codeDiff(el, {before, after, lang, title?, why?}, opts?) → root. Needs blocks/code (block.js + block.css) loaded first.
// data: before, after (strings); why ['reason for change 1', ...] in order of the changed hunks; labels {before, after}
// opts: {mode: 'unified'|'split' (default unified, split only if wide), ctx: unchanged lines kept around a change (2)}
// WHEN: showing exactly what changed in a function/file and why. NOT: whole-system before/after (an onion-diff block), code alone (code).
(function () {
  const EX = window.EX;
  function diff(a, b) {   // line LCS → [{t:'=|-|+', i, j}]
    const n = a.length, m = b.length, L = [];
    for (let i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { ops.push({ t: '=', i: i++, j: j++ }); }
      else if (i < n && (j === m || L[i + 1][j] >= L[i][j + 1])) ops.push({ t: '-', i: i++ });
      else ops.push({ t: '+', j: j++ });
    }
    return ops;
  }
  EX.codeDiff = function (el, d, o) {
    o = o || {};
    const A = String(d.before).replace(/\n$/, '').split('\n'), B = String(d.after).replace(/\n$/, '').split('\n');
    const TA = EX.highlight(A.join('\n'), d.lang), TB = EX.highlight(B.join('\n'), d.lang);
    const ops = diff(A, B), ctx = o.ctx == null ? 2 : o.ctx;
    const added = ops.filter(x => x.t === '+').length, removed = ops.filter(x => x.t === '-').length;
    // hunks = runs of changes; keep ctx equal lines around them, collapse the rest
    const keep = new Array(ops.length).fill(false);
    ops.forEach((x, k) => { if (x.t !== '=') for (let q = k - ctx; q <= k + ctx; q++) if (q >= 0 && q < ops.length) keep[q] = true; });
    const items = []; let hunk = 0;
    for (let k = 0; k < ops.length;) {
      if (!keep[k]) { let e = k; while (e < ops.length && !keep[e]) e++; items.push({ fold: ops.slice(k, e) }); k = e; continue; }
      if (ops[k].t !== '=' && (k === 0 || ops[k - 1].t === '=')) items.push({ why: (d.why || [])[hunk++] });
      items.push({ op: ops[k] }); k++;
    }
    const root = EX.el('div', 'ex-code ex-code-diff');
    const head = EX.el('div', 'ex-code-head');
    const lb = d.labels || {};
    head.append(EX.el('span', 'ex-code-title', d.title || ''), EX.el('span', 'ex-code-diff-count', '+' + added + ' −' + removed));
    const seg = EX.el('span', 'ex-code-diff-seg'), bu = EX.el('button', null, 'unified'), bs = EX.el('button', null, 'split');
    bu.type = bs.type = 'button'; seg.append(bu, bs); head.append(seg);
    const body = EX.el('div', 'ex-code-body'), grid = EX.el('div', 'ex-code-in ex-code-diff-grid'); body.append(grid);
    root.append(head, body);
    let mode = o.mode || 'unified';
    const cell = (cls, content) => { const c = EX.el('div', 'ex-code-diff-c ' + cls); if (content != null) c.append(content); return c; };
    const num = v => cell('num', v == null ? '' : String(v + 1));
    const txt = (cls, toks, ln) => cell('t ex-code-t ' + cls, ln == null ? null : EX.hlNodes(toks[ln]));
    const sign = (cls, ch) => cell('sign ' + cls, ch);
    const span = (cls, content) => { const c = cell('span ' + cls, content); c.style.gridColumn = '1 / -1'; return c; };

    function rowsSplit() {
      const queue = [];   // pairs [leftOp|null, rightOp|null] for non-fold items, folds pass through
      let dels = [], adds = [];
      const flush = () => { const n = Math.max(dels.length, adds.length); for (let q = 0; q < n; q++) queue.push({ pair: [dels[q] || null, adds[q] || null] }); dels = []; adds = []; };
      items.forEach(it => {
        if (it.op && it.op.t === '-') dels.push(it.op);
        else if (it.op && it.op.t === '+') adds.push(it.op);
        else { flush(); queue.push(it.op ? { pair: [it.op, it.op] } : it); }
      });
      flush();
      return queue;
    }
    function build() {
      grid.innerHTML = ''; grid.dataset.mode = mode;
      bu.classList.toggle('on', mode === 'unified'); bs.classList.toggle('on', mode === 'split');
      grid.style.gridTemplateColumns = mode === 'unified' ? 'auto auto auto minmax(max-content, 1fr)' : 'auto auto minmax(max-content, 1fr) auto auto minmax(max-content, 1fr)';
      const list = mode === 'unified' ? items : rowsSplit();
      list.forEach(it => {
        if ('why' in it) { if (it.why) { const w = EX.el('span', 'ex-code-diff-whyt'); w.append(EX.el('b', null, 'why '), it.why); grid.append(span('why', w)); } return; }
        if (it.fold) {
          const btn = EX.el('button', 'ex-code-fb', '… ' + it.fold.length + ' unchanged lines'); btn.type = 'button';
          btn.onclick = () => { const at = items.indexOf(it.src || it); items.splice(at, 1, ...it.fold.map(x => ({ op: x }))); build(); };
          grid.append(span('fold', btn)); return;
        }
        if (mode === 'unified') {
          const x = it.op, cls = x.t === '+' ? 'add' : x.t === '-' ? 'del' : 'eq';
          const a = num(x.t === '+' ? null : x.i), b = num(x.t === '-' ? null : x.j);
          a.classList.add(cls); b.classList.add(cls);
          grid.append(a, b, sign(cls, x.t === '+' ? '+' : x.t === '-' ? '−' : ''), txt(cls, x.t === '+' ? TB : TA, x.t === '+' ? x.j : x.i));
        } else {
          const [l, r] = it.pair, lc = !l ? 'none' : l.t === '-' ? 'del' : 'eq', rc = !r ? 'none' : r.t === '+' ? 'add' : 'eq';
          const ln = num(l ? l.i : null), rn = num(r ? r.j : null); ln.classList.add(lc); rn.classList.add(rc);
          grid.append(ln, sign(lc, l && l.t === '-' ? '−' : ''), txt(lc, TA, l ? l.i : null), rn, sign(rc, r && r.t === '+' ? '+' : ''), txt(rc, TB, r ? r.j : null));
        }
      });
    }
    bu.onclick = () => { mode = 'unified'; build(); };
    bs.onclick = () => { mode = 'split'; build(); };
    if (mode === 'split' && el.clientWidth && el.clientWidth < 600) mode = 'unified';
    el.append(root);
    const fit = () => grid.style.setProperty('--vw', body.clientWidth + 'px');
    if (window.ResizeObserver) new ResizeObserver(fit).observe(body);
    build(); fit();
    root.api = { mode(m) { mode = m; build(); } };
    return root;
  };
})();
