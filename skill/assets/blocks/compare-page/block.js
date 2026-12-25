// compare-page: compare mode as a page layout: two full explainer pages, theirs (A) | ours (B), built from normal blocks, rows aligned.
// USE: EX.comparePage(el, data, opts?) → root; root.api = {show('a'|'b'), onion(i, on?)}. Needs blocks/diff-verdict, needs blocks/onion-diff (add_blocks adds both) + the blocks the rows use.
// data: {id?, a:{name, intro?}, b:{name, intro?}, verdict:{aspects:[…as diff-verdict]}, rows:[{title, mark?:'same'|'intent'|'differs', a, b, onion?:{a:graph, b:graph}}]}
//   a / b per row = render(div) | {block:'nodeGraph', data, opts?, parts?:[names]} | 'plain text' | null (not on this side). intro = text or render(div): short "new to this side?" explainer.
//   Parts: any element with data-ex-part="name" in a row's A and B cells are twins: hover one lights both. Twin text differs (or no twin) → marked ≠ / +; data-ex-mark="same|intent|differs" overrides.
//   nodeGraph cells get parts automatically (node ids, edges; node.mark overrides); spec.parts names a block's items in order (bullets li, checklist li). EX.comparePage.tag(el, selector, names) does it by hand.
//   onion = graphs as onion-diff data ({nodes, edges}); two nodeGraph cells get an onion toggle automatically. mark default: from the parts, else none.
// opts: {buttons:true → diff-verdict "Use theirs / Build ours" buttons (EX.send)}
// Desktop: verdict + A|B header pinned on top while scrolling; one page scroll keeps both sides in step; wide boxes scroll sideways together.
// Phone (< 620px): one side at a time, sticky A/B switch. Onion rows show the overlay for both.
// WHEN: compare mode: two versions / two tools / two models, each worth its own explainer. NOT: 3+ options (compare-table); one diagram pair only (onion-diff / split-compare).
(function () {
  const EX = window.EX;
  const GLYPH = { differs: '≠', intent: '◐', only: '+' }, WORD = { same: 'same', intent: 'intent only', differs: 'differs' };
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const txt = x => {   // a part's words without our glyphs; SVG labels joined with ' · '
    const ts = x instanceof SVGElement ? [...(x.tagName === 'text' ? [x] : x.querySelectorAll('text'))] : [x];
    return ts.map(t => { const c = t.cloneNode(true); c.querySelectorAll('.cp-glyph').forEach(g => g.remove()); return norm(c.textContent); }).filter(Boolean).join(' · ');
  };

  EX.comparePage = function (el, d, opts) {
    opts = opts || {};
    if (!EX.diffVerdict || !EX.onionDiff) throw new Error('compare-page needs diff-verdict and onion-diff loaded first');
    const N = { a: d.a.name || 'theirs', b: d.b.name || 'ours' };
    const root = EX.el('div', 'ex-compare-page'); root.dataset.show = 'a';
    const top = EX.el('div', 'cp-verdict');
    EX.diffVerdict(top, Object.assign({ id: d.id, a: N.a, b: N.b }, d.verdict || { aspects: [] }), { buttons: opts.buttons });
    const heads = EX.el('div', 'cp-heads'), sw = {};
    ['a', 'b'].forEach(s => {
      const b = EX.el('button', 'cp-side ' + s); b.type = 'button';
      b.append(EX.el('i', 'cp-ab', s.toUpperCase()), EX.el('span', null, N[s]));
      b.onclick = () => show(s); sw[s] = b; heads.append(b);
    });
    const grid = EX.el('div', 'cp-grid');
    root.append(top, heads, grid); el.append(root);
    function show(s) { root.dataset.show = s; ['a', 'b'].forEach(k => sw[k].setAttribute('aria-pressed', k === s)); }
    show('a');

    function fill(cell, spec) {
      if (spec == null && cell.dataset.r === '-1') return;
      if (spec == null) { cell.classList.add('cp-miss'); cell.append(EX.el('div', 'cp-none', 'not in ' + N[cell.dataset.s])); return; }
      if (typeof spec === 'function') return spec(cell);
      if (typeof spec === 'string') return cell.append(EX.el('p', 'cp-text', spec));
      const fn = EX[spec.block];
      if (!fn) throw new Error('compare-page: block EX.' + spec.block + ' not loaded');
      const r = fn(cell, spec.data, spec.opts);
      const node = r && r.nodeType ? r : (r && r.el) || cell;
      if (spec.block === 'nodeGraph') {
        node.querySelectorAll('.ng-node').forEach((g, i) => { const n = spec.data.nodes[i]; if (n) { g.dataset.exPart = 'node ' + n.id; if (n.mark) g.dataset.exMark = n.mark; } });
        node.querySelectorAll('.ng-edge').forEach((g, i) => { const e = spec.data.edges[i]; if (e) g.dataset.exPart = 'edge ' + e.from + '→' + e.to; });
      }
      if (spec.parts) EX.comparePage.tag(node, 'li', spec.parts);
    }

    function partMarks(row, cells) {    // twins by data-ex-part; returns the worst mark seen
      const P = { a: new Map(), b: new Map() };
      ['a', 'b'].forEach(s => cells[s].querySelectorAll('[data-ex-part]').forEach(x => { if (!P[s].has(x.dataset.exPart)) P[s].set(x.dataset.exPart, x); }));
      let worst = null;
      const rank = { same: 0, intent: 1, differs: 2 };
      ['a', 'b'].forEach(s => P[s].forEach((x, k) => {
        const tw = P[s === 'a' ? 'b' : 'a'].get(k);
        const m = x.dataset.exMark || (tw && tw.dataset.exMark) || (!tw ? 'only' : txt(x) === txt(tw) ? 'same' : 'differs');
        x.classList.add('cp-part', 'cp-m-' + m);
        if (m !== 'same' && x instanceof SVGElement && x.classList.contains('ng-node')) {
          const r = x.querySelector('rect');
          if (r) { const t = EX.svg('text', { x: +r.getAttribute('x') + +r.getAttribute('width') - 4, y: +r.getAttribute('y') + 11, 'text-anchor': 'end', class: 'cp-glyph' }); t.textContent = GLYPH[m]; x.append(t); }
        } else if (m !== 'same' && x instanceof SVGElement && !x.classList.contains('ng-edge')) {
          const t = [...x.querySelectorAll('text')].pop(); if (t) { const sp = EX.svg('tspan', { class: 'cp-glyph', dx: 4 }); sp.textContent = GLYPH[m]; t.append(sp); }
        } else if (m !== 'same') x.dataset.cpGlyph = GLYPH[m];
        const mm = m === 'only' ? 'differs' : m;
        if (worst == null || rank[mm] > rank[worst]) worst = mm;
      }));
      return worst;
    }

    function mkMark(kind) {
      const m = EX.diffVerdict.mark(kind); m.setAttribute('class', 'mk ' + kind); return m;
    }

    const rowsApi = [];
    function addRow(r, i, intro) {
      const head = EX.el('div', 'cp-head'), title = EX.el('span', 'cp-title', r.title), say = EX.el('span', 'cp-say');
      head.append(title, say);
      const cells = {};
      ['a', 'b'].forEach(s => { cells[s] = EX.el('div', 'cp-cell c' + s); cells[s].dataset.s = s; cells[s].dataset.r = i; });
      const ov = EX.el('div', 'cp-onion');
      grid.append(head, cells.a, cells.b, ov);
      ['a', 'b'].forEach(s => { try { fill(cells[s], r[s]); } catch (e) { console.error(e); cells[s].append(EX.el('div', 'cp-none', 'error: ' + e.message)); } });
      if (intro) { head.classList.add('cp-intro'); ['a', 'b'].forEach(s => r[s] == null && cells[s].classList.add('cp-empty')); return; }
      const auto = partMarks(r, cells), mark = r.mark || auto;
      if (mark) { head.classList.add('m-' + mark); head.prepend(mkMark(mark)); say.dataset.idle = WORD[mark]; say.textContent = WORD[mark]; }
      // hover a part: its twin lights on the other side; the head line says both texts (the twin may be hidden on a phone)
      const lit = k => [cells.a, cells.b].forEach(c => c.querySelectorAll('[data-ex-part]').forEach(x => x.classList.toggle('cp-on', x.dataset.exPart === k)));
      const tell = k => {
        if (!k) { say.textContent = say.dataset.idle || ''; say.classList.remove('live'); return; }
        const t = s => { const x = cells[s].querySelector('[data-ex-part="' + CSS.escape(k) + '"]'); return x ? txt(x).slice(0, 70) : '—'; };
        say.textContent = 'A: ' + t('a') + '  ·  B: ' + t('b'); say.classList.add('live');
      };
      [cells.a, cells.b].forEach(c => {
        c.addEventListener('pointerover', e => { const x = e.target.closest && e.target.closest('[data-ex-part]'); if (x && c.contains(x)) { lit(x.dataset.exPart); tell(x.dataset.exPart); } else { lit(null); tell(null); } });
        c.addEventListener('pointerleave', () => { lit(null); tell(null); });
        c.addEventListener('focusin', e => { const x = e.target.closest && e.target.closest('[data-ex-part]'); if (x) { lit(x.dataset.exPart); tell(x.dataset.exPart); } });
      });
      // onion toggle: explicit graphs, or derived from two nodeGraph cells
      const isG = x => x && x.block === 'nodeGraph';
      const og = r.onion || (isG(r.a) && isG(r.b) ? { a: r.a.data, b: r.b.data } : null);
      let api = { onion() {} };
      if (og) {
        const seg = EX.el('span', 'cp-seg'), bs = {};
        [['split', 'side by side'], ['onion', 'onion skin']].forEach(([k, lab]) => { const b = EX.el('button', null, lab); b.type = 'button'; b.onclick = () => set(k === 'onion'); bs[k] = b; seg.append(b); });
        head.append(seg);
        let built = false;
        const set = on => {
          if (on && !built) { built = true; EX.onionDiff(ov, { a: Object.assign({ name: N.a }, og.a), b: Object.assign({ name: N.b }, og.b) }); }
          [head, cells.a, cells.b, ov].forEach(x => x.classList.toggle('cp-ov', on));
          bs.split.setAttribute('aria-pressed', !on); bs.onion.setAttribute('aria-pressed', on);
        };
        set(false); api = { onion: set };
      }
      rowsApi.push(api);
      // wide boxes (diagrams, code) scroll sideways together: pair scroll boxes by order inside the twin cells
      let busy = false;
      const boxes = c => [...c.querySelectorAll('*')].filter(x => /auto|scroll/.test(getComputedStyle(x).overflowX));
      [['a', 'b'], ['b', 'a']].forEach(([s, o]) => cells[s].addEventListener('scroll', e => {
        if (busy) return; const i = boxes(cells[s]).indexOf(e.target), tw = i >= 0 && boxes(cells[o])[i];
        if (!tw) return; busy = true; tw.scrollLeft = e.target.scrollLeft; requestAnimationFrame(() => { busy = false; });
      }, true));
    }

    const intro = s => d[s].intro;
    if (intro('a') || intro('b')) addRow({ title: 'New to ' + (intro('a') && intro('b') ? 'these' : N[intro('a') ? 'a' : 'b']) + '? Short intro', a: intro('a') || null, b: intro('b') || null }, -1, true);
    (d.rows || []).forEach((r, i) => addRow(r, i));

    // pinned verdict: compact (detail line hidden) once the page scrolls under it; header sits below it
    const fit = () => root.style.setProperty('--cp-vh', top.offsetHeight + 'px');
    if (window.ResizeObserver) new ResizeObserver(fit).observe(top); fit();
    const onScroll = () => { if (!root.isConnected) return removeEventListener('scroll', onScroll); root.classList.toggle('cp-stuck', root.getBoundingClientRect().top < -4); };
    addEventListener('scroll', onScroll, { passive: true });
    root.api = { show, onion: (i, on) => rowsApi[i] && rowsApi[i].onion(on !== false) };
    return root;
  };

  // name a block's items as parts, in order: EX.comparePage.tag(bulletsRoot, 'li', ['kit', 'jobs', null, 'inbox'])
  EX.comparePage.tag = function (el, sel, names) {
    [...el.querySelectorAll(sel)].filter(x => !(x.parentElement && x.parentElement.closest(sel) && el.contains(x.parentElement.closest(sel)))).forEach((x, i) => { if (names[i]) x.dataset.exPart = names[i]; });
    return el;
  };
})();
