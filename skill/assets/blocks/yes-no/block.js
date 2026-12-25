// yes-no: one decision on top, a green "yes" card and a red "no" card side by side, a black Comment button under them.
// USE: EX.yesNo(el, data) → root element; .api = {picked} (one) or {picked:{id:'yes'|'no'}, index, go(i)} (array)
// data: {id, q, hint?, body?: fn(el), yes:{label?, result}, no:{label?, result}, suggested?:'yes'|'no'}  — or an ARRAY of these.
//   body(el): optional render hook; draws any blocks/HTML into el, between the question and the cards (same ← → step),
//   so the explanation of a decision sits with its vote. Called once, when the block is built.
//   The whole card is the button → EX.send("DECISION <id>: yes|no"). Comment opens a box → EX.send("COMMENT <id>: text").
//   Array: one decision at a time, nav row "← 2 / 5 →" + dots (green/red = picked, hollow = open, click = jump);
//   ← → keys work when the block is focused or on screen; picking auto-advances to the next open one after 400ms.
// WHEN: sign-offs and any plain yes/no where the user just clicks. Several sign-offs = ONE call with an array, not a stack.
// NOT: 3+ choices or nested follow-ups (decision-tree).
(function () {
  const EX = window.EX;
  function pane(d, onPick) {
    const root = EX.el('div', 'yn-pane'), st = { picked: null };
    const q = EX.el('div', 'yn-q'); q.append(EX.el('div', 'yn-qt', d.q)); if (d.hint) q.append(EX.el('div', 'yn-hint', d.hint));
    let body = null; if (d.body) { body = EX.el('div', 'yn-body'); d.body(body); }
    const row = EX.el('div', 'yn-row');
    ['yes', 'no'].forEach(k => {
      const c = d[k] || {}, card = EX.el('button', 'yn-card yn-' + k); card.type = 'button';
      const head = EX.el('div', 'yn-head'); head.append(EX.el('span', 'yn-label', c.label || k));
      if (d.suggested === k) head.append(EX.el('span', 'yn-sug', 'suggested'));
      card.append(head, EX.el('div', 'yn-result', c.result || ''));
      card.onclick = () => {
        row.querySelectorAll('.yn-card').forEach(x => x.classList.remove('picked'));
        card.classList.add('picked'); st.picked = k; EX.send('DECISION ' + d.id + ': ' + k); if (onPick) onPick(k);
      };
      row.append(card);
    });
    const foot = EX.el('div', 'yn-foot'), cb = EX.el('button', 'yn-comment', 'Comment'); cb.type = 'button';
    const box = EX.el('div', 'yn-box'), ta = EX.el('textarea'), send = EX.el('button', 'yn-send', 'send'); send.type = 'button';
    ta.rows = 2; ta.placeholder = 'what to change…'; box.append(ta, send);
    cb.onclick = () => { root.classList.toggle('commenting'); if (root.classList.contains('commenting')) ta.focus(); };
    const go = () => { const t = ta.value.trim(); if (!t) return; EX.send('COMMENT ' + d.id + ': ' + t); ta.value = ''; root.classList.remove('commenting'); cb.textContent = 'Comment ✓'; };
    send.onclick = go; ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } };
    foot.append(cb); root.append(q); if (body) root.append(body); root.append(row, foot, box); root.st = st; return root;
  }
  EX.yesNo = function (el, data) {
    const root = EX.el('div', 'ex-yes-no');
    if (!Array.isArray(data)) { const p = pane(data); p.classList.add('on'); root.append(p); el.append(root); root.api = p.st; return root; }
    const list = data, api = { picked: {}, index: 0 }, panes = EX.el('div', 'yn-panes');
    const nav = EX.el('div', 'yn-nav'), prev = EX.el('button', 'yn-arrow', '←'), next = EX.el('button', 'yn-arrow', '→'), lab = EX.el('span', 'yn-count');
    const dots = EX.el('div', 'yn-dots'); prev.type = next.type = 'button'; prev.title = 'previous (←)'; next.title = 'next (→)';
    nav.append(prev, lab, next); root.tabIndex = -1;
    let timer = 0;
    const ps = list.map((d, i) => pane(d, k => {
      api.picked[d.id] = k; draw(); clearTimeout(timer);
      const open = list.findIndex((x, j) => j > i && !api.picked[x.id]), any = list.findIndex(x => !api.picked[x.id]);
      const to = open >= 0 ? open : any >= 0 ? any : -1;
      if (to >= 0) timer = setTimeout(() => go(to), 400);
    }));
    const ds = list.map((d, i) => { const b = EX.el('button', 'yn-dot'); b.type = 'button'; b.title = (i + 1) + '. ' + d.q; b.onclick = () => go(i); dots.append(b); return b; });
    function draw() {
      ps.forEach((p, i) => p.classList.toggle('on', i === api.index));
      ds.forEach((b, i) => { const k = api.picked[list[i].id]; b.className = 'yn-dot' + (k ? ' yn-dot-' + k : '') + (i === api.index ? ' cur' : ''); });
      lab.textContent = (api.index + 1) + ' / ' + list.length; prev.disabled = api.index === 0; next.disabled = api.index === list.length - 1;
    }
    function go(i) { clearTimeout(timer); api.index = Math.max(0, Math.min(list.length - 1, i)); draw(); }
    api.go = go; prev.onclick = () => go(api.index - 1); next.onclick = () => go(api.index + 1);
    const onKey = e => {
      if (!root.isConnected) { window.removeEventListener('keydown', onKey, true); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
      const focused = root.contains(document.activeElement), r = root.getBoundingClientRect();
      const seen = r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.25;
      if (!focused && !(seen && [...document.querySelectorAll('.ex-yes-no.multi')].find(x => { const q = x.getBoundingClientRect(); return q.top < innerHeight * 0.75 && q.bottom > innerHeight * 0.25; }) === root)) return;
      const to = api.index + (e.key === 'ArrowRight' ? 1 : -1);
      if (to < 0 || to >= list.length) return;  // at the ends, let the page have the key
      e.preventDefault(); e.stopPropagation(); go(to);
    };
    window.addEventListener('keydown', onKey, true);
    root.classList.add('multi'); ps.forEach(p => panes.append(p)); root.append(nav, dots, panes); el.append(root);
    draw(); root.api = api; return root;
  };
})();
