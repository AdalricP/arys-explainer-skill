#!/usr/bin/env python3
"""Screenshot a block viewer (or any page) in day and night, desktop + phone, and print console errors.
Usage: python3 scripts/shot.py assets/blocks/<name>/example.html [--n 3] [--out /tmp/dir]
Writes <out>/<name>-<example#>-<day|night>-<desk|phone>.png and prints their paths. Exit 1 if console errors."""
import sys, pathlib, argparse
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('page'); ap.add_argument('--n', type=int, default=0, help='examples to shoot (0 = all)')
ap.add_argument('--out', default=None); ap.add_argument('--phone', action='store_true', help='also shoot 390px wide')
a = ap.parse_args()
page_path = pathlib.Path(a.page).resolve()
name = page_path.parent.name if page_path.name == 'example.html' else page_path.stem
out = pathlib.Path(a.out or (pathlib.Path(__file__).resolve().parent.parent / '.shots')); out.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    sizes = [('desk', 1280, 860)] + ([('phone', 390, 844)] if a.phone else [])
    for label, w, h in sizes:
        for theme in ('light', 'dark'):
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.add_init_script("try{localStorage.setItem('ex-theme','%s')}catch(e){}" % theme)
            pg.goto(page_path.as_uri()); pg.wait_for_timeout(700)
            total = pg.evaluate("(document.querySelector('.ex-stage-bar span')||{}).textContent||''")
            try: n = int(total.split('/')[1].split('·')[0])
            except Exception: n = 1
            if a.n: n = min(n, a.n)
            for i in range(1, n + 1):
                if i > 1:
                    pg.goto(page_path.as_uri() + '#%d' % i); pg.reload(); pg.wait_for_timeout(600)
                f = out / ('%s-%d-%s-%s.png' % (name, i, 'day' if theme == 'light' else 'night', label))
                pg.screenshot(path=str(f), full_page=True); print(f)
            pg.close()
    b.close()
errs = sorted(set(errors))
for e in errs: print('CONSOLE ERROR:', e)
sys.exit(1 if errs else 0)
