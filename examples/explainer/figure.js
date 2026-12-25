// Question -> the blocks it uses + the theme -> the finished page.
function explainer(el) {
  const BLOCKS = [
    ['big line', '<path d="M6 12h48M6 21h34M6 30h20"/>'],
    ['flowchart', '<rect x="20" y="3" width="20" height="9" rx="4"/><path d="M30 12v5M30 17l10 7-10 7-10-7zM40 24h12M30 31v6"/>'],
    ['sim', '<path d="M4 26c8-22 17-22 26-6s18 16 26-6"/><circle cx="30" cy="20" r="4" fill="currentColor"/>'],
    ['graph', '<path d="M8 4v31h46M12 29l10-12 9 7 19-17"/>'],
    ['node map', '<path d="M17 12l24-2M15 15l12 14M43 13L33 29"/><circle cx="13" cy="12" r="4"/><circle cx="45" cy="10" r="4"/><circle cx="30" cy="32" r="4"/>'],
    ['file map', '<path d="M12 5v29M12 13h10M12 24h10M12 34h10M27 13h22M27 24h16M27 34h20"/>'],
    ['math', '<path d="M12 21l4-2 6 14 8-27h20M36 16l12 14M48 16L36 30"/>'],
    ['chat', '<path d="M10 6h40v23H27l-8 7v-7h-9z"/>'],
    ['new block', '<path d="M30 9v22M19 20h22"/>'],
  ];
  const ASKS = [
    ['How does binary search work?', ['big line', 'flowchart', 'chat'], 'binary-search.png'],
    ['Why does a drone wiggle?', ['sim', 'chat'], 'drone-wiggle.gif'],
    ['What kinds of solids are there?', ['new block', 'chat'], 'solids.png'],
  ];
  el.innerHTML = `<div class="xp-ask"></div><div class="xp-row"><div><h3>ready made blocks</h3><div class="xp-grid">${
    BLOCKS.map(([n, d]) => `<div class="xp-b${n === 'new block' ? ' new' : ''}" data-n="${n}"><svg viewBox="0 0 60 40">${d}</svg>${n}</div>`).join('')
  }</div><div class="xp-plus">+</div><h3>one theme</h3><div class="xp-theme"><b>Heading</b><i>Text</i><code>code</code><span>${
    ['ink', 'hl', 'c1', 'c2', 'c3'].map(c => `<s style="background:var(--${c})"></s>`).join('')
  }</span></div></div><div class="xp-arrow">→</div><div><h3>your page</h3><div class="xp-page"><img alt=""></div></div></div>`;
  const ask = el.querySelector('.xp-ask'), page = el.querySelector('.xp-page'), img = page.firstChild;
  const btns = ASKS.map(([q], i) => { const b = document.createElement('button'); b.textContent = q; b.onclick = () => play(i); ask.append(b); return b; });
  // stage 0 asked, 1 blocks picked, 2 page done
  function show(i, stage) {
    btns.forEach((b, k) => b.classList.toggle('on', k === i));
    el.querySelectorAll('.xp-b').forEach(b => b.classList.toggle('on', stage > 0 && ASKS[i][1].includes(b.dataset.n)));
    page.classList.toggle('off', stage < 2);
    const src = '../../images/' + ASKS[i][2];
    if (img.getAttribute('src') !== src) { img.src = src; img.alt = 'The finished page for ' + ASKS[i][0]; }
  }
  let timers = [];
  function play(i) { timers.forEach(clearTimeout); show(i, 0); timers = [setTimeout(show, 350, i, 1), setTimeout(show, 1100, i, 2)]; }
  show(0, 2);
  return { show };
}
