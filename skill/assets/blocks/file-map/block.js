// file-map: a codebase's folder tree (or nested boxes), every entry with a ≤8-word role; click folders to open them.
// USE: EX.fileMap(el, data, opts?) → root element; .api = {expand(bool), view('tree'|'boxes')}
// data: {name, role?, hot?, children?:[same shape]}   folders = entries with children; hot = "start here" mark
// opts: {open:2 (folder depth opened at start; default 2), view:'tree'|'boxes' (default tree), toggle:true (show tree/boxes switch)}
// WHEN: "what's in this repo / skill / folder"; where things live and what each part is for.
// NOT: how the parts call each other (node-graph); what happens in order (flow-steps).
(function () {
  const EX = window.EX;
  EX.fileMap = function (el, data, opts) {
    opts = opts || {}; const root = EX.el('div', 'ex-file-map'), bar = EX.el('div', 'fm-bar'), body = EX.el('div', 'fm-body');
    const open = new Set(); let view = opts.view === 'boxes' ? 'boxes' : 'tree', all = false;
    const isDir = n => n.children && n.children.length;
    (function seed(n, d, p) { n._k = p; if (isDir(n)) { if (d < (opts.open == null ? 2 : opts.open)) open.add(p); n.children.forEach((c, i) => seed(c, d + 1, p + '/' + i)); } })(data, 0, 'r');
    function tree(n, depth) {
      const wrap = EX.el('div', 'fm-node'), dir = isDir(n), row = EX.el(dir ? 'button' : 'div', 'fm-row' + (dir ? ' dir' : ''));
      if (dir) { row.type = 'button'; row.setAttribute('aria-expanded', open.has(n._k)); }
      row.append(EX.el('span', 'fm-caret', dir ? (open.has(n._k) ? '▾' : '▸') : ''), EX.el('span', 'fm-name' + (n.hot ? ' hot' : ''), n.name + (dir && !/\/$/.test(n.name) ? '/' : '')));
      if (n.role) row.append(EX.el('span', 'fm-role', n.role));
      wrap.append(row);
      if (dir) { row.onclick = () => { open.has(n._k) ? open.delete(n._k) : open.add(n._k); draw(); };
        if (open.has(n._k)) { const kids = EX.el('div', 'fm-kids'); n.children.forEach(c => kids.append(tree(c, depth + 1))); wrap.append(kids); } }
      return wrap;
    }
    function boxes(n, depth) {
      const dir = isDir(n), b = EX.el('div', 'fm-box' + (dir ? ' dir' : '') + (n.hot ? ' hot' : ''));
      const h = EX.el(dir ? 'button' : 'div', 'fm-bh'); if (dir) h.type = 'button';
      h.append(EX.el('span', 'fm-name', (dir && open.has(n._k) ? '▾ ' : dir ? '▸ ' : '') + n.name + (dir && !/\/$/.test(n.name) ? '/' : '')));
      if (n.role) h.append(EX.el('span', 'fm-role', n.role));
      b.append(h);
      if (dir) { h.onclick = () => { open.has(n._k) ? open.delete(n._k) : open.add(n._k); draw(); };
        if (open.has(n._k)) { const kids = EX.el('div', 'fm-bk'); n.children.forEach(c => kids.append(boxes(c, depth + 1))); b.append(kids); } }
      return b;
    }
    function draw() { body.innerHTML = ''; body.className = 'fm-body ' + view; body.append(view === 'tree' ? tree(data, 0) : boxes(data, 0));
      tv.classList.toggle('on', view === 'tree'); bv.classList.toggle('on', view === 'boxes'); ex.textContent = all ? 'collapse' : 'expand all'; }
    function expand(on) { all = on; open.clear(); if (on) (function w(n) { if (isDir(n)) { open.add(n._k); n.children.forEach(w); } })(data); else open.add(data._k); draw(); }
    const mk = (t, f) => { const b = EX.el('button', 'fm-btn', t); b.type = 'button'; b.onclick = f; return b; };
    const tv = mk('tree', () => { view = 'tree'; draw(); }), bv = mk('boxes', () => { view = 'boxes'; draw(); }), ex = mk('', () => expand(!all));
    if (opts.toggle !== false) bar.append(tv, bv); bar.append(EX.el('span', 'fm-sp'), ex);
    root.append(bar, body); el.append(root); draw();
    root.api = { expand, view: v => { view = v; draw(); } };
    return root;
  };
})();
