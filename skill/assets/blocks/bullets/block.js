// bullets: bullets-first explainer; any bullet has a "show" button that opens a diagram/block inline.
// USE: EX.bullets(el, data, opts?) → root element; root.api = {open(i), closeAll()}
// data: {title?, items: [3-7 of {text: 'short; **bold**, _italic_, ==highlight==', show?: fn(div) renders any block into div, label?: 'show' button text}]}
// opts: {one?: true → opening one closes the others}
// WHEN: the user wants the gist first and pictures only if asked (default for "explain X" when text works). NOT: when the picture IS the answer (use the diagram block directly).
(function () {
  const EX = window.EX;
  function rich(node, s) {
    String(s).split(/(\*\*[^*]+\*\*|_[^_]+_|==[^=]+==)/).forEach(p => {
      if (p.startsWith('**')) node.append(EX.el('b', null, p.slice(2, -2)));
      else if (p.startsWith('==')) node.append(EX.el('mark', null, p.slice(2, -2)));
      else if (p.length > 2 && p[0] === '_' && p.endsWith('_')) node.append(EX.el('i', null, p.slice(1, -1)));
      else node.append(document.createTextNode(p));
    });
  }
  EX.bullets = function (el, d, o) {
    o = o || {};
    const root = EX.el('div', 'ex-bullets');
    if (d.title) root.append(EX.el('h3', 'ex-bullets-title', d.title));
    const ol = EX.el('ol'), lis = [];
    d.items.slice(0, 7).forEach((it, i) => {
      const li = EX.el('li'), row = EX.el('div', 'ex-bullets-row'), tx = EX.el('span', 'ex-bullets-text');
      rich(tx, it.text); row.append(tx); li.append(row);
      if (it.show) {
        const b = EX.el('button', 'ex-bullets-show', it.label || 'show'); b.type = 'button';
        const body = EX.el('div', 'ex-bullets-body'); let built = false;
        const set = on => {
          if (on && o.one) lis.forEach(x => x !== li && x.classList.contains('open') && x.click_());
          li.classList.toggle('open', on); b.textContent = on ? 'hide' : (it.label || 'show');
          if (on && !built) { built = true; try { it.show(body); } catch (e) { console.error(e); body.textContent = 'error: ' + e.message; } }
        };
        b.onclick = () => set(!li.classList.contains('open'));
        li.click_ = () => set(false); li.set_ = set;
        row.append(b); li.append(body);
      }
      lis.push(li); ol.append(li);
    });
    root.append(ol); el.append(root);
    root.api = { open: i => lis[i] && lis[i].set_ && lis[i].set_(true), closeAll: () => lis.forEach(l => l.click_ && l.click_()) };
    return root;
  };
})();
