// hover-note: prose where marked terms show a short definition on hover or tap, with bold/italic/highlight and "explained earlier" links.
// USE: EX.hoverNote(el, data) → root element
// data: {paras: ['text with markup', or {id:'anchor-id', text:'...'}]}. Markup: [[term|definition]], [[term|definition|#id]] (adds an "explained earlier" link), **bold**, _italic_, ==highlight==
// opts: none
// WHEN: any prose paragraph with jargon; keeps text short while the definition sits one hover away. NOT: for long definitions (use bullets with a show) or whole-concept analogies (use analogy).
(function () {
  const EX = window.EX;
  let tip = null, cur = null;
  function hide() { if (tip) tip.classList.remove('on'); if (cur) cur.classList.remove('on'); cur = null; }
  function showTip(term, def, anchor) {
    if (!tip) {
      tip = EX.el('div', 'ex-hover-note-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip);
      document.addEventListener('click', e => { if (!e.target.closest('.ex-hover-note-term') && !e.target.closest('.ex-hover-note-tip')) hide(); });
      window.addEventListener('scroll', hide, true);
    }
    if (cur) cur.classList.remove('on');
    cur = term; term.classList.add('on');
    tip.textContent = def;
    if (anchor) {
      const a = EX.el('a', null, 'explained earlier ↑'); a.href = anchor;
      a.onclick = e => { e.preventDefault(); const t = document.querySelector(anchor); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.remove('ex-hover-note-flash'); void t.offsetWidth; t.classList.add('ex-hover-note-flash'); } hide(); };
      tip.append(a);
    }
    tip.classList.add('on');
    const r = term.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    let x = Math.min(Math.max(8, r.left + r.width / 2 - tr.width / 2), innerWidth - tr.width - 8);
    let y = r.top - tr.height - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function rich(p, s) {
    s.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|_[^_]+_|==[^=]+==)/).forEach(t => {
      if (t.startsWith('[[')) {
        const [w, def, anc] = t.slice(2, -2).split('|');
        const b = EX.el('button', 'ex-hover-note-term', w); b.type = 'button';
        b.onmouseenter = () => showTip(b, def, anc);
        b.onfocus = () => showTip(b, def, anc);
        b.onclick = e => { e.stopPropagation(); if (cur === b && tip.classList.contains('on') && e.detail > 0 && 'ontouchstart' in window) hide(); else showTip(b, def, anc); };
        b.onmouseleave = () => { setTimeout(() => { if (cur === b && !tip.matches(':hover') && !('ontouchstart' in window)) hide(); }, 250); };
        p.append(b);
      } else if (t.startsWith('**')) p.append(EX.el('b', null, t.slice(2, -2)));
      else if (t.startsWith('==')) p.append(EX.el('mark', null, t.slice(2, -2)));
      else if (t.length > 2 && t[0] === '_' && t.endsWith('_')) p.append(EX.el('i', null, t.slice(1, -1)));
      else p.append(document.createTextNode(t));
    });
  }
  EX.hoverNote = function (el, d) {
    const root = EX.el('div', 'ex-hover-note');
    d.paras.forEach(x => { const p = EX.el('p'); if (x.id) p.id = x.id; rich(p, x.text || x); root.append(p); });
    el.append(root);
    return root;
  };
})();
