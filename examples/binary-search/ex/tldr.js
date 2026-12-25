// tldr: the one-line answer at the very top, plus an optional 2-3 item "why" row.
// USE: EX.tldr(el, data) → returns the root element
// data: {answer: 'one sentence; wrap the key words in *stars* to mark them', sub?: 'tiny caption', why?: [{k:'label', v:'short reason'}] (2-3)}
// opts: none
// WHEN: first viewport of every explainer, or the whole reply when one line is enough. NOT: for detail (use bullets / checklist).
(function () {
  const EX = window.EX;
  EX.tldr = function (el, d) {
    const root = EX.el('div', 'ex-tldr');
    const a = EX.el('p', 'ex-tldr-answer');
    String(d.answer).split(/\*([^*]+)\*/).forEach((s, i) => a.append(i % 2 ? EX.el('em', null, s) : document.createTextNode(s)));
    root.append(a);
    if (d.sub) root.append(EX.el('p', 'ex-tldr-sub', d.sub));
    if (d.why && d.why.length) {
      const w = EX.el('div', 'ex-tldr-why');
      d.why.slice(0, 3).forEach(x => { const c = EX.el('div'); c.append(EX.el('b', null, x.k), document.createTextNode(x.v)); w.append(c); });
      root.append(w);
    }
    el.append(root);
    return root;
  };
})();
