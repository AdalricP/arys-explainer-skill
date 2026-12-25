#!/usr/bin/env python3
"""Approx tokens (chars/4) Claude reads to build a page: SKILL.md + blocks/INDEX.md + each block.js header.
Usage: python3 scripts/cost.py <block> [<block>...]   → one line, for the page's <details class="ex-cost">."""
import sys, pathlib

SK = pathlib.Path(__file__).resolve().parent.parent
tok = lambda s: round(len(s) / 4)

def header(name):
    p = SK / 'assets' / 'blocks' / name / 'block.js'
    if not p.exists(): sys.exit('unknown block: ' + name)
    lines = []
    for line in p.read_text().split('\n')[:12]:
        if not line.startswith('//'): break
        lines.append(line)
    return '\n'.join(lines)

read = lambda p: p.read_text() if p.exists() else ''
parts = [('SKILL.md', tok(read(SK / 'SKILL.md'))), ('INDEX', tok(read(SK / 'assets' / 'blocks' / 'INDEX.md')))]
parts += [(n, tok(header(n))) for n in dict.fromkeys(sys.argv[1:])]
print('Claude read ~%d tokens: %s' % (sum(t for _, t in parts), ' · '.join('%s %d' % p for p in parts)))
