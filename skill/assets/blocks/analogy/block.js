// analogy: two columns, the familiar thing <-> the real thing, matching parts joined by lines, breaking parts dashed + marked.
// USE: EX.analogy(el, data) → root element
// data: {left: 'Light at a window', right: 'Heat at an interface', pairs: [{a: 'familiar part', b: 'real part', note?: 'shown on hover', breaks?: true}]} (3-6 pairs)
// opts: none
// WHEN: explaining something unfamiliar through something familiar; hover a pair to read its note, dashed pairs are where the analogy fails. NOT: for a process over time (use a flow/steps block).
(function () {
  const EX = window.EX;
  EX.analogy = function (el, d) {
    const root = EX.el('div', 'ex-analogy'), box = EX.el('div');
    root.append(box); el.append(root);
    function draw() {
    box.innerHTML = '';
    const narrow = (el.clientWidth || 800) < 520;
    const W = narrow ? 380 : 600, bw = narrow ? 165 : 230, rh = narrow ? 52 : 46, gap = 20, top = 30, n = d.pairs.length, wl = narrow ? 18 : 26;
    const H = top + n * rh + (n - 1) * gap + 6;
    const svg = EX.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    [[0, d.left], [W - bw, d.right]].forEach(c => { const t = EX.svg('text', { x: c[0], y: 14, class: 'ex-analogy-col' }); t.textContent = c[1]; svg.append(t); });
    const note = EX.el('div', 'ex-analogy-note');
    const dflt = 'Hover or tap a pair.';
    note.textContent = dflt;
    function words(g, txt, cx, y0) {
      const parts = txt.length > wl ? [txt.slice(0, txt.lastIndexOf(' ', wl)), txt.slice(txt.lastIndexOf(' ', wl) + 1)] : [txt];
      const t = EX.svg('text', { x: cx, y: parts.length > 1 ? y0 + 19 : y0 + 27, 'text-anchor': 'middle' });
      parts.forEach((s, i) => { const ts = EX.svg('tspan', { x: cx, dy: i ? 15 : 0 }); ts.textContent = s; t.append(ts); });
      g.append(t);
    }
    const pairs = [];
    d.pairs.forEach((p, i) => {
      const y = top + i * (rh + gap);
      const g = EX.svg('g', { class: 'ex-analogy-pair' + (p.breaks ? ' ex-analogy-break' : ''), tabindex: 0 });
      const mid = y + rh / 2;
      g.append(EX.svg('path', { class: 'ex-analogy-link', d: 'M' + bw + ' ' + mid + 'H' + (W - bw) }));
      if (p.breaks) {
        const cx = W / 2;
        g.append(EX.svg('path', { class: 'ex-analogy-x', d: 'M' + (cx - 7) + ' ' + (mid - 7) + 'l14 14M' + (cx + 7) + ' ' + (mid - 7) + 'l-14 14' }));
      }
      [[0, p.a], [W - bw, p.b]].forEach(c => {
        const nd = EX.svg('g', { class: 'ex-analogy-node' });
        nd.append(EX.svg('rect', { x: c[0], y, width: bw, height: rh, rx: 4 }));
        words(nd, c[1], c[0] + bw / 2, y); g.append(nd);
      });
      const show = () => { pairs.forEach(q => q.classList.remove('on')); g.classList.add('on'); note.innerHTML = ''; note.append(EX.el('b', null, p.breaks ? 'Breaks here. ' : ''), document.createTextNode(p.note || (p.a + ' ↔ ' + p.b))); };
      g.onmouseenter = g.onfocus = g.onclick = show;
      pairs.push(g); svg.append(g);
    });
    box.append(svg, note);
    const key = EX.el('div', 'ex-analogy-key'); key.append(EX.el('span', null, 'matches'), EX.el('span', 'brk', 'analogy breaks'));
    box.append(key);
    }
    draw();
    let w0 = el.clientWidth; window.addEventListener('resize', () => { if (Math.abs(el.clientWidth - w0) > 20) { w0 = el.clientWidth; draw(); } });
    return root;
  };
})();
