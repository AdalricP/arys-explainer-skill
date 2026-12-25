#!/usr/bin/env python3
"""Write assets/gallery.html: one card per blocks/<name>/ (live iframe of its example.html + its INDEX line).
Re-run after adding a block. No server needed. Usage: python3 scripts/build_gallery.py"""
import pathlib, html

SK = pathlib.Path(__file__).resolve().parent.parent / 'assets'
BLOCKS = SK / 'blocks'
idx = {}
if (BLOCKS / 'INDEX.md').exists():
    for line in (BLOCKS / 'INDEX.md').read_text().split('\n'):
        name = line.strip().lstrip('-* ').split('·')[0].strip().strip('`')
        if '·' in line and name: idx[name] = line.strip().lstrip('-* ')

cards = []
for d in sorted(p for p in BLOCKS.iterdir() if p.is_dir() and not p.name.startswith(('_', '.'))):
    js = d / 'block.js'
    if not js.exists() or not (d / 'example.html').exists(): continue
    first = js.read_text().split('\n')[0].lstrip('/ ').split(':', 1)[-1].strip()
    line = idx.get(d.name, d.name + ' · ' + first)
    src = 'blocks/%s/example.html' % d.name
    cards.append('<a class="card" href="%s"><div class="frame"><iframe src="%s" loading="lazy" tabindex="-1" title="%s"></iframe></div>'
                 '<b>%s</b><span>%s</span></a>' % (src, src, d.name, d.name, html.escape(line.split('·', 1)[-1].strip())))

page = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Explainer blocks</title>
<link rel="stylesheet" href="base/theme.css">
<script src="base/base.js"></script>
<style>
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--s4); }
  .card { display: grid; gap: var(--s1); text-decoration: none; color: var(--text); font: var(--t-s)/1.45 var(--ui); }
  .card b { color: var(--ink); font-weight: 600; }
  .card span { color: var(--sub); font-size: var(--t-xs); }
  .frame { aspect-ratio: 10 / 7; overflow: hidden; border: var(--hair); border-radius: var(--r); background: var(--bg); position: relative; }
  .frame iframe { width: 1000px; height: 700px; border: 0; transform: scale(var(--k, .3)); transform-origin: 0 0; pointer-events: none; position: absolute; left: 0; top: 0; }
  .card:hover .frame { border-color: var(--line2); }
</style>
</head>
<body>
<main class="ex-page ex-wide">
  <h1>Explainer blocks</h1>
  <p class="ex-meta">%d blocks · click one to open its viewer · rebuild: python3 scripts/build_gallery.py</p>
  <div class="grid">
%s
  </div>
</main>
<script>
EX.theme();
// scale each preview to its card's width
const fit = () => document.querySelectorAll('.frame').forEach(f => f.style.setProperty('--k', f.clientWidth / 1000));
addEventListener('resize', fit); fit();
// previews follow the gallery's day/night
EX.onTheme(() => document.querySelectorAll('iframe').forEach(i => { try { i.contentWindow.location.reload(); } catch (e) {} }));
</script>
</body>
</html>
''' % (len(cards), '\n'.join('    ' + c for c in cards))
(SK / 'gallery.html').write_text(page)
print('%s · %d blocks' % (SK / 'gallery.html', len(cards)))
