// diff-verdict: compact strip on top of a comparison: one mark per aspect + an automatic headline ("only the intent differs → reuse theirs").
// USE: EX.diffVerdict(el, data, opts?) → root; root.verdict = 'reuse' | 'same' | 'differs'
// data: {id?, a?:'theirs name', b?:'ours name', aspects:[{name, a?, b?, mark?:'same'|'intent'|'differs', intent?:bool, note?}]}
//       mark defaults to same if a === b, else differs. An aspect named intent/purpose/goal/why (or intent:true) that differs counts as intent.
// opts: {buttons:true → "Use theirs" / "Build ours" send EX.send("COMPARE <id>: use theirs|build ours"); the computed pick is marked}
// Headline: every non-intent aspect same → "Only the intent differs → reuse theirs"; all same → "No real difference → use theirs";
//           else "Real difference in: <aspects>". Hover/tap an aspect → theirs vs ours text.
// WHEN: top of any two-way comparison, before the diagrams (onion-diff, split-compare). NOT: 3+ options (compare-table).
(function () {
  const EX = window.EX;
  const WORD = { same: 'same', intent: 'intent only', differs: 'differs' };
  const isIntent = x => x.intent || /^(intent|intention|purpose|goal|why)\b/i.test(x.name);

  function mark(kind) {
    const s = EX.svg('svg', { viewBox: '0 0 16 16', class: 'mk ' + kind, width: 16, height: 16, 'aria-hidden': 'true' });
    if (kind === 'same') s.append(EX.svg('circle', { cx: 8, cy: 8, r: 6, class: 'o' }), EX.svg('path', { d: 'M5 6.5h6M5 9.5h6', class: 'l' }));
    if (kind === 'intent') s.append(EX.svg('circle', { cx: 8, cy: 8, r: 6, class: 'o' }), EX.svg('path', { d: 'M8 2a6 6 0 0 1 0 12z', class: 'f' }));
    if (kind === 'differs') s.append(EX.svg('rect', { x: 2, y: 2, width: 12, height: 12, rx: 2, class: 'f' }), EX.svg('path', { d: 'M5 6.5h6M5 9.5h6M9.5 4l-3 8', class: 'k' }));
    return s;
  }

  EX.diffVerdict = function (el, data, opts) {
    opts = opts || {};
    const A = data.a || 'theirs', B = data.b || 'ours';
    const asp = data.aspects.map(x => {
      let m = x.mark || (x.a === x.b ? 'same' : 'differs');
      if (m === 'differs' && isIntent(x)) m = 'intent';
      return Object.assign({}, x, { m });
    });
    const real = asp.filter(x => x.m === 'differs'), intent = asp.filter(x => x.m === 'intent');
    const verdict = real.length ? 'differs' : intent.length ? 'reuse' : 'same';
    const root = EX.el('div', 'ex-diff-verdict v-' + verdict);
    root.verdict = verdict;

    const top = EX.el('div', 'ex-diff-verdict-top');
    const flag = EX.el('div', 'flag');
    flag.append(mark(verdict === 'differs' ? 'differs' : verdict === 'reuse' ? 'intent' : 'same'));
    const txt = verdict === 'reuse' ? ['Only the intent differs', ' → reuse ' + A]
      : verdict === 'same' ? ['No real difference', ' → use ' + A]
      : ['Real difference in: ', real.map(x => x.name).join(', ')];
    const t = EX.el('span', 'tx'); t.append(EX.el('b', null, txt[0]), EX.el('span', 'to', txt[1])); flag.append(t);
    top.append(flag);
    if (opts.buttons) {
      const bx = EX.el('div', 'btns');
      [['use theirs', 'Use ' + A, verdict !== 'differs'], ['build ours', 'Build ' + B, false]].forEach(([v, lab, rec]) => {
        const b = EX.el('button', rec ? 'rec' : '', lab); b.type = 'button';
        b.onclick = () => EX.send('COMPARE ' + (data.id || 'compare') + ': ' + v);
        bx.append(b);
      });
      top.append(bx);
    }

    const strip = EX.el('div', 'ex-diff-verdict-strip');
    const det = EX.el('div', 'ex-diff-verdict-det');
    const idle = () => { det.innerHTML = ''; det.append(EX.el('span', 'mute', 'hover an aspect for ' + A + ' vs ' + B)); };
    let pinned = null;
    const tell = (x, cell) => {
      strip.querySelectorAll('.on').forEach(c => c.classList.remove('on')); cell.classList.add('on');
      det.innerHTML = '';
      det.append(EX.el('div', 'what', x.name + ' · ' + WORD[x.m] + (x.note ? ' · ' + x.note : '')));
      if (x.a != null || x.b != null) {
        const g = EX.el('div', 'sides');
        [[A, x.a], [B, x.b]].forEach(([who, v]) => g.append(EX.el('span', 'who', who), EX.el('span', 'v', v == null ? '—' : v)));
        det.append(g);
      }
    };
    asp.forEach(x => {
      const c = EX.el('button', 'cell m-' + x.m); c.type = 'button';
      c.append(mark(x.m), EX.el('span', 'nm', x.name), EX.el('span', 'w', WORD[x.m]));
      c.onpointerenter = () => tell(x, c);
      c.onpointerleave = () => { if (pinned) tell(pinned.x, pinned.c); else { c.classList.remove('on'); idle(); } };
      c.onclick = () => { pinned = pinned && pinned.c === c ? null : { x, c }; if (pinned) tell(x, c); else { c.classList.remove('on'); idle(); } };
      strip.append(c);
    });
    root.append(top, strip, det);
    idle();
    el.append(root);
    return root;
  };
  EX.diffVerdict.mark = mark;
})();
