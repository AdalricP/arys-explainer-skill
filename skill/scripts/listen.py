#!/usr/bin/env python3
"""Local helper for explainer pages. Stdlib only. Serves <dir> on http://127.0.0.1:<port>/ and gives the page:
  POST /ex-send   a message for Claude's session (EX.send). Printed to stdout, so Claude runs this under
                  Monitor (one event per message) or with Bash run_in_background + --once.
  POST /ex-chat   the Chat panel: {messages, context} -> runs `claude -p` (no tools, cwd = <dir>) and streams
                  the reply back as NDJSON. Lines the model starts with "NOTE:" are cut from the reply and
                  appended to <dir>/.explainer-notes.md (for Claude Code to apply later).
  GET/POST /ex-notes   list / add / delete those notes.
Usage: python3 scripts/listen.py <dir> [--port 8765] [--once] [--model sonnet] [--claude claude]
Without it the page still works: Chat shows how to start this, EX.send falls back to clipboard."""
import sys, os, re, json, time, secrets, argparse, functools, threading, subprocess, http.server
from urllib.parse import parse_qs

ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--port', type=int, default=8765)
ap.add_argument('--once', action='store_true', help='exit after the first /ex-send message')
ap.add_argument('--model', default='sonnet', help='model for the Chat panel (sonnet, haiku, opus, or a full id)')
ap.add_argument('--claude', default='claude', help='path to the Claude Code CLI')
a = ap.parse_args()
DIR = os.path.abspath(a.dir)
NOTES = os.path.join(DIR, '.explainer-notes.md')
LOCK = threading.Lock()

SYSTEM = """You are explaining an explainer page to the user, who is looking at it in their browser right now.
They hate reading. Answer short and plain: a few lines, simple words, their own words for things, an example over a definition.
Use a short list only when it really helps. Markdown allowed: **bold**, lists, `code`. No headings, no emoji.
Only use what the page and the chat give you; if you are guessing, say so.
Notes: when something should change in the explanation (a part the user didn't get, a missing example, a wrong or confusing bit),
or the user asks you to remember/note/todo something, end your reply with one line per note:
NOTE: <what to change or do, concrete, one line>
Notes go to Claude Code, which edits the page later. Don't mention this mechanism unless asked. Most replies need no note."""

def now(): return time.strftime('%Y-%m-%d %H:%M')
def one_line(s, n=400):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s[:n - 1] + '…' if len(s) > n else s

# ---- notes file: "## <id> · <time> · <page>" then "note: …" and "asked: …" ----
HEAD = '# Explainer notes\nTransient. Claude Code: apply these to the page, then delete them.\n'
def read_notes():
    try: txt = open(NOTES, encoding='utf-8').read()
    except FileNotFoundError: return []
    out = []
    for blk in re.split(r'^## ', txt, flags=re.M)[1:]:
        lines = blk.strip().split('\n'); h = [x.strip() for x in lines[0].split(' · ')]
        f = {k: v.strip() for k, _, v in (l.partition(':') for l in lines[1:]) if k in ('note', 'asked')}
        out.append({'id': h[0], 'time': h[1] if len(h) > 1 else '', 'page': h[2] if len(h) > 2 else '',
                    'note': f.get('note', ''), 'asked': f.get('asked', '')})
    return out
def write_notes(ns):
    if not ns:
        try: os.remove(NOTES)
        except FileNotFoundError: pass
        return
    body = ''.join('\n## %s · %s · %s\nnote: %s\n' % (n['id'], n['time'], n['page'], n['note']) +
                   ('asked: %s\n' % n['asked'] if n['asked'] else '') for n in ns)
    with open(NOTES, 'w', encoding='utf-8') as f: f.write(HEAD + body)
def add_note(note, page, asked):
    n = {'id': secrets.token_hex(3), 'time': now(), 'page': one_line(page, 120).replace(' · ', ' - ') or 'page',
         'note': one_line(note), 'asked': one_line(asked, 200)}
    if not n['note']: return None
    with LOCK: ns = read_notes(); ns.append(n); write_notes(ns)
    return n

# ---- chat: one `claude -p` per question, history resent in the prompt (no session files, no tools) ----
def build_prompt(msgs, ctx):
    p = ['Page: "%s" (%s)' % (one_line(ctx.get('title'), 200), one_line(ctx.get('file'), 200))]
    if ctx.get('part'): p.append('The user is pointing at the part: ' + one_line(ctx['part'], 200))
    if ctx.get('selected'): p.append('The user selected this text: "%s"' % one_line(ctx['selected'], 800))
    p.append('Visible text of the page:\n<<<\n%s\n>>>' % str(ctx.get('text') or '')[:8000])
    hist = [m for m in msgs[:-1] if m.get('text')][-12:]
    if hist:
        p.append('Chat so far:\n' + '\n\n'.join(('User: ' if m.get('role') == 'user' else 'You: ') + str(m['text'])[:2000] for m in hist))
    p.append('The user now asks: ' + str(msgs[-1].get('text', ''))[:4000])
    return '\n\n'.join(p)

NOTE_RE = re.compile(r'^\s*(?:[-*]\s*)?\**NOTE\**\s*:\**\s*(.+)$', re.I)
def split_notes(text):
    keep, notes = [], []
    for l in text.split('\n'):
        m = NOTE_RE.match(l)
        if m: notes.append(m.group(1).strip())
        else: keep.append(l)
    return '\n'.join(keep).strip(), notes

def run_claude(prompt, emit):
    cmd = [a.claude, '-p', '--model', a.model, '--tools', '', '--strict-mcp-config', '--setting-sources', '',
           '--disable-slash-commands', '--no-session-persistence', '--system-prompt', SYSTEM,
           '--output-format', 'stream-json', '--include-partial-messages', '--verbose']
    pr = subprocess.Popen(cmd, cwd=DIR, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    timer = threading.Timer(240, pr.kill); timer.start()
    try:
        pr.stdin.write(prompt); pr.stdin.close()
        text, final, err = '', None, None
        for line in pr.stdout:
            try: ev = json.loads(line)
            except ValueError: continue
            if ev.get('type') == 'stream_event':
                d = ev.get('event', {}).get('delta', {})
                if d.get('type') == 'text_delta': text += d.get('text', ''); emit({'t': 'delta', 'text': d['text']})
            elif ev.get('type') == 'result':
                if ev.get('is_error'): err = ev.get('result') or 'claude returned an error'
                else: final = ev.get('result')
        pr.wait()
        if err or (final is None and not text):
            raise RuntimeError(err or one_line(pr.stderr.read(), 300) or 'claude exited with %s' % pr.returncode)
        return final if final is not None else text
    finally: timer.cancel()

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass                      # keep stdout for /ex-send messages only
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def reply(self, code, obj, ctype='application/json'):
        b = (json.dumps(obj) if ctype == 'application/json' else obj).encode()
        self.send_response(code); self.send_header('Content-Type', ctype); self.send_header('Content-Length', str(len(b)))
        self.end_headers(); self.wfile.write(b)
    def foreign(self):                                       # only the served page may post (no other sites)
        o = self.headers.get('Origin')
        return o is not None and o not in ('http://127.0.0.1:%d' % a.port, 'http://localhost:%d' % a.port)
    def body(self, limit=200000):
        n = min(int(self.headers.get('Content-Length') or 0), limit)
        return self.rfile.read(n).decode('utf-8', 'replace')
    def do_GET(self):
        path, _, q = self.path.partition('?')
        if path == '/ex-send': return self.reply(200, 'ok', 'text/plain')   # page checks the line is open
        if path == '/ex-chat': return self.reply(200, {'ok': True, 'model': a.model})
        if path == '/ex-notes':
            page = (parse_qs(q).get('page') or [''])[0]
            return self.reply(200, [n for n in read_notes() if not page or n['page'] == page])
        super().do_GET()
    def do_POST(self):
        path = self.path.split('?')[0]
        if self.foreign(): return self.send_error(403)
        if path == '/ex-send':
            text = self.body(20000).strip()
            self.reply(200, 'sent', 'text/plain')
            if text:
                print('From the page: ' + text, flush=True)
                if a.once: self.server.done = True
            return
        if path == '/ex-notes':
            try: d = json.loads(self.body() or '{}')
            except ValueError: return self.send_error(400)
            if d.get('delete'):
                with LOCK: write_notes([n for n in read_notes() if n['id'] != d['delete']])
                return self.reply(200, {'ok': True})
            n = add_note(d.get('note'), d.get('page'), d.get('asked'))
            return self.reply(200 if n else 400, n or {'error': 'empty note'})
        if path == '/ex-chat': return self.chat()
        self.send_error(404)
    def chat(self):
        try:
            d = json.loads(self.body() or '{}'); msgs = d['messages']; ctx = d.get('context') or {}
            assert msgs and msgs[-1].get('text')
        except Exception: return self.send_error(400)
        self.send_response(200); self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Connection', 'close'); self.end_headers()
        def emit(o):
            try: self.wfile.write((json.dumps(o) + '\n').encode()); self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError): pass
        try:
            reply, notes = split_notes(run_claude(build_prompt(msgs, ctx), emit))
            saved = [n for n in (add_note(x, ctx.get('file'), msgs[-1]['text']) for x in notes) if n]
            if saved: print('(chat saved %d note(s) to %s)' % (len(saved), NOTES), file=sys.stderr, flush=True)
            emit({'t': 'done', 'reply': reply, 'notes': saved})
        except Exception as e:
            emit({'t': 'error', 'error': one_line(str(e), 300)})
        self.close_connection = True

class S(http.server.ThreadingHTTPServer):
    allow_reuse_address = True; daemon_threads = True; done = False

with S(('127.0.0.1', a.port), functools.partial(H, directory=DIR)) as srv:
    print('open http://127.0.0.1:%d/   (chat model: %s)' % (a.port, a.model), file=sys.stderr, flush=True)
    while not srv.done: srv.handle_request()
