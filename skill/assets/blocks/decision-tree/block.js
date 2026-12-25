// decision-tree: a question, its choices, and what each choice leads to; choices can nest a follow-up question.
// USE: EX.decisionTree(el, data, opts?) → root element; .api = {open(path), picked}
// data: {id, q, hint?, choices:[{label, result, tag?, suggested?, id?, next?:{id,q,choices}}]}
//   result = what happens if you pick it (one short line); tag = cost/effort in a few chars ("2 days");
//   suggested = marks Claude's lean; next = follow-up question shown when the choice is opened.
// opts: {open:'all'|'top' (default 'top': nested questions start folded), pick:true (default; each choice gets a "pick" button → EX.send("DECISION <id>: <choice>"))}
// WHEN: yes/no and multi-way decisions where the consequence of each branch matters (build vs fork, which model).
// NOT: how a running system flows (flow-steps / node-graph).
(function () {
  const EX = window.EX;
  EX.decisionTree = function (el, data, opts) {
    opts = opts || {}; const root = EX.el('div', 'ex-decision-tree'); const st = { picked: null };
    function node(d, depth) {
      const n = EX.el('div', 'dt-node'), q = EX.el('div', 'dt-q'), cs = EX.el('div', 'dt-choices');
      q.append(EX.el('div', 'dt-qt', d.q)); if (d.hint) q.append(EX.el('div', 'dt-hint', d.hint));
      d.choices.forEach((c, i) => {
        const row = EX.el('div', 'dt-choice' + (c.suggested ? ' sug' : '')), head = EX.el('div', 'dt-head');
        const lab = EX.el('span', 'dt-label', c.label); head.append(lab);
        if (c.suggested) head.append(EX.el('span', 'dt-sug', 'suggested'));
        if (c.tag) head.append(EX.el('span', 'dt-tag', c.tag));
        const body = EX.el('div', 'dt-result'); body.append(EX.el('span', 'dt-arrow', '→'), EX.el('span', null, c.result || ''));
        head.append(EX.el('span', 'dt-sp'));
        if (opts.pick !== false) {
          const b = EX.el('button', 'dt-pick', 'pick'); b.type = 'button';
          b.onclick = ev => { ev.stopPropagation(); const id = c.id || d.id || d.q;
            root.querySelectorAll('.dt-pick.done').forEach(x => { x.classList.remove('done'); x.textContent = 'pick'; x.closest('.dt-choice').classList.remove('picked'); });
            b.classList.add('done'); b.textContent = 'sent'; row.classList.add('picked'); st.picked = c.label;
            EX.send('DECISION ' + id + ': ' + c.label); };
          head.append(b);
        }
        row.append(head, body);
        if (c.next) {
          const sub = EX.el('div', 'dt-sub'); sub.append(node(c.next, depth + 1));
          const tog = EX.el('button', 'dt-then'); tog.type = 'button';
          const set = on => { row.classList.toggle('open', on); tog.textContent = (on ? '▾ ' : '▸ ') + 'then: ' + c.next.q; tog.setAttribute('aria-expanded', on); };
          tog.onclick = () => set(!row.classList.contains('open'));
          set(opts.open === 'all'); row.append(tog, sub);
        }
        cs.append(row);
      });
      n.append(q, cs); return n;
    }
    root.append(node(data, 0)); el.append(root);
    root.api = st; return root;
  };
})();
