// checklist: tickable "come away knowing / to do" list with progress; items can expand to a line or a mini figure.
// USE: EX.checklist(el, data, opts?) → root element; root.api = {done(), set(i, bool)}
// data: {title, items: [{text, detail?: 'one line', fig?: fn(div) draws a mini figure, done?: bool}]}
// opts: {key?: localStorage key (default from title), send?: 'button label' → adds a button that EX.send()s the unticked items}
// WHEN: key info must not get lost; end-of-session recap; today's tasks. NOT: for explaining a mechanism (use bullets, then diagrams on request).
(function () {
  const EX = window.EX;
  const CHECK = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
  EX.checklist = function (el, d, o) {
    o = o || {};
    const key = 'ex-checklist:' + (o.key || d.title);
    let st = {};
    try { st = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
    const save = () => { try { localStorage.setItem(key, JSON.stringify(st)); } catch (e) {} };
    const root = EX.el('div', 'ex-checklist');
    const head = EX.el('div', 'ex-checklist-head');
    const count = EX.el('span', 'ex-checklist-count');
    head.append(EX.el('span', 'ex-checklist-title', d.title), count);
    const bar = EX.el('div', 'ex-checklist-bar'), fill = EX.el('i'); bar.append(fill);
    const ul = EX.el('ul');
    const lis = [];
    function isDone(i) { return i in st ? st[i] : !!d.items[i].done; }
    function paint() {
      let n = 0;
      lis.forEach((li, i) => { const v = isDone(i); li.classList.toggle('done', v); li.setAttribute('aria-checked', v); if (v) n++; });
      count.textContent = n + ' / ' + d.items.length;
      fill.style.width = (100 * n / d.items.length) + '%';
    }
    d.items.forEach((it, i) => {
      const li = EX.el('li'), row = EX.el('div', 'ex-checklist-row');
      row.setAttribute('role', 'checkbox'); row.tabIndex = 0;
      const box = EX.el('span', 'ex-checklist-box'); box.innerHTML = CHECK;
      row.append(box, EX.el('span', 'ex-checklist-text', it.text));
      const toggle = () => { st[i] = !isDone(i); save(); paint(); };
      row.onclick = toggle;
      row.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } };
      li.append(row);
      if (it.detail || it.fig) {
        const more = EX.el('button', 'ex-checklist-more', 'more'); more.type = 'button';
        more.onclick = e => { e.stopPropagation(); const op = li.classList.toggle('open'); more.textContent = op ? 'less' : 'more'; };
        row.append(more);
        const det = EX.el('div', 'ex-checklist-detail');
        if (it.detail) det.append(EX.el('div', null, it.detail));
        if (it.fig) { const f = EX.el('div'); it.fig(f); det.append(f); }
        li.append(det);
        if (it.open) { li.classList.add('open'); more.textContent = 'less'; }
      }
      lis.push(li); ul.append(li);
    });
    root.append(head, bar, ul);
    if (o.send) {
      const foot = EX.el('div', 'ex-checklist-foot'), b = EX.el('button', null, o.send); b.type = 'button';
      b.onclick = () => {
        const left = d.items.filter((_, i) => !isDone(i)).map(x => '- ' + x.text);
        EX.send(d.title + ' — still open:\n' + (left.length ? left.join('\n') : '(nothing, all done)'));
      };
      foot.append(b); root.append(foot);
    }
    paint();
    el.append(root);
    root.api = { done: () => d.items.filter((_, i) => isDone(i)).length, set: (i, v) => { st[i] = !!v; save(); paint(); } };
    return root;
  };
})();
