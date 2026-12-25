/* My solids figure in the explainer theme. */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FONT = '"Plus Jakarta Sans", -apple-system, sans-serif';
const PAL = {};
function readPal() { for (const [k, v] of Object.entries({ ink: 'ink', red: 'hl', muted: 'sub', faint: 'line2', rule: 'line', panel: 'panel', film: 'c5', green: 'c2', violet: 'c1' })) PAL[k] = EX.css('--' + v); }
function rgba(hex, a) { const n = parseInt(hex.replace('#', ''), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function dot(ctx, x, y, r, fill, stroke, lw = 1.2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function skCircle(ctx, x, y, r, seed, fill, stroke, lw) { dot(ctx, x, y, r, fill, stroke, lw); }
function label(ctx, txt, x, y, col, size = 17, align = 'left', base = 'alphabetic') {
  ctx.font = `500 ${Math.round(size * .72)}px ${FONT}`; ctx.fillStyle = col || PAL.ink; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(txt, x, y);
}
function monoText(ctx, txt, x, y, col, size = 11, align = 'left', base = 'alphabetic') {
  ctx.font = `${size}px ${FONT}`; ctx.fillStyle = col || PAL.muted; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(txt, x, y);
}
function plotFrame(ctx, box, xr, yr, { xl, yl, xt = [], yt = [] } = {}) {
  const X = v => box.x + (v - xr[0]) / (xr[1] - xr[0]) * box.w, Y = v => box.y + box.h - (v - yr[0]) / (yr[1] - yr[0]) * box.h;
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
  xt.forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), box.y); ctx.lineTo(X(v), box.y + box.h); ctx.stroke(); monoText(ctx, String(v), X(v), box.y + box.h + 13, PAL.muted, 10, 'center'); });
  yt.forEach(v => { ctx.beginPath(); ctx.moveTo(box.x, Y(v)); ctx.lineTo(box.x + box.w, Y(v)); ctx.stroke(); monoText(ctx, String(v), box.x - 5, Y(v) + 3, PAL.muted, 10, 'right'); });
  ctx.strokeStyle = PAL.muted; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(box.x, box.y); ctx.lineTo(box.x, box.y + box.h); ctx.lineTo(box.x + box.w, box.y + box.h); ctx.stroke();
  if (xl) monoText(ctx, xl, box.x + box.w, box.y + box.h + 26, PAL.muted, 10, 'right');
  if (yl) { ctx.save(); ctx.translate(box.x - 34, box.y); ctx.rotate(-Math.PI / 2); monoText(ctx, yl, 0, 0, PAL.muted, 10, 'right'); ctx.restore(); }
  return { X, Y };
}
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeSolid(kind, W, H, a, rng = Math.random) {
  const pts = [];
  const tri = (ox, oy, th, keep) => {
    const c = Math.cos(th), s = Math.sin(th), R = Math.hypot(W, H);
    for (let j = -R / a; j < R / a; j++) for (let i = -R / a; i < R / a; i++) {
      const lx = (i + (j & 1) * .5) * a, ly = j * a * Math.sqrt(3) / 2;
      const x = ox + lx * c - ly * s, y = oy + lx * s + ly * c;
      if (x > -a * .3 && x < W + a * .3 && y > -a * .3 && y < H + a * .3 && keep(x, y)) pts.push({ x, y, g: keep.g || 0 });
    }
  };
  if (kind === 'single') tri(W / 2, H / 2, 0.0, () => true);
  else if (kind === 'poly') {
    const seeds = []; for (let k = 0; k < 6; k++) seeds.push({ x: rng() * W, y: rng() * H, th: rng() * Math.PI / 3 });
    const owner = (x, y) => { let b = 0, bd = 1e9; seeds.forEach((s, i) => { const d = (x - s.x) ** 2 + (y - s.y) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    seeds.forEach((s, k) => { const keep = (x, y) => owner(x, y) === k; keep.g = k; tri(s.x, s.y, s.th, keep); });
    for (let i = pts.length - 1; i >= 0; i--) for (let j = 0; j < i; j++) if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < a * .78) { pts.splice(i, 1); break; }
  } else {
    // amorphous: random sequential packing, then a few relaxation sweeps (a soft continuous-random-network stand-in)
    let tries = 0; while (tries++ < 9000) {
      const p = { x: rng() * W, y: rng() * H, g: 0 };
      if (pts.every(q => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > (a * .86) ** 2)) pts.push(p);
    }
    for (let it = 0; it < 6; it++) for (const p of pts) for (const q of pts) {
      if (p === q) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      if (d < a * .98 && d > 0) { const f = (a * .98 - d) * .25 / d; p.x -= dx * f; p.y -= dy * f; }
    }
  }
  return pts;
}
function gOfR(pts, W, H, a, rmax = 4.2, nb = 42) {
  const dr = rmax / nb, hist = new Array(nb).fill(0); let nc = 0;
  const rho = pts.length / (W * H);
  pts.forEach(p => {
    if (p.x < rmax * a || p.x > W - rmax * a || p.y < rmax * a || p.y > H - rmax * a) return; nc++;
    pts.forEach(q => { if (p === q) return; const r = Math.hypot(p.x - q.x, p.y - q.y) / a; if (r < rmax) hist[Math.floor(r / dr)]++; });
  });
  return hist.map((h, i) => { const r = (i + .5) * dr; return nc ? h / (nc * rho * TAU * r * dr * a * a) : 0; });
}
function solids(el) {
  const kinds = [['single', 'single crystal'], ['poly', 'polycrystalline'], ['amorph', 'amorphous']];
  let samples = {};
  const c = EX.el('canvas'), S = { ctx: c.getContext('2d'), w: 0, h: 0 }; c.style.cssText = 'display:block;width:100%'; el.append(c);
  function layout() {
    const narrow = S.w < 560, gap = 14;
    return kinds.map((k, i) => {
      if (narrow) { const h = S.h / 3; return { x: 0, y: i * h, w: S.w, h: h - gap, k: k[0], name: k[1] }; }
      const w = (S.w - 2 * gap) / 3; return { x: i * (w + gap), y: 0, w, h: S.h, k: k[0], name: k[1] };
    });
  }
  function regen(k) {
    const L = layout().find(l => l.k === k); const a = 14; const pw = L.w, ph = L.h * .66;
    const pts = makeSolid(k, pw, ph, a, seeded(3));
    samples[k] = { pts, g: gOfR(pts, pw, ph, a), pw, ph, a, w: L.w };
  }
  function draw() {
    const ctx = S.ctx; ctx.clearRect(0, 0, S.w, S.h);
    layout().forEach((L, i) => {
      if (!samples[L.k] || Math.abs(samples[L.k].w - L.w) > 40) regen(L.k);
      const s = samples[L.k];
      ctx.save(); ctx.translate(L.x, L.y);
      ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1; ctx.strokeRect(.5, .5, s.pw - 1, s.ph - 1);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, s.pw, s.ph); ctx.clip();
      const grainCols = [PAL.ink, PAL.red, PAL.film, PAL.muted, PAL.green, PAL.violet];
      s.pts.forEach((p, j) => {
        const col = L.k === 'poly' ? grainCols[p.g % 6] : PAL.ink;
        skCircle(ctx, p.x, p.y, s.a * .36, j * 3.1 + i, PAL.panel, col, 1.3);
      });
      ctx.restore();
      label(ctx, L.name, 6, s.ph + 22, PAL.ink, 19);
      // g(r)
      const box = { x: 30, y: s.ph + 30, w: L.w - 40, h: L.h - s.ph - 48 };
      const ymax = L.k === 'single' ? 8 : 4;
      const { X, Y } = plotFrame(ctx, box, [0, 4.2], [0, ymax], { xt: [1, 2, 3, 4], yt: [1] });
      ctx.strokeStyle = PAL.red; ctx.lineWidth = 1.8; ctx.beginPath();
      s.g.forEach((v, j) => { const x = X((j + .5) * 4.2 / s.g.length), y = Y(Math.min(ymax, v)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      monoText(ctx, 'g(r)', box.x + 4, box.y + 10, PAL.muted, 10);
      monoText(ctx, 'r / a', box.x + box.w, box.y + box.h - 4, PAL.muted, 10, 'right');
      ctx.restore();
    });
  }
  function fit() {
    const d = devicePixelRatio || 1; S.w = c.clientWidth; S.h = Math.round(S.w < 560 ? 3 * S.w * .62 : S.w * .48); if (!S.w) return;
    c.style.height = S.h + 'px'; c.width = S.w * d; c.height = S.h * d; S.ctx.setTransform(d, 0, 0, d, 0, 0); readPal(); draw();
  }
  EX.onTheme(() => { readPal(); draw(); }); new ResizeObserver(fit).observe(el);
}
