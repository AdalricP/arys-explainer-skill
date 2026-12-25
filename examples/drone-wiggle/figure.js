/* My drone wiggle figure, running inside the sim-canvas block. */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FONT = '"Plus Jakarta Sans", -apple-system, sans-serif';
const PAL = {};
function readPal() { for (const [k, v] of Object.entries({ ink: 'ink', red: 'hl', muted: 'sub', faint: 'line2', rule: 'line', panel: 'panel', film: 'c5', green: 'c2', violet: 'c1' })) PAL[k] = EX.css('--' + v); }
function rgba(hex, a) { const n = parseInt(hex.replace('#', ''), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function dot(ctx, x, y, r, fill, stroke, lw = 1.2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function arrow(ctx, x1, y1, x2, y2, col, lw = 1.8, head = 7) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return;
  head = Math.min(head, L * .6);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - .45), y2 - head * Math.sin(a - .45));
  ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(a + .45), y2 - head * Math.sin(a + .45)); ctx.stroke();
}
function monoText(ctx, txt, x, y, col, size = 11, align = 'left', base = 'alphabetic') {
  ctx.font = `${size}px ${FONT}`; ctx.fillStyle = col || PAL.muted; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(txt, x, y);
}

function wiggle(el) {
  const G = 9.81, AL = 37 * Math.PI / 180, CAP = 84 * Math.PI / 180;
  const S = {}; let P = { A: 20, w: 0.3, v: 10, Z: 60 };
  let geo = null, s = 0, key = "";                                    // s: animated drone position across the view (m)

  const off = document.createElement('canvas');           // strip drawn solid here, then laid on at low alpha

  // path at forward distance x (m): point, unit normal (pointing +y), signed lean
  function at(x) {
    const k = P.w / P.v, sn = Math.sin(k * x), d = P.A * k * Math.cos(k * x), m = Math.hypot(1, d);
    return { x, y: P.A * sn, tx: 1 / m, ty: d / m, nx: -d / m, ny: 1 / m, th: Math.atan(P.A * P.w * P.w * sn / G) };
  }
  const tanC = a => Math.tan(clamp(a, -CAP, CAP));
  // ground patch seen by a camera Z above (cx,cy), axis tipped by th toward unit direction (nx,ny)
  function oval(cx, cy, Z, th, nx, ny, n = 72) {
    const ax = [Math.sin(th) * nx, Math.sin(th) * ny, -Math.cos(th)];
    const u1 = [Math.cos(th) * nx, Math.cos(th) * ny, Math.sin(th)], u2 = [-ny, nx, 0], out = [];
    for (let k = 0; k < n; k++) {
      const p = TAU * k / n, d = [0, 1, 2].map(i => ax[i] * Math.cos(AL) + Math.sin(AL) * (Math.cos(p) * u1[i] + Math.sin(p) * u2[i]));
      const t = Z / Math.max(-d[2], Math.cos(CAP)); out.push([cx + t * d[0], cy + t * d[1]]);
    }
    return out;
  }
  const ovalAt = x => { const q = at(x), sg = q.th >= 0 ? 1 : -1; return oval(q.x, q.y, P.Z, Math.abs(q.th), sg * q.nx, sg * q.ny); };

  function make() {
    // uniform scale so the widest part of the strip fits the height; show at least 2.25 wavelengths
    const lam = TAU * P.v / P.w, thm = Math.atan(P.A * P.w * P.w / G), ymax = P.A + P.Z * tanC(AL + thm);
    const pad = 12, sc = Math.min((S.h - 2 * pad - 18) / (2 * ymax), S.w / (2.25 * lam)), span = S.w / sc, xc = lam / 2;
    const X = x => S.w / 2 + (x - xc) * sc, Y = y => (S.h - 18) / 2 + pad / 2 - y * sc;
    const x0 = xc - span / 2 - ymax, len = span + 2 * ymax, n = Math.min(3000, Math.ceil(len * sc / 1.5)), Q = [];
    for (let i = 0; i <= n; i++) {
      const q = at(x0 + len * i / n); q.ro = P.Z * tanC(AL + q.th); q.ri = P.Z * tanC(AL - q.th); Q.push(q);
    }
    // strip = union of the quads between neighbouring normal segments [-r_in, +r_out] (signed: outward = +n at top peaks)
    off.width = S.c.width; off.height = S.c.height; const o = off.getContext('2d'), dpr = S.c.width / S.w;
    o.setTransform(dpr, 0, 0, dpr, 0, 0); o.fillStyle = o.strokeStyle = PAL.red || '#8a0303'; o.lineWidth = .8;
    const ends = q => [[q.x + q.nx * q.ro, q.y + q.ny * q.ro], [q.x - q.nx * q.ri, q.y - q.ny * q.ri]];
    for (let i = 0; i < n; i++) {
      const [a1, b1] = ends(Q[i]), [a2, b2] = ends(Q[i + 1]);
      o.beginPath(); o.moveTo(X(a1[0]), Y(a1[1])); o.lineTo(X(a2[0]), Y(a2[1])); o.lineTo(X(b2[0]), Y(b2[1])); o.lineTo(X(b1[0]), Y(b1[1])); o.closePath(); o.fill(); o.stroke();
    }
    // ground the sweep passes over twice: count normal lines through each grid point that land within the segment
    const gs = 3, runs = [], step = len / n, reach = ymax * 1.2;
    for (let py = 0; py < S.h - 18; py += gs) {
      const gy = ((S.h - 18) / 2 + pad / 2 - py - gs / 2) / sc;
      if (Math.abs(gy) > ymax) continue;
      let run = -1;
      for (let px = 0; px <= S.w; px += gs) {
        const gx = (px + gs / 2 - S.w / 2) / sc + xc;
        const i0 = Math.max(0, Math.floor((gx - reach - x0) / step)), i1 = Math.min(n, Math.ceil((gx + reach - x0) / step));
        let c = 0, prev = null;
        for (let i = i0; i <= i1; i++) {
          const q = Q[i], dx = gx - q.x, dy = gy - q.y, f = dx * q.tx + dy * q.ty;
          if (prev !== null && (f > 0) !== (prev > 0)) { const u = dx * q.nx + dy * q.ny; if (u <= q.ro && u >= -q.ri) c++; }
          prev = f;
        }
        if (c > 1 && run < 0) run = px;
        if (c <= 1 && run >= 0) { runs.push([run, py, px - run]); run = -1; }
      }
      if (run >= 0) runs.push([run, py, S.w - run]);
    }
    const ovals = [1, 2, 3].map(j => ovalAt(j * lam / 4));  // a peak, a crossing, a trough
    return { lam, span, xv: xc - span / 2, path: Q.map(q => [q.x, q.y]), ovals, runs, sc, X, Y, gs };
  }
  const poly = (ctx, g, pts, close) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(g.X(p[0]), g.Y(p[1])) : ctx.moveTo(g.X(p[0]), g.Y(p[1]))); if (close) ctx.closePath(); };

  function draw(ctx, w, h) {
    if (!w) return;
    if (!geo) { geo = make(); }
    const g = geo, red = PAL.red || '#8a0303', grey = PAL.faint || '#c4cbd3', muted = PAL.muted || '#69727b';
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .13; ctx.drawImage(off, 0, 0); ctx.restore();   // strip, red at 13%
    ctx.fillStyle = rgba(red, .45); g.runs.forEach(r => ctx.fillRect(r[0], r[1], r[2], g.gs + .6));
    ctx.setLineDash([3, 3]); ctx.lineWidth = .9; ctx.strokeStyle = red;
    g.ovals.slice(0, 1).forEach(o => { ctx.globalAlpha = .5; poly(ctx, g, o, true); ctx.stroke(); ctx.globalAlpha = 1; }); ctx.setLineDash([]);
    ctx.strokeStyle = grey; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);       // middle of the wave
    ctx.beginPath(); ctx.moveTo(0, g.Y(0)); ctx.lineTo(w, g.Y(0)); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = grey; ctx.lineWidth = 2; poly(ctx, g, g.path); ctx.stroke();
    const tag = (t, x, y, col, al) => {                        // small label on a faint paper patch so lines don't cross it
      ctx.font = `11px ${FONT}`; const tw = ctx.measureText(t).width, x0 = al === 'center' ? x - tw / 2 : al === 'right' ? x - tw : x;
      ctx.fillStyle = rgba(PAL.panel || '#ffffff', .8); ctx.fillRect(x0 - 2, y - 10, tw + 4, 13); monoText(ctx, t, x, y, col, 11, al);
    };
    const ink = PAL.ink || '#30353a', tick = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    ctx.strokeStyle = ink; ctx.lineWidth = 1;
    if (P.A > 0) {                                            // A: centre line up to a peak
      const ax = g.X(5 * g.lam / 4), y0 = g.Y(0), y1 = g.Y(P.A);
      tick(ax, y0, ax, y1); tick(ax - 4, y0, ax + 4, y0); tick(ax - 4, y1, ax + 4, y1);
      monoText(ctx, 'A', ax + 6, (y0 + y1) / 2 + 4, ink, 11);
    }
    {                                                         // one swing: trough to trough, just below the wave
      const x1 = g.X(-g.lam / 4), x2 = g.X(3 * g.lam / 4), y = g.Y(-P.A) + 12;
      tick(x1, y, x2, y); tick(x1, y - 4, x1, y + 4); tick(x2, y - 4, x2, y + 4);
      tag('one swing λ = 2πv/ω = ' + Math.round(g.lam) + ' m', (x1 + x2) / 2, y + 15, ink, 'center');
    }
    // the drone and its live footprint
    const x = g.xv + s, q = at(x);
    poly(ctx, g, ovalAt(x), true); ctx.strokeStyle = red; ctx.lineWidth = 1.3; ctx.stroke();
    dot(ctx, g.X(q.x), g.Y(q.y), 3.5, ink);
    const dx = g.X(q.x), dy = g.Y(q.y), vx = dx + q.tx * 24, vy = dy - q.ty * 24;   // v: direction of travel
    arrow(ctx, dx + q.tx * 6, dy - q.ty * 6, vx, vy, ink, 1.2, 5);
    monoText(ctx, 'v', vx + 4, vy - 4, ink, 11);
    if (dx > 100) tag('Z = ' + P.Z + ' m up', dx - 6, dy - 9, muted, 'right'); else tag('Z = ' + P.Z + ' m up', dx + 6, dy - 12, muted, 'left');
    // scale bar
    const nice = [5, 10, 20, 50, 100, 200, 500].find(m => m * g.sc >= 40) || 1000, by = h - 8;
    ctx.strokeStyle = muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12, by - 4); ctx.lineTo(12, by); ctx.lineTo(12 + nice * g.sc, by); ctx.lineTo(12 + nice * g.sc, by - 4); ctx.stroke();
    monoText(ctx, nice + ' m', 18 + nice * g.sc, by, muted, 11);
    if (g.runs.length) monoText(ctx, 'dark: covered twice', w - 12, by, red, 11, 'right');
  }


  return EX.simCanvas(el, {
    aspect: W => W / clamp(W * .5, 230, 360),
    params: [
      { key: 'A', label: 'A', value: 20, min: 0, max: 40, step: 1, fmt: x => x + ' m' }, { key: 'w', label: 'ω', value: .3, min: .1, max: .6, step: .01, fmt: x => x.toFixed(2) + ' /s' },
      { key: 'v', label: 'v', value: 10, min: 4, max: 15, step: .5, fmt: x => x + ' m/s' }, { key: 'Z', label: 'Z', value: 60, min: 40, max: 200, step: 5, fmt: x => x + ' m' }],
    init() { s = 0; }, step(_, dt) { if (geo) s = (s + dt * geo.lam / 2.5) % geo.span; },
    draw(g, _, p, W, H) {
      readPal(); const k = [p.A, p.w, p.v, p.Z, W, H, PAL.red].join(); P = p; S.w = W; S.h = H; S.c = g.canvas;
      if (k !== key) { key = k; geo = null; } draw(g, W, H);
    },
    table(_, p) {
      const a = p.A * p.w * p.w, th = Math.atan(a / G), m = x => x.toFixed(1) + ' m';
      return [['tilt at peak', (th * 180 / Math.PI).toFixed(1) + '°'], ['strip inside', m(p.Z * Math.tan(AL - th))], ['strip outside', AL + th >= Math.PI / 2 ? 'past the horizon' : m(p.Z * Math.tan(AL + th))], ['bend radius', a > 0 ? m(p.v * p.v / a) : '∞'], ['strip', geo && geo.runs.length ? 'folds' : 'no fold']];
    }
  });
}
