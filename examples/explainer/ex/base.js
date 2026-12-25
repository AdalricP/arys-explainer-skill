// Explainer base. Load before any block. Gives every block the same tiny helpers on window.EX.
//   EX.el(tag, cls?, text?)          make an element
//   EX.svg(tag, attrs?)              make an SVG element
//   EX.css(name)                     read a theme token, e.g. EX.css('--hl')
//   EX.theme()                       add the day/night toggle (bottom right); remembers the choice
//   EX.send(msg)                     send a message to Claude (direct via scripts/listen.py, else clipboard + toast)
//   EX.helper                        Promise → {model} when served by scripts/listen.py with chat, else null
//   EX.ask(messages, context, onText) Chat panel → listen.py → `claude -p`; onText(sofar) while streaming;
//                                    resolves {reply, notes}. messages = [{role:'user'|'claude', text}]
//   EX.notes.list(page) / .add(note, page, asked) / .del(id)   notes for Claude Code (.explainer-notes.md)
//   EX.onTheme(fn)                   call fn when the theme flips (canvas/SVG blocks redraw)
//   EX.stage(title, examples)        viewer: block alone, centred, blank page, prev/next through examples
//                                    examples = [{name, render(slot)}]
(function () {
  const EX = window.EX = window.EX || {};
  const SVGNS = 'http://www.w3.org/2000/svg';

  EX.el = function (tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  EX.svg = function (tag, attrs) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in (attrs || {})) e.setAttribute(k, attrs[k]);
    return e;
  };
  EX.css = function (name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  };

  const themeFns = [];
  EX.onTheme = function (fn) { themeFns.push(fn); };
  function isDark() {
    const t = document.documentElement.dataset.theme;
    if (t) return t === 'dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }
  EX.isDark = isDark;
  EX.theme = function () {
    let saved = null;
    try { saved = localStorage.getItem('ex-theme'); } catch (e) {}
    if (saved) document.documentElement.dataset.theme = saved;
    if (document.querySelector('.ex-theme')) return;
    const b = EX.el('button', 'ex-theme');
    b.type = 'button';
    const paint = () => { b.textContent = isDark() ? '☾ night' : '☀ day'; b.title = 'switch to ' + (isDark() ? 'day' : 'night'); };
    b.onclick = () => {
      const next = isDark() ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('ex-theme', next); } catch (e) {}
      paint();
      themeFns.forEach(f => { try { f(next); } catch (e) { console.error(e); } });
    };
    paint();
    document.body.append(b);
  };

  let toastEl = null, toastT = 0;
  EX.toast = function (text) {
    if (!toastEl) { toastEl = EX.el('div', 'ex-toast'); document.body.append(toastEl); }
    toastEl.textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  };
  // The one place a page talks to Claude. Direct line when the page is served by scripts/listen.py
  // (it answers GET /ex-send); otherwise, or if the POST fails, clipboard + "paste to Claude".
  let direct = false;
  if (/^https?:$/.test(location.protocol)) {
    try { fetch('/ex-send').then(r => r.ok && r.text()).then(t => { direct = t === 'ok'; }, () => {}); } catch (e) {}
  }
  function copy(text) {
    const done = () => EX.toast('Copied. Paste to Claude');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => EX.toast('Tell Claude: ' + text));
    } else { EX.toast('Tell Claude: ' + text); }
  }
  // Chat + notes go through listen.py too; blocks never fetch themselves.
  EX.helper = /^https?:$/.test(location.protocol)
    ? fetch('/ex-chat').then(r => (r.ok ? r.json() : null)).then(j => (j && j.ok ? j : null), () => null)
    : Promise.resolve(null);
  EX.ask = async function (messages, context, onText) {
    const r = await fetch('/ex-chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages, context: context || {} }) });
    if (!r.ok || !r.body) throw new Error('helper said ' + r.status);
    const rd = r.body.getReader(), dec = new TextDecoder();
    let buf = '', sofar = '';
    for (;;) {
      const { value, done } = await rd.read();
      if (value) buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        if (!line.trim()) continue;
        const ev = JSON.parse(line);
        if (ev.t === 'delta') { sofar += ev.text; if (onText) onText(sofar); }
        else if (ev.t === 'done') return { reply: ev.reply, notes: ev.notes || [] };
        else if (ev.t === 'error') throw new Error(ev.error);
      }
      if (done) throw new Error('reply cut off');
    }
  };
  const j = (url, body) => fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    .then(r => { if (!r.ok) throw new Error('helper said ' + r.status); return r.json(); });
  EX.notes = {
    list: page => j('/ex-notes' + (page ? '?page=' + encodeURIComponent(page) : '')),
    add: (note, page, asked) => j('/ex-notes', { note: note, page: page, asked: asked }),
    del: id => j('/ex-notes', { delete: id })
  };
  EX.send = function (msg) {
    const text = String(msg);
    if (direct) {
      fetch('/ex-send', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: text })
        .then(r => { if (!r.ok) throw 0; EX.toast('Sent to Claude'); })
        .catch(() => { direct = false; copy(text); });
    } else { copy(text); }
    document.dispatchEvent(new CustomEvent('ex:send', { detail: { text: text } }));
  };

  EX.stage = function (title, examples) {
    document.body.classList.add('ex-stage');
    document.body.innerHTML = '';
    const head = EX.el('div', 'ex-stage-title');
    const slot = EX.el('div', 'ex-slot');
    const bar = EX.el('div', 'ex-stage-bar');
    const prev = EX.el('button', null, '←'), next = EX.el('button', null, '→'), lab = EX.el('span');
    prev.type = next.type = 'button';
    bar.append(prev, lab, next);
    document.body.append(head, slot, bar);
    let i = 0;
    try { const h = parseInt(location.hash.slice(1), 10); if (h >= 1 && h <= examples.length) i = h - 1; } catch (e) {}
    function show() {
      slot.innerHTML = '';
      const ex = examples[i];
      head.textContent = title;
      lab.textContent = (i + 1) + ' / ' + examples.length + ' · ' + ex.name;
      try { ex.render(slot); } catch (e) { console.error(e); slot.textContent = 'error: ' + e.message; }
      history.replaceState(null, '', '#' + (i + 1));
    }
    prev.onclick = () => { i = (i - 1 + examples.length) % examples.length; show(); };
    next.onclick = () => { i = (i + 1) % examples.length; show(); };
    document.addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === 'ArrowLeft') prev.onclick();
      if (e.key === 'ArrowRight') next.onclick();
    });
    EX.theme();
    EX.onTheme(show);
    show();
  };
})();
