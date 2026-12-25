// chat-button: "Chat" button bottom-left; opens a chat panel to talk to Claude about the page and keep notes.
// USE: EX.chatButton(el?, data?) → {root, box, open(), close(), context(), pick(el), select(text), ask(q), clear(), tab(name)}
// data: {title?: string (default <h1>/document.title), placeholder?: string, skill?: path shown in the "start helper" line,
//        messages?: [{role:'user'|'claude', text}] seed instead of saved history (viewer demos)}
// opts: none. el = region whose text is sent, and whose selected text / clicked [data-ex-part] point at things (default body)
// Served by scripts/listen.py → real chat (claude -p), replies in markdown, notes to .explainer-notes.md.
// As a plain file → one line on how to start the helper; Send copies 'Chat · "<title>" (<file>)…Q: …' (old EX.send).
// WHEN: every explainer page (the template already has it). NOT: yes/no or option picks (use a decision block).
(function () {
  const EX = window.EX;
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NOTE = /^\s*(?:[-*]\s*)?\**NOTE\**\s*:/i;
  let current = null;

  // tiny markdown: paragraphs, - / 1. lists, ``` code ```, `code`, **bold**, *italic*
  function inline(s) {
    return s.split(/(`[^`]+`)/).map(p => /^`[^`]+`$/.test(p) ? '<code>' + esc(p.slice(1, -1)) + '</code>'
      : esc(p).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<i>$2</i>')).join('');
  }
  function md(src) {
    const out = [], lines = String(src || '').replace(/\r/g, '').split('\n');
    let para = [], list = null;
    const flush = () => {
      if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; }
      if (list) { out.push('<' + list.tag + '>' + list.items.map(i => '<li>' + inline(i) + '</li>').join('') + '</' + list.tag + '>'); list = null; }
    };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (/^\s*```/.test(l)) {
        flush(); const code = [];
        while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i]);
        out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); continue;
      }
      const m = l.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/);
      if (m) {
        const tag = m[1] ? 'ul' : 'ol';
        if (para.length || (list && list.tag !== tag)) flush();
        if (!list) list = { tag: tag, items: [] };
        list.items.push(m[3]); continue;
      }
      if (!l.trim()) { flush(); continue; }
      if (list && /^\s{2,}/.test(l)) { list.items[list.items.length - 1] += ' ' + l.trim(); continue; }
      if (list) flush();
      para.push(l.replace(/^#{1,6}\s+(.*)$/, '**$1**'));
    }
    flush();
    return out.join('');
  }

  EX.chatButton = function (el, d) {
    el = el || document.body; d = d || {};
    if (current) current.destroy();
    const ctx = { part: null, partEl: null, sel: '' };
    const B = (cls, text) => { const b = EX.el('button', cls, text); b.type = 'button'; return b; };
    const btn = B('ex-chat-button', 'Chat');
    btn.setAttribute('aria-expanded', 'false');
    const box = EX.el('aside', 'ex-chat-box');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Chat with Claude about this page');
    const head = EX.el('div', 'ex-chat-head');
    const tChat = B('ex-chat-tab', 'chat'), tNotes = B('ex-chat-tab', 'notes');
    const clearB = B('ex-chat-link', 'clear'), closeB = B('ex-chat-link ex-chat-close', '×');
    closeB.setAttribute('aria-label', 'close chat');
    head.append(tChat, tNotes, EX.el('span', 'ex-chat-gap'), clearB, closeB);
    const warn = EX.el('div', 'ex-chat-warn'); warn.hidden = true;
    const list = EX.el('div', 'ex-chat-list'), notesEl = EX.el('div', 'ex-chat-list ex-chat-notes');
    list.setAttribute('aria-live', 'polite');
    const about = EX.el('div', 'ex-chat-about');
    const row = EX.el('div', 'ex-chat-row');
    const ta = EX.el('textarea', 'ex-chat-input');
    ta.rows = 2; ta.placeholder = d.placeholder || 'Ask Claude about this page…';
    const send = B('ex-chat-send', 'Send');
    row.append(ta, send);
    const hint = EX.el('div', 'ex-chat-hint', 'Enter sends · Shift+Enter new line · select text or click a part to point at it');
    box.append(head, warn, list, notesEl, about, row, hint);
    document.body.append(box, btn);

    const title = () => clean(d.title || (document.querySelector('h1') || {}).textContent || document.title || 'page');
    const file = () => { try { return decodeURIComponent(location.pathname.split('/').pop()) || 'index.html'; } catch (e) { return 'page'; } };
    const folder = () => { try { return decodeURIComponent(location.pathname.replace(/\/[^/]*$/, '')) || '.'; } catch (e) { return '.'; } };
    const KEY = 'ex-chat:' + location.pathname;
    let msgs = [], helper = null, busy = false, tab = 'chat', noteCount = 0;
    if (d.messages) msgs = d.messages.slice();
    else { try { msgs = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { msgs = []; } }
    const save = () => { if (d.messages) return; try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-60))); } catch (e) {} };

    // ---- context: what the page shows + what the user points at ----
    function pageText() {
      const hide = [box, btn], old = hide.map(x => x.style.display);
      hide.forEach(x => { x.style.display = 'none'; });
      let t = '';
      try { t = el.innerText || el.textContent || ''; } finally { hide.forEach((x, i) => { x.style.display = old[i]; }); }
      return cut(t.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim(), 6000);
    }
    const context = () => ({ title: title(), file: file(), text: pageText(), part: ctx.part || '', selected: ctx.sel ? cut(ctx.sel, 800) : '' });
    function message(q) {   // the old one-shot text, used when there is no helper
      const lines = ['Chat · "' + title() + '" (' + file() + ')'];
      if (ctx.part) lines.push('Part: ' + ctx.part);
      if (ctx.sel) lines.push('Selected: "' + cut(ctx.sel, 400) + '"');
      lines.push('Q: ' + q);
      return lines.join('\n');
    }

    // ---- painting ----
    function chip(k, v, clear) {
      const c = EX.el('span', 'ex-chat-chip'), x = B('ex-chat-x', '×');
      x.setAttribute('aria-label', 'remove ' + k); x.onclick = clear;
      c.append(EX.el('b', null, k), ' ', EX.el('span', null, v), x);
      return c;
    }
    function paintAbout() {
      about.innerHTML = '';
      if (ctx.part) about.append(chip('part', ctx.part, () => { setPart(null); paintAbout(); }));
      if (ctx.sel) about.append(chip('selected', '“' + cut(ctx.sel, 90) + '”', () => { ctx.sel = ''; paintAbout(); }));
      about.hidden = !ctx.part && !ctx.sel;
    }
    const shown = t => t.split('\n').filter(l => !NOTE.test(l) && !/^\s*\**N(O(T(E)?)?)?\**\s*$/i.test(l)).join('\n');
    function bubble(m, i) {
      const w = EX.el('div', 'ex-chat-msg ex-chat-' + m.role);
      const body = EX.el('div', 'ex-chat-body');
      if (m.role === 'claude') body.innerHTML = md(m.text); else body.textContent = m.text;
      w.append(body);
      (m.notes || []).forEach(n => w.append(EX.el('div', 'ex-chat-noted', 'noted: ' + n)));
      if (m.role !== 'sys') {
        const nb = B('ex-chat-link ex-chat-note', m.noted ? 'noted' : 'note this');
        nb.disabled = !!m.noted;
        nb.onclick = () => noteThis(i);
        w.append(nb);
      }
      return w;
    }
    function paint() {
      list.innerHTML = '';
      if (!msgs.length) list.append(EX.el('div', 'ex-chat-empty', 'Ask anything about this page. Claude answers short, and saves notes on what to change in the explanation.'));
      msgs.forEach((m, i) => list.append(bubble(m, i)));
      if (busy) list.append(busy.el);
      list.scrollTop = list.scrollHeight;
      tNotes.textContent = 'notes (' + noteCount + ')';
      tChat.classList.toggle('on', tab === 'chat'); tNotes.classList.toggle('on', tab === 'notes');
      list.hidden = tab !== 'chat'; notesEl.hidden = tab !== 'notes';
      clearB.hidden = tab !== 'chat' || !msgs.length;
    }
    async function loadNotes() {
      if (!helper) { noteCount = 0; notesEl.innerHTML = ''; notesEl.append(EX.el('div', 'ex-chat-empty', 'Notes need the local helper (see above).')); paint(); return; }
      let ns = [];
      try { ns = await EX.notes.list(file()); } catch (e) { ns = []; }
      noteCount = ns.length; notesEl.innerHTML = '';
      if (!ns.length) notesEl.append(EX.el('div', 'ex-chat-empty', 'No notes yet. Claude adds them when the page should change, or click "note this" under a message. Claude Code reads them from .explainer-notes.md.'));
      ns.forEach(n => {
        const r = EX.el('div', 'ex-chat-nrow'), t = EX.el('div', 'ex-chat-ntext');
        t.append(EX.el('div', null, n.note));
        if (n.asked) t.append(EX.el('div', 'ex-chat-nmeta', 'asked: ' + n.asked));
        t.append(EX.el('div', 'ex-chat-nmeta', n.time));
        const x = B('ex-chat-x', '×'); x.setAttribute('aria-label', 'delete note');
        x.onclick = () => EX.notes.del(n.id).then(loadNotes, () => EX.toast('Could not delete'));
        r.append(t, x); notesEl.append(r);
      });
      paint();
    }

    // ---- actions ----
    function noteThis(i) {
      const m = msgs[i]; if (!m || m.noted) return;
      const prevQ = (msgs.slice(0, i).reverse().find(x => x.role === 'user') || {}).text || '';
      const note = m.role === 'user' ? 'the user asked: ' + m.text : m.text;
      if (!helper) { EX.send('Note for the explainer (' + file() + '): ' + cut(clean(note), 400)); return; }
      EX.notes.add(note, file(), m.role === 'user' ? '' : prevQ)
        .then(() => { m.noted = true; save(); EX.toast('Noted'); loadNotes(); }, () => EX.toast('Could not save the note'));
    }
    async function submit(qIn) {
      const q = String(qIn != null ? qIn : ta.value).trim();
      if (!q || busy) { ta.focus(); return; }
      ta.value = ''; tab = 'chat';
      if (!helper) {
        EX.send(message(clean(q)));
        msgs.push({ role: 'user', text: q }, { role: 'sys', text: /^https?:$/.test(location.protocol) ? 'Sent to the Claude Code session (no chat helper).' : 'Copied. Paste it to Claude Code.' });
        ctx.sel = ''; setPart(null); paintAbout(); save(); paint(); return;
      }
      const c = context();
      msgs.push({ role: 'user', text: q }); save();
      const conv = msgs.filter(m => m.role !== 'sys').map(m => ({ role: m.role, text: m.text }));
      const live = EX.el('div', 'ex-chat-msg ex-chat-claude'), lb = EX.el('div', 'ex-chat-body');
      const dots = EX.el('div', 'ex-chat-typing'); dots.append(EX.el('span', null, 'Claude is thinking'), EX.el('i'), EX.el('i'), EX.el('i'));
      live.append(dots, lb);
      busy = { el: live }; send.disabled = true;
      ctx.sel = ''; setPart(null); paintAbout(); paint();
      try {
        const r = await EX.ask(conv, c, so => { dots.remove(); lb.innerHTML = md(shown(so)); list.scrollTop = list.scrollHeight; });
        msgs.push({ role: 'claude', text: r.reply || '(empty reply)', notes: r.notes.map(n => n.note) });
        if (r.notes.length) loadNotes();
      } catch (e) {
        msgs.push({ role: 'sys', text: 'Chat failed: ' + e.message });
      }
      busy = false; send.disabled = false; save(); paint(); ta.focus({ preventScroll: true });
    }
    function setPart(p) {
      if (ctx.partEl) ctx.partEl.classList.remove('ex-chat-on');
      ctx.partEl = p; ctx.part = p ? clean(p.dataset.exPart || p.textContent).slice(0, 80) : null;
      if (p) p.classList.add('ex-chat-on');
    }
    const isOpen = () => document.body.classList.contains('ex-chat-open');
    function open() {
      document.body.classList.add('ex-chat-open'); btn.setAttribute('aria-expanded', 'true');
      paintAbout(); paint(); ta.focus({ preventScroll: true });
    }
    function close() { document.body.classList.remove('ex-chat-open'); btn.setAttribute('aria-expanded', 'false'); }

    EX.helper.then(h => {
      helper = h;
      if (!h) {
        warn.hidden = false; warn.innerHTML = '';
        warn.append('Chat needs the local helper: ', EX.el('code', null, 'python3 ' + (d.skill || '<skill>') + '/scripts/listen.py "' + folder() + '"'), ' (Send copies for now)');
      }
      loadNotes();
    });

    btn.addEventListener('mousedown', e => e.preventDefault());   // keep the reader's selection
    btn.onclick = () => (isOpen() ? close() : open());
    closeB.onclick = close;
    send.onclick = () => submit();
    tChat.onclick = () => { tab = 'chat'; paint(); };
    tNotes.onclick = () => { tab = 'notes'; loadNotes(); };
    clearB.onclick = () => { msgs = []; save(); paint(); };
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
      if (e.key === 'Escape') close();
    });
    const onSel = () => {
      const s = getSelection();
      if (!s || !s.anchorNode || box.contains(s.anchorNode) || !el.contains(s.anchorNode)) return;
      const t = clean(s.toString());
      if (t.length > 1) ctx.sel = t; else if (!isOpen()) ctx.sel = '';
      if (isOpen()) paintAbout();
    };
    const onClick = e => {
      if (box.contains(e.target) || btn.contains(e.target)) return;
      const p = e.target.closest && e.target.closest('[data-ex-part]');
      if (p && el.contains(p)) { setPart(p === ctx.partEl ? null : p); if (isOpen()) paintAbout(); }
    };
    const onKey = e => { if (e.key === 'Escape' && isOpen()) close(); };
    document.addEventListener('selectionchange', onSel);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    paintAbout(); paint();

    current = {
      root: btn, box: box, open: open, close: close,
      context: () => Object.assign(context(), { selected: ctx.sel, message: message('…') }),
      pick: p => { setPart(p); paintAbout(); }, select: t => { ctx.sel = clean(t); paintAbout(); },
      ask: q => submit(q), clear: () => clearB.onclick(), tab: t => { tab = t; t === 'notes' ? loadNotes() : paint(); },
      destroy: () => {
        document.removeEventListener('selectionchange', onSel);
        document.removeEventListener('click', onClick);
        document.removeEventListener('keydown', onKey);
        setPart(null); close(); btn.remove(); box.remove(); current = null;
      }
    };
    return current;
  };
})();
