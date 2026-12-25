#!/usr/bin/env python3
"""Copy base/ + chosen blocks next to a page, so Claude uses blocks without reading their code.
Usage: python3 scripts/add_blocks.py <out_dir> <block> [<block>...]   → writes <out_dir>/ex/, prints the tags
       python3 scripts/add_blocks.py --list                           → prints assets/blocks/INDEX.md
Paths in the printed tags are relative to <out_dir> (put the page in <out_dir>)."""
import sys, shutil, pathlib

SK = pathlib.Path(__file__).resolve().parent.parent / 'assets'
BLOCKS = SK / 'blocks'

def available():
    return sorted(p.name for p in BLOCKS.iterdir() if p.is_dir() and not p.name.startswith(('_', '.')) and (p / 'block.js').exists())

args = sys.argv[1:]
if not args or args[0] in ('-h', '--help'):
    print(__doc__.strip()); sys.exit(0)
if args[0] == '--list':
    idx = BLOCKS / 'INDEX.md'
    if idx.exists(): print(idx.read_text().strip())
    else:
        for n in available(): print(n, '·', (BLOCKS / n / 'block.js').read_text().split('\n')[0].split(':', 1)[-1].strip())
    sys.exit(0)
if len(args) < 2: sys.exit('need <out_dir> and at least one block (see --list)')

import re
def needs(n):  # blocks named in the header as "Needs blocks/<x>" load first
    head = '\n'.join((BLOCKS / n / 'block.js').read_text().split('\n')[:12]) if (BLOCKS / n / 'block.js').exists() else ''
    return [d for d in re.findall(r'[Nn]eeds (?:blocks/)?([a-z0-9-]+)', head) if (BLOCKS / d / 'block.js').exists()]
out, names = pathlib.Path(args[0]), []
def add(n):
    for d in needs(n):
        if d not in names: add(d)
    if n not in names: names.append(n)
for n in dict.fromkeys(args[1:]): add(n)
bad = [n for n in names if n not in available()]
if bad: sys.exit('unknown block(s): %s\navailable: %s' % (', '.join(bad), ', '.join(available())))
ex = out / 'ex'; ex.mkdir(parents=True, exist_ok=True)
shutil.copy2(SK / 'base' / 'theme.css', ex / 'theme.css')
shutil.copy2(SK / 'base' / 'base.js', ex / 'base.js')
css, js = ['ex/theme.css'], ['ex/base.js']
for n in names:
    for kind, lst in (('css', css), ('js', js)):
        src = BLOCKS / n / ('block.' + kind)
        if src.exists(): shutil.copy2(src, ex / (n + '.' + kind)); lst.append('ex/%s.%s' % (n, kind))
print('\n'.join(['<link rel="stylesheet" href="%s">' % c for c in css] + ['<script src="%s"></script>' % j for j in js]))
