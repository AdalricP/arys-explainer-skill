// code-diagram: code on one side, a boxes-and-arrows diagram on the other; code regions and boxes linked by colour AND letter label, hover/tap one lights the other.
// USE: EX.codeDiagram(el, {code, lang, title?, regions, boxes, arrows}, opts?) → root. Needs blocks/code (block.js + block.css) loaded first.
// data: regions [{id, label, from, to}] (line numbers, no overlap; letter A, B... and colour assigned in order); boxes [{id, col, row, label ≤22 chars, sub?, region?}] (no region = outside the script, dashed); arrows [{from, to, label?}] (box ids; label is a verb); keep ≤ 2 columns so it fits a phone
// opts: {start: first line number, diagram: 'boxes' (default) | 'algo', trace?}
// ALGO mode (opts.diagram:'algo', for CS / algorithm code: branches, loops): instead of boxes/arrows give algo-flow data {nodes, edges} (each node may carry region: id); opts.trace is passed on and lights the current node's code region. Only this mode Needs blocks/algo-flow too.
// WHEN: "how this script works": a few named stages in code you want mapped to a picture of the flow; algo mode when the logic (if/else, loops) is the point. NOT: code alone (code), plain flow without code (a node-graph block), flowchart without code (algo-flow).
(function () {
  const EX = window.EX;
  const BW = 156, BH = 58, GX = 52, GY = 46, PAD = 10;
  const COL = ['--c1', '--c2', '--c3', '--c4', '--c5'];
  EX.codeDiagram = function (el, d, o) {
    o = o || {};
    const root = EX.el('div', 'ex-code-diagram');
    const toks = EX.highlight(String(d.code).replace(/\n$/, ''), d.lang);
    const start = o.start || d.start || 1;
    const reg = {}, regOf = {};
    d.regions.forEach((r, i) => {
      r.letter = String.fromCharCode(65 + i); r.col = COL[i % COL.length]; reg[r.id] = r;
      for (let n = r.from; n <= r.to; n++) regOf[n] = r;
    });
    const nodes = {};   // id -> [elements to light]
    const add = (id, e) => (nodes[id] = nodes[id] || []).push(e);

    // code
    const code = EX.el('div', 'ex-code ex-code-diagram-code');
    const head = EX.el('div', 'ex-code-head');
    head.append(EX.el('span', 'ex-code-title', d.title || ''), EX.el('span', 'ex-code-lang', d.lang || ''));
    const body = EX.el('div', 'ex-code-body'), inner = EX.el('div', 'ex-code-in');
    body.append(inner); code.append(head, body);
    toks.forEach((tk, i) => {
      const n = start + i, r = regOf[n];
      const row = EX.el('div', 'ex-code-l');
      const g = EX.el('span', 'ex-code-g');
      if (r) {
        row.classList.add('ex-code-diagram-r');
        row.style.setProperty('--rc', 'var(' + r.col + ')'); row.style.setProperty('--rs', 'var(' + r.col + '-soft)');
        if (n === r.from) { row.classList.add('first'); g.append(EX.el('span', 'ex-code-diagram-tag', r.letter)); }
        add(r.id, row);
      }
      const t = EX.el('span', 'ex-code-t'); t.append(EX.hlNodes(tk));
      row.append(g, EX.el('span', 'ex-code-num', String(n)), t);
      inner.append(row);
    });

    const algo = o.diagram === 'algo', dia = EX.el('div', 'ex-code-diagram-dia' + (algo ? ' algo' : ''));
    let flowEls = {}, stepOn = null, pinned = null, hover = null;
    if (algo) {
      root.classList.add('is-algo');
      const fd = d.flow || d, nodesA = fd.nodes.map(n => { const r = reg[n.region]; return r ? Object.assign({}, n, { tag: r.letter, color: r.col }) : n; });
      root.append(code, dia); el.append(root);
      EX.algoFlow(dia, { nodes: nodesA, edges: fd.edges }, { trace: o.trace, step: o.step,
        onDraw(g) { flowEls = {}; nodesA.forEach(n => { if (reg[n.region]) { (flowEls[n.region] = flowEls[n.region] || []).push(g[n.id]); g[n.id].setAttribute('tabindex', '0'); bind(n.region, g[n.id]); } }); paint(); },
        onStep(i, s) { const n = nodesA.find(x => x.id === s.at); stepOn = n && reg[n.region] ? n.region : null; paint(); } });
    } else {
      // diagram
      const cols = Math.max(...d.boxes.map(b => b.col)) + 1, rows = Math.max(...d.boxes.map(b => b.row)) + 1;
      const W = PAD * 2 + cols * BW + (cols - 1) * GX, H = PAD * 2 + rows * BH + (rows - 1) * GY;
      const svg = EX.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, class: 'ex-code-diagram-svg', role: 'img' });
      const defs = EX.svg('defs'), mk = EX.svg('marker', { id: 'cd-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      mk.append(EX.svg('path', { d: 'M0 0L10 5L0 10z', class: 'ex-code-diagram-ah' })); defs.append(mk); svg.append(defs);
      const pos = {}; d.boxes.forEach(b => { pos[b.id] = { x: PAD + b.col * (BW + GX), y: PAD + b.row * (BH + GY), b }; });
      (d.arrows || []).forEach(a => {
        const A = pos[a.from], B = pos[a.to]; let p, lx, ly, anchor = 'middle';
        const ax = A.x + BW / 2, bx = B.x + BW / 2;
        if (A.y === B.y) {
          const l2r = B.x > A.x, x1 = l2r ? A.x + BW : A.x, x2 = l2r ? B.x : B.x + BW, y = A.y + BH / 2;
          p = 'M' + x1 + ' ' + y + 'H' + x2; lx = (x1 + x2) / 2; ly = y - 6;
        } else {
          const down = B.y > A.y, y1 = down ? A.y + BH : A.y, y2 = down ? B.y : B.y + BH, my = (y1 + y2) / 2;
          if (ax === bx) { p = 'M' + ax + ' ' + y1 + 'V' + y2; lx = ax + 7; ly = my + 4; anchor = 'start'; }
          else { p = 'M' + ax + ' ' + y1 + 'V' + my + 'H' + bx + 'V' + y2; lx = (ax + bx) / 2; ly = my - 6; }
        }
        svg.append(EX.svg('path', { d: p, class: 'ex-code-diagram-ar', 'marker-end': 'url(#cd-arrow)' }));
        if (a.label) { const t = EX.svg('text', { x: lx, y: ly, 'text-anchor': anchor, class: 'ex-code-diagram-al' }); t.textContent = a.label; svg.append(t); }
      });
      d.boxes.forEach(b => {
        const P = pos[b.id], r = reg[b.region];
        const g = EX.svg('g', { class: 'ex-code-diagram-box' + (r ? '' : ' ext'), transform: 'translate(' + P.x + ' ' + P.y + ')' });
        const rect = EX.svg('rect', { width: BW, height: BH, rx: 4 });
        if (r) { rect.style.stroke = 'var(' + r.col + ')'; rect.style.fill = 'var(' + r.col + '-soft)'; }
        const t1 = EX.svg('text', { x: 10, y: b.sub ? 23 : 34, class: 'ex-code-diagram-bl' });
        if (r) { const L = EX.svg('tspan', { class: 'ex-code-diagram-bt' }); L.textContent = r.letter + '  '; t1.append(L); }
        t1.append(document.createTextNode(b.label));
        g.append(rect, t1);
        if (b.sub) { const t2 = EX.svg('text', { x: r ? 28 : 10, y: 42, class: 'ex-code-diagram-bs' }); t2.textContent = b.sub; g.append(t2); }
        if (r) { g.setAttribute('tabindex', '0'); add(r.id, g); }
        svg.append(g);
      });
      dia.append(svg);
      root.append(code, dia); el.append(root);
    }

    // linking
    function paint() {
      const on = hover || pinned || stepOn;
      root.classList.toggle('has-on', !!on);
      [nodes, flowEls].forEach(m => Object.keys(m).forEach(id => m[id].forEach(e => e.classList.toggle('on', id === on))));
    }
    function bind(id, e) {
      e.addEventListener('mouseenter', () => { hover = id; paint(); });
      e.addEventListener('mouseleave', () => { hover = null; paint(); });
      e.addEventListener('focus', () => { hover = id; paint(); });
      e.addEventListener('blur', () => { hover = null; paint(); });
      e.addEventListener('click', () => { pinned = pinned === id ? null : id; paint(); });
    }
    Object.keys(nodes).forEach(id => nodes[id].forEach(e => bind(id, e)));
    paint();
    root.api = { light(id) { pinned = id; paint(); } };
    return root;
  };
})();
