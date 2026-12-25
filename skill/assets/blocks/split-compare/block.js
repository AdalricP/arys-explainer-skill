// split-compare: two panes side by side (A = theirs, B = ours), same layout, differing parts marked in both, synced hover.
// USE: EX.splitCompare(el, data, opts?) → root; root.api = {show('a'|'b')} (phone switch)
// data, graph mode: {a:{name, nodes:[{id,label,note?}], edges:[{from,to,label?}]}, b:{same}}  ← graph mode needs blocks/onion-diff (add_blocks adds it)
// data, rows mode:  {a:{name}, b:{name}, rows:[{label, a, b, mark?:'same'|'intent'|'differs', note?}]}
//       mark defaults to same if a === b else differs; 'intent' = same function, different purpose. a or b null = missing part.
// opts: {dir:'LR'|'TB' (graph mode; default auto)}
// Phone (< 620px): panes stack into one with a sticky A/B switch.
// WHEN: you want both sides readable on their own, part by part (rows) or as two aligned diagrams.
//   NOT: when the eye should see only what moves (onion-diff), 3+ options (compare-table), verdict strip (diff-verdict).
(function () {
  const EX = window.EX;
  const MARK = { same: '=', intent: '◐', differs: '≠', a: 'A', b: 'B', chg: '≠' };

  function shell(el, data) {
    const root = EX.el('div', 'ex-split-compare');
    root.dataset.show = 'a';
    const names = { a: data.a.name || 'theirs', b: data.b.name || 'ours' };
    const head = EX.el('div', 'ex-split-compare-head');
    const sw = {};
    ['a', 'b'].forEach(s => {
      const b = EX.el('button', 'side ' + s); b.type = 'button';
      b.append(EX.el('i', null, s.toUpperCase()), EX.el('span', null, names[s]));
      b.onclick = () => show(s);
      sw[s] = b; head.append(b);
    });
    function show(s) { root.dataset.show = s; sw.a.setAttribute('aria-pressed', s === 'a'); sw.b.setAttribute('aria-pressed', s === 'b'); }
    show('a');
    el.append(root);
    root.api = { show };
    return { root, head, names };
  }

  function rows(el, data) {
    const { root, head, names } = shell(el, data);
    const grid = EX.el('div', 'ex-split-compare-rows');
    const info = EX.el('div', 'ex-split-compare-info');
    const idle = () => { info.innerHTML = ''; info.append(EX.el('span', 'mute', 'hover a row to see both sides')); };
    let pinned = null;
    const cnt = { same: 0, intent: 0, differs: 0 };
    data.rows.forEach((r, i) => {
      const mk = r.mark || (r.a === r.b ? 'same' : 'differs'); cnt[mk]++;
      const cells = ['a', 'b'].map(s => {
        const c = EX.el('div', 'cell c' + s + ' m-' + mk + (r[s] == null ? ' miss' : ''));
        c.append(EX.el('div', 'lab', r.label));
        c.append(EX.el('div', 'val', r[s] == null ? '—' : r[s]));
        if (mk !== 'same') c.append(EX.el('i', 'tag', MARK[mk]));
        return c;
      });
      const on = v => cells.forEach(c => c.classList.toggle('on', v));
      const tell = () => {
        info.innerHTML = '';
        info.append(EX.el('b', null, r.label), EX.el('span', null, ' · ' + (mk === 'same' ? 'same in both' : mk === 'intent' ? 'same function, different intent' : 'differs')));
        if (r.note) info.append(EX.el('span', 'mute', ' · ' + r.note));
      };
      cells.forEach(c => {
        c.onpointerenter = () => { grid.querySelectorAll('.cell.on').forEach(x => x.classList.remove('on')); on(true); tell(); };
        c.onpointerleave = () => { if (pinned !== i) { on(false); if (pinned == null) idle(); else grid.querySelectorAll('.r' + pinned).forEach(x => x.classList.add('on')); } };
        c.onclick = () => { pinned = pinned === i ? null : i; on(pinned === i); if (pinned === i) tell(); else idle(); };
        c.classList.add('r' + i);
      });
      grid.append(...cells);
    });
    const sum = EX.el('div', 'ex-split-compare-sum', !cnt.differs && cnt.intent ? 'Same function, only the intent differs → reuse ' + names.a
      : [cnt.differs && cnt.differs + ' differ', cnt.intent && cnt.intent + ' intent only', cnt.same && cnt.same + ' same'].filter(Boolean).join(' · '));
    root.append(sum, head, grid, info);
    idle();
    return root;
  }

  function graph(el, data, opts) {
    const OD = EX.onionDiff;
    if (!OD || !OD.model) throw new Error('split-compare graph mode needs onion-diff/block.js');
    const { root, head } = shell(el, data);
    const w = el.clientWidth || 900, narrow = w < 620;
    const M = OD.model(data, { dir: opts.dir || 'auto', avail: narrow ? w : (w - 24) / 2, stacked: false });
    const panes = EX.el('div', 'ex-split-compare-panes');
    const info = EX.el('div', 'ex-split-compare-info');
    const setInfo = p => {
      info.innerHTML = '';
      if (!p) { info.append(EX.el('span', 'mute', 'hover a part: its twin lights up on the other side')); return; }
      const x = OD.describe(M, p);
      info.append(EX.el('b', null, x.head), EX.el('span', null, ' · ' + x.what));
      if (x.note) info.append(EX.el('span', 'mute', ' · ' + x.note));
    };
    const scenes = [];
    let pinned = null;
    const light = k => scenes.forEach(sc => sc.parts.forEach((g, key) => g.classList.toggle('on', key === k)));
    const hover = (k, p, click) => {
      if (click) pinned = pinned === k ? null : k;
      const cur = k && !click ? k : pinned;
      light(cur);
      setInfo(cur ? (scenes[0].parts.get(cur) || scenes[1].parts.get(cur)).__p : null);
    };
    ['a', 'b'].forEach(s => {
      const sc = OD.scene(M, s, hover); scenes.push(sc);
      const pane = EX.el('div', 'pane p' + s);
      sc.svg.style.maxWidth = Math.round(M.W * 1.1) + 'px';
      sc.svg.style.minWidth = Math.round(M.W * .66) + 'px';
      pane.append(sc.svg); panes.append(pane);
      pane.addEventListener('click', () => { pinned = null; light(null); setInfo(null); });
    });
    root.append(EX.el('div', 'ex-split-compare-sum', OD.headline(M)), head, panes, info);
    setInfo(null);
    return root;
  }

  EX.splitCompare = function (el, data, opts) {
    return data.rows ? rows(el, data) : graph(el, data, opts || {});
  };
})();
