// code: syntax-highlighted snippet with line numbers, highlighted lines, folded regions and per-line notes.
// USE: EX.code(el, {code, lang, title?, hl?, fold?, notes?, start?}, opts?) → root (root.api = {expandAll, line(n)}); also EX.highlight(src, lang) → lines of [cls,text] for other code blocks
// data: code string; lang 'py'|'js'|'ts'|'sh'|'json'|'css'|'html' (else plain); hl [12, '20-24'] (line numbers as shown); fold [{from,to,label?}] hidden until clicked; notes {14:'text'} → "i" marker in gutter, click/hover shows it; start first line number (1)
// opts: {maxHeight: px, copy: true}
// WHEN: showing the real code of a function/script, pointing at the lines that matter. NOT: code-diagram (code + picture), code-diff (before/after), code-trace (step through).
(function () {
  const EX = window.EX;
  const W = s => new Set(s.split(' '));
  const JS = 'async await break case catch class const continue default delete do else export extends finally for from function if import in instanceof let new of return static super switch throw try typeof var void while yield';
  const KW = {
    py: W('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'),
    js: W(JS), ts: W(JS + ' interface type enum implements public private readonly'),
    sh: W('if then else elif fi for while do done case esac function in return export local'),
    json: new Set(), css: new Set(), html: new Set()
  };
  const LIT = W('True False None true false null undefined NaN self this');
  const STR = { py: '[rbfRBF]{0,2}(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\')',
    js: '`(?:[^`\\\\]|\\\\.)*`|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'',
    q: '"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'' };
  const NUM = '\\b\\d[\\d_]*\\.?\\d*(?:e[+-]?\\d+)?\\b';
  const ID = '[A-Za-z_$][\\w$]*';
  const R = {
    py: [['c', '#.*'], ['s', STR.py], ['n', NUM], ['a', '@[\\w.]+'], ['id', ID]],
    js: [['c', '//.*|/\\*[\\s\\S]*?\\*/'], ['s', STR.js], ['n', NUM], ['id', ID]],
    sh: [['c', '#.*'], ['s', '"(?:[^"\\\\]|\\\\.)*"|\'[^\']*\''], ['a', '\\$\\{?\\w+\\}?'], ['n', '(?<=\\s)--?[A-Za-z][\\w-]*'], ['id', ID]],
    json: [['s', STR.q], ['n', NUM], ['id', ID]],
    css: [['c', '/\\*[\\s\\S]*?\\*/'], ['s', STR.q], ['k', '@[\\w-]+'], ['id', '-{0,2}[A-Za-z_][\\w-]*'], ['n', '#[0-9a-fA-F]{3,8}\\b|-?\\d*\\.?\\d+(?:px|rem|em|%|vh|vw|ms|s|fr)?']],
    html: [['c', '<!--[\\s\\S]*?-->'], ['k', '</?[A-Za-z][\\w-]*'], ['s', STR.q], ['a', '[A-Za-z-]+(?==)']]
  };
  R.ts = R.js;
  const ALIAS = { python: 'py', javascript: 'js', typescript: 'ts', bash: 'sh', shell: 'sh', zsh: 'sh', htm: 'html' };
  const CACHE = {};

  // returns lines; each line = [[cls|null, text], ...]
  EX.highlight = function (src, lang) {
    lang = ALIAS[lang] || lang;
    const rules = R[lang];
    const out = [[]];
    const push = (cls, t) => {
      const parts = t.split('\n');
      parts.forEach((p, i) => { if (i) out.push([]); if (p) out[out.length - 1].push([cls, p]); });
    };
    if (!rules) { push(null, src); return out; }
    const re = CACHE[lang] || (CACHE[lang] = new RegExp(rules.map(r => '(' + r[1] + ')').join('|'), 'g'));
    re.lastIndex = 0;
    let last = 0, prev = '', m;
    while ((m = re.exec(src))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      let gi = 1; while (m[gi] === undefined) gi++;
      let cls = rules[gi - 1][0];
      const text = m[0], rest = src.slice(re.lastIndex);
      if (m.index > last) push(null, src.slice(last, m.index));
      if (cls === 'id') {
        if (lang === 'css') cls = /^\s*:(?![\w:])/.test(rest) ? 'a' : null;
        else if (lang === 'json') cls = 'k';
        else if (KW[lang].has(text)) cls = 'k';
        else if (LIT.has(text)) cls = 'n';
        else if (rest[0] === '(' || /^(def|class|function)$/.test(prev)) cls = 'f';
        else cls = null;
      } else if (cls === 's' && lang === 'json' && /^\s*:/.test(rest)) cls = 'a';
      push(cls, text);
      if (cls === 'k' || cls === 'f' || cls === null) prev = text.trim() || prev;
      last = re.lastIndex;
    }
    if (last < src.length) push(null, src.slice(last));
    return out;
  };
  EX.hlNodes = function (parts) {
    const f = document.createDocumentFragment();
    parts.forEach(([c, t]) => { if (c) f.append(EX.el('span', 'ex-code-' + c, t)); else f.append(t); });
    if (!parts.length) f.append('​');
    return f;
  };
  // "3", "5-9", [3,'5-9'] → Set of numbers
  EX.lineSet = function (spec) {
    const s = new Set();
    [].concat(spec || []).forEach(x => {
      const p = String(x).split('-').map(Number);
      for (let i = p[0]; i <= (p[1] || p[0]); i++) s.add(i);
    });
    return s;
  };

  EX.code = function (el, d, o) {
    o = o || {};
    const src = String(d.code).replace(/\n$/, '');
    const toks = EX.highlight(src, d.lang);
    const start = d.start || 1, hl = EX.lineSet(d.hl), notes = d.notes || {};
    const root = EX.el('div', 'ex-code');
    const head = EX.el('div', 'ex-code-head');
    head.append(EX.el('span', 'ex-code-title', d.title || ''), EX.el('span', 'ex-code-lang', d.lang || ''));
    if (o.copy !== false) {
      const cp = EX.el('button', 'ex-code-copy', 'copy'); cp.type = 'button';
      cp.onclick = () => {
        const done = () => EX.toast('Copied');
        if (navigator.clipboard) navigator.clipboard.writeText(src).then(done, () => EX.toast('Copy blocked')); else EX.toast('Copy blocked');
      };
      head.append(cp);
    }
    const body = EX.el('div', 'ex-code-body'); body.tabIndex = 0;
    if (o.maxHeight) body.style.maxHeight = o.maxHeight + 'px';
    const inner = EX.el('div', 'ex-code-in'); body.append(inner);
    root.append(head, body);

    const folds = (d.fold || []).slice().sort((a, b) => a.from - b.from);
    const groups = [];
    let parent = inner, fi = 0, cur = null;
    const lineRow = i => {
      const n = start + i, row = EX.el('div', 'ex-code-l' + (hl.has(n) ? ' ex-code-hl' : ''));
      const g = EX.el('span', 'ex-code-g');
      row.dataset.n = n;
      row.append(g, EX.el('span', 'ex-code-num', String(n)));
      const t = EX.el('span', 'ex-code-t'); t.append(EX.hlNodes(toks[i] || []));
      row.append(t);
      let note = null;
      if (notes[n]) {
        const b = EX.el('button', 'ex-code-i', 'i'); b.type = 'button'; b.setAttribute('aria-label', 'note on line ' + n);
        note = EX.el('div', 'ex-code-note', notes[n]);
        let pinned = false;
        const show = v => { note.classList.toggle('on', v); b.classList.toggle('on', v); };
        b.onclick = () => { pinned = !pinned; show(pinned); };
        b.onmouseenter = () => { if (!pinned) show(true); };
        b.onmouseleave = () => { if (!pinned) show(false); };
        g.append(b);
      }
      return [row, note];
    };
    for (let i = 0; i < toks.length; i++) {
      const n = start + i, f = folds[fi];
      if (f && n === f.from) {
        const count = f.to - f.from + 1;
        const fr = EX.el('div', 'ex-code-l ex-code-fold');
        const btn = EX.el('button', 'ex-code-fb'); btn.type = 'button';
        const grp = EX.el('div', 'ex-code-fg'); grp.hidden = true;
        const lab = () => grp.hidden ? '… ' + count + ' lines' + (f.label ? ' · ' + f.label : '') : 'hide ' + count + ' lines';
        btn.textContent = lab();
        btn.onclick = () => { grp.hidden = !grp.hidden; btn.textContent = lab(); };
        fr.append(EX.el('span', 'ex-code-g'), EX.el('span', 'ex-code-num', '⋯'), btn);
        inner.append(fr, grp);
        groups.push(() => { if (grp.hidden) btn.click(); });
        parent = grp; cur = f;
      }
      const [row, note] = lineRow(i);
      parent.append(row); if (note) parent.append(note);
      if (cur && n === cur.to) { parent = inner; cur = null; fi++; }
    }
    el.append(root);
    root.api = {
      expandAll() { groups.forEach(f => f()); },
      line(n) { return root.querySelector('[data-n="' + n + '"]'); }
    };
    return root;
  };
})();
