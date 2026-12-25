// concept-map: abstract clusters of ideas with soft grouping and relation-labelled links.
// USE: EX.conceptMap(el, data) → root element
// data: {clusters: [{id, label}], nodes: [{id, label, cluster?, x, y (0-100), m?: [x,y] for phone, core?: true, note?}], links: [{from, to, label}], tall?: 1.3 (phone height / width)}
// opts: none
// WHEN: social science / general ideas, "how things relate" with no flow or mechanism. Hover a node to isolate its links. NOT: for processes (flow block) or system design (node-graph).
(function () {
  const EX = window.EX;
  const CC = ['--c1', '--c2', '--c3', '--c4', '--c5'];
  EX.conceptMap = function (el, d) {
    const root = EX.el('div', 'ex-concept-map'), box = EX.el('div'), note = EX.el('div', 'ex-concept-map-note');
    root.append(box, note); el.append(root);
    function wrap(s, n) { const out = []; let cur = ''; s.split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); out.push(cur); return out; }
    function draw() {
      box.innerHTML = '';
      const W = Math.max(320, el.clientWidth || 800), phone = W < 560;
      const H = phone ? W * (d.tall || 1.7) : Math.min(W * .58, 520);
      const svg = EX.svg('svg', { viewBox: '0 0 ' + W + ' ' + H });
      const defs = EX.svg('defs'), mk = EX.svg('marker', { id: 'cmA', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      mk.append(EX.svg('path', { d: 'M0 1L10 5L0 9z', class: 'ex-concept-map-arrow' })); defs.append(mk); svg.append(defs);
      const N = {};
      d.nodes.forEach(n => {
        const p = phone && n.m ? n.m : [n.x, n.y], lines = wrap(n.label, phone ? 14 : 18);
        const w = Math.max(...lines.map(l => l.length)) * 7.2 + 22, h = lines.length * 16 + 14;
        N[n.id] = { n, lines, w, h, cx: p[0] / 100 * (W - w) + w / 2, cy: p[1] / 100 * (H - h) + h / 2 };
      });
      const hullG = EX.svg('g'), edgeG = EX.svg('g'), nodeG = EX.svg('g'); svg.append(hullG, edgeG, nodeG);
      (d.clusters || []).forEach((c, ci) => {
        const ms = d.nodes.filter(n => n.cluster === c.id).map(n => N[n.id]); if (!ms.length) return;
        const pad = 16, x0 = Math.min(...ms.map(m => m.cx - m.w / 2)) - pad, x1 = Math.max(...ms.map(m => m.cx + m.w / 2)) + pad;
        const y0 = Math.min(...ms.map(m => m.cy - m.h / 2)) - pad - 14, y1 = Math.max(...ms.map(m => m.cy + m.h / 2)) + pad;
        const g = EX.svg('g', { 'data-c': c.id });
        g.append(EX.svg('rect', { class: 'ex-concept-map-hull', x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 6, fill: EX.css(CC[ci % 5].replace('--c', '--c') + '-soft') }));
        const t = EX.svg('text', { class: 'ex-concept-map-cl', x: x0 + 8, y: y0 + 14 }); t.textContent = c.label; g.append(t); hullG.append(g);
      });
      const edges = [];
      d.links.forEach(l => {
        const a = N[l.from], b = N[l.to]; if (!a || !b) return;
        const dx = b.cx - a.cx, dy = b.cy - a.cy;
        const clip = (m, sx, sy) => { const k = Math.min(m.w / 2 / Math.abs(sx || 1e-9), m.h / 2 / Math.abs(sy || 1e-9)); return k; };
        const ka = clip(a, dx, dy), kb = clip(b, dx, dy);
        const x1 = a.cx + dx * ka, y1 = a.cy + dy * ka, x2 = b.cx - dx * kb - 0, y2 = b.cy - dy * kb;
        const g = EX.svg('g');
        const ln = EX.svg('line', { class: 'ex-concept-map-edge', x1, y1, x2, y2, 'marker-end': 'url(#cmA)' });
        const rl = EX.svg('text', { class: 'ex-concept-map-rel', x: (x1 + x2) / 2, y: (y1 + y2) / 2 + 4, 'text-anchor': 'middle' }); rl.textContent = l.label;
        g.append(ln, rl); edgeG.append(g); edges.push({ g, ln, l });
      });
      const nodes = [];
      d.nodes.forEach(n => {
        const m = N[n.id], g = EX.svg('g', { class: 'ex-concept-map-node' + (n.core ? ' core' : ''), tabindex: 0 });
        g.append(EX.svg('rect', { x: m.cx - m.w / 2, y: m.cy - m.h / 2, width: m.w, height: m.h, rx: 4 }));
        const t = EX.svg('text', { 'text-anchor': 'middle' });
        m.lines.forEach((s, i) => { const ts = EX.svg('tspan', { x: m.cx, y: m.cy - m.h / 2 + 20 + i * 16 }); ts.textContent = s; t.append(ts); });
        g.append(t);
        const on = () => {
          root.classList.add('dim'); const keep = new Set([n.id]);
          edges.forEach(e => { const hit = e.l.from === n.id || e.l.to === n.id; e.g.classList.toggle('dim', !hit); e.ln.classList.toggle('on', hit); if (hit) { keep.add(e.l.from); keep.add(e.l.to); } });
          nodes.forEach(x => x.g.classList.toggle('dim', !keep.has(x.n.id)));
          note.innerHTML = ''; if (n.note) note.append(EX.el('b', null, n.label + '. '), document.createTextNode(n.note));
        };
        const off = () => { root.classList.remove('dim'); edges.forEach(e => { e.g.classList.remove('dim'); e.ln.classList.remove('on'); }); nodes.forEach(x => x.g.classList.remove('dim')); note.innerHTML = ''; };
        g.onmouseenter = g.onfocus = on; g.onmouseleave = g.onblur = off; g.onclick = e => { e.stopPropagation(); on(); };
        nodes.push({ g, n }); nodeG.append(g);
      });
      svg.onclick = () => { root.classList.remove('dim'); };
      box.append(svg);
    }
    draw();
    let w0 = el.clientWidth; window.addEventListener('resize', () => { if (Math.abs(el.clientWidth - w0) > 20) { w0 = el.clientWidth; draw(); } });
    EX.onTheme(draw);
    return root;
  };
})();
