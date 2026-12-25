// labelled-figure: an inline SVG (or image) with leader-line labels; hover a label or a region and the other lights up.
// USE: EX.labelledFigure(el, data) → root element
// data: {viewBox: '0 0 700 380', draw: fn(svg) adds shapes (each region element gets EX.lfPart(el, id) → class + data-part) , parts: [{id, label, note?, at: [x,y] point on the region, side: 'l'|'r', y: label height}]}
//   also: image?: url → <image> drawn instead of draw()
// opts: none. Narrow screens switch to numbered markers + a tappable list.
// WHEN: realistic anatomy/device pictures (biology, hardware, labs). NOT: abstract ideas (concept-map) or flows.
(function () {
  const EX = window.EX;
  EX.lfPart = function (node, id, line) { node.setAttribute('data-part', id); node.classList.add(line ? 'ex-lf-l' : 'ex-lf-s'); return node; };
  EX.labelledFigure = function (el, d) {
    const root = EX.el('div', 'ex-labelled-figure'), box = EX.el('div'), note = EX.el('div', 'ex-labelled-figure-note');
    root.append(box, note); el.append(root);
    const vb = d.viewBox.split(' ').map(Number), VW = vb[2];
    function draw() {
      box.innerHTML = ''; note.textContent = 'Hover or tap a label.';
      const narrow = (el.clientWidth || 800) < 560;
      const svg = EX.svg('svg', { viewBox: narrow ? [vb[0] + 140, vb[1], VW - 280, vb[3]].join(' ') : d.viewBox, role: 'img' });
      if (d.image) svg.append(EX.svg('image', { href: d.image, x: vb[0], y: vb[1], width: vb[2], height: vb[3] })); else d.draw(svg);
      const regions = id => svg.querySelectorAll('[data-part="' + id + '"]');
      const els = {}, set = (id, on) => (els[id] || []).forEach(e => e.classList.toggle('on', on));
      const info = p => { note.innerHTML = ''; note.append(EX.el('b', null, p.label + '. '), document.createTextNode(p.note || '')); };
      let list = null;
      if (narrow) { list = EX.el('ul', 'ex-labelled-figure-list'); }
      d.parts.forEach((p, i) => {
        els[p.id] = [...regions(p.id)];
        let g;
        if (!narrow) {
          const lx = p.side === 'l' ? 140 : VW - 140, tx = p.side === 'l' ? 134 : VW - 134;
          g = EX.svg('g', { class: 'ex-lf-lbl', tabindex: 0 });
          g.append(EX.svg('path', { class: 'ex-lf-lead', d: 'M' + lx + ' ' + p.y + 'L' + p.at[0] + ' ' + p.at[1] }), EX.svg('circle', { class: 'ex-lf-dot', cx: p.at[0], cy: p.at[1], r: 3 }));
          const t = EX.svg('text', { x: tx, y: p.y + 4, 'text-anchor': p.side === 'l' ? 'end' : 'start' }); t.textContent = p.label; g.append(t);
          g.append(EX.svg('rect', { x: p.side === 'l' ? 0 : VW - 140, y: p.y - 12, width: 140, height: 24, fill: 'transparent' }));
        } else {
          g = EX.svg('g', { class: 'ex-lf-mk' });
          g.append(EX.svg('circle', { class: 'ex-lf-mark', cx: p.at[0], cy: p.at[1], r: 14 }));
          const t = EX.svg('text', { class: 'ex-lf-marknum', x: p.at[0], y: p.at[1] + 5 }); t.textContent = i + 1; g.append(t);
          const li = EX.el('li'); li.append(EX.el('b', null, String(i + 1)), document.createTextNode(p.label)); list.append(li);
          li.onclick = () => { all(false); on(p); };
          p.li = li;
        }
        const on = q => { set(q.id, true); (q.g || {}).classList && q.g.classList.add('on'); if (q.li) q.li.classList.add('on'); info(q); };
        const all = () => { d.parts.forEach(q => { set(q.id, false); q.g && q.g.classList.remove('on'); q.li && q.li.classList.remove('on'); }); };
        p.g = g;
        const enter = () => { all(); on(p); }, leave = () => { all(); note.textContent = 'Hover or tap a label.'; };
        g.onmouseenter = g.onfocus = enter; g.onmouseleave = g.onblur = leave; g.onclick = enter;
        els[p.id].forEach(r => { r.onmouseenter = enter; r.onmouseleave = leave; r.onclick = enter; r.style.cursor = 'pointer'; });
        svg.append(g);
      });
      box.append(svg); if (list) box.append(list);
    }
    draw();
    let w0 = el.clientWidth; window.addEventListener('resize', () => { if (Math.abs(el.clientWidth - w0) > 20) { w0 = el.clientWidth; draw(); } });
    return root;
  };
})();
