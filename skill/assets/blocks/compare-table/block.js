// compare-table: tidy matrix of 3+ options × criteria; the pick's column highlighted; cells marked best / guess / unknown / worst.
// USE: EX.compareTable(el, data, opts?) → root
// data: {id?, options:[{id, name, sub?}], rows:[{name, cells:[string | {v, q?:'best'|'guess'|'unknown'|'bad', note?}]}], pick?: optionId, why?}
//       a cell that is null/'' shows "unknown". note → hover title.
// opts: {buttons:true → a "Pick" button per option sends EX.send("COMPARE <id>: pick <name>")}
// WHEN: 3+ options when diagrams don't fit, or a quick trade-off view after the diagrams.
//   NOT: two versions of one thing (onion-diff / split-compare), a verdict strip (diff-verdict).
(function () {
  const EX = window.EX;
  const GLYPH = { best: '▲', guess: '~', unknown: '?', bad: '▼' }, WORD = { best: 'best', guess: 'guess', unknown: 'unknown', bad: 'worst' };

  EX.compareTable = function (el, d, opts) {
    opts = opts || {};
    const root = EX.el('div', 'ex-compare-table');
    const box = EX.el('div', 'scroll');
    const t = EX.el('table');
    const pickIx = d.options.findIndex(o => o.id === d.pick);
    const used = new Set();
    const hr = EX.el('tr');
    hr.append(EX.el('th', 'corner'));
    d.options.forEach((o, i) => {
      const th = EX.el('th', 'opt' + (i === pickIx ? ' pick' : ''));
      th.style.width = (80 / d.options.length).toFixed(2) + '%';
      if (i === pickIx) th.append(EX.el('span', 'pk', '✓ pick'));
      th.append(EX.el('div', 'nm', o.name));
      if (o.sub) th.append(EX.el('div', 'sub', o.sub));
      hr.append(th);
    });
    const thead = EX.el('thead'); thead.append(hr); t.append(thead);
    const tb = EX.el('tbody');
    d.rows.forEach(r => {
      const tr = EX.el('tr');
      tr.append(EX.el('th', 'rn', r.name));
      d.options.forEach((o, i) => {
        let c = r.cells[i];
        if (c == null || c === '') c = { v: '', q: 'unknown' };
        if (typeof c !== 'object') c = { v: String(c) };
        const td = EX.el('td', (c.q ? 'q-' + c.q : '') + (i === pickIx ? ' pick' : ''));
        if (c.q) { used.add(c.q); td.append(EX.el('span', 'g', GLYPH[c.q])); }
        td.append(EX.el('span', 'v', c.v || (c.q === 'unknown' ? 'unknown' : '')));
        if (c.note) td.title = c.note;
        if (c.q) td.setAttribute('aria-label', (c.v || '') + ' (' + WORD[c.q] + ')');
        tr.append(td);
      });
      tb.append(tr);
    });
    t.append(tb);
    if (opts.buttons) {
      const fr = EX.el('tr', 'acts'); fr.append(EX.el('th'));
      d.options.forEach((o, i) => {
        const td = EX.el('td', i === pickIx ? 'pick' : ''), b = EX.el('button', i === pickIx ? 'rec' : '', 'Pick'); b.type = 'button';
        b.onclick = () => EX.send('COMPARE ' + (d.id || 'options') + ': pick ' + o.name);
        td.append(b); fr.append(td);
      });
      tb.append(fr);
    }
    box.append(t);
    root.append(box);
    const foot = EX.el('div', 'foot');
    if (pickIx >= 0 && d.why) { const w = EX.el('div', 'why'); w.append(EX.el('b', null, '✓ ' + d.options[pickIx].name), document.createTextNode(' · ' + d.why)); foot.append(w); }
    if (used.size) {
      const k = EX.el('div', 'key');
      ['best', 'guess', 'unknown', 'bad'].filter(q => used.has(q)).forEach(q => { const s = EX.el('span', 'q-' + q); s.append(EX.el('span', 'g', GLYPH[q]), document.createTextNode(WORD[q])); k.append(s); });
      foot.append(k);
    }
    root.append(foot);
    el.append(root);
    return root;
  };
})();
