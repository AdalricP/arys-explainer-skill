// sim-presets: ready-made specs for EX.simCanvas: chain (wave packet hits a mass step), dmm (AMM vs DMM at an interface), spring (damped spring, drag the mass).
// USE: EX.simCanvas(el, EX.simPresets.chain) → api   (same for .dmm, .spring); override with Object.assign({}, EX.simPresets.dmm, {aspect:1.4})
// data: none; presets carry their own params. chain: drag the right-hand atoms up/down to change m2/m1. spring: drag the mass.
// WHEN: heat/phonons at an interface (chain, dmm), oscillators and damping (spring). NOT: a new kind of sim: write a spec for sim-canvas. Needs sim-canvas loaded first.
(function () {
  const EX = window.EX, P = EX.simPresets = {};
  // ---------- 1D chain: wave packet meets a mass step ----------
  const N = 40, MID = 20, SP = 6, vis = W => W < 500 ? 9 : 4, K = 9, Q = .5, SG = 3.2, I0 = 11, DT = .02;
  const mOf = (i, p) => i < MID ? 1 : p.m2;
  function energy(S, p, lo, hi) {
    let e = 0;
    for (let i = lo; i < hi; i++) { e += .5 * mOf(i, p) * S.v[i] * S.v[i]; const d = (i + 1 < N ? S.u[i + 1] : 0) - S.u[i]; e += .5 * K * d * d; }
    return e;
  }
  P.chain = {
    model: 'Masses on identical springs (1D, longitudinal), integrated in time; the right-hand masses are m₂. Theory: T = 4√m₂ / (1+√m₂)² for long waves.',
    aspect: W => W < 500 ? 1.35 : 2.2, period: 24, P0: { m2: 3 },
    init(S, p) {
      S.u = new Float64Array(N); S.v = new Float64Array(N); S.absR = 0;
      const w = 2 * Math.sqrt(K) * Math.sin(Q / 2);
      for (let i = 0; i < N; i++) { const x = i - I0, env = Math.exp(-x * x / (2 * SG * SG)); S.u[i] = env * Math.cos(Q * x); S.v[i] = w * env * Math.sin(Q * x); }
      S.E0 = energy(S, p, 0, N);
    },
    step(S, dt, p) {
      const n = Math.ceil(dt / DT), h = dt / n;
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < N; i++) {
          const a = K * ((i + 1 < N ? S.u[i + 1] : 0) + (i ? S.u[i - 1] : 0) - 2 * S.u[i]) / mOf(i, p);
          const gam = i < SP ? 1.2 * Math.pow((SP - i) / SP, 2) : i >= N - SP ? 1.2 * Math.pow((i - (N - SP - 1)) / SP, 2) : 0;
          S.v[i] += (a - gam * S.v[i]) * h; if (i >= N - SP) S.absR += mOf(i, p) * gam * S.v[i] * S.v[i] * h;
        }
        for (let i = 0; i < N; i++) S.u[i] += S.v[i] * h;
      }
    },
    draw(g, S, p, W, H, C) {
      const VIS = vis(W), dx = W / (N - 2 * VIS), X = i => (i - VIS + .5) * dx, y0 = H * .3, base = dx * .27, amp = dx * .8;
      g.fillStyle = C['c1-soft']; g.fillRect(0, 0, X(MID - .5), H); g.fillStyle = C['c2-soft']; g.fillRect(X(MID - .5), 0, W, H);
      g.strokeStyle = C.line2; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(MID - .5), 0); g.lineTo(X(MID - .5), H); g.stroke(); g.setLineDash([]);
      const r = i => base * Math.pow(mOf(i, p), .3);
      g.strokeStyle = C.sub; g.lineWidth = 1.5; g.beginPath();
      for (let i = VIS; i < N - VIS; i++) { const x = X(i) + amp * S.u[i]; i === VIS ? g.moveTo(x, y0) : g.lineTo(x, y0); } g.stroke();
      for (let i = VIS; i < N - VIS; i++) { g.beginPath(); g.arc(X(i) + amp * S.u[i], y0, r(i), 0, 7); g.fillStyle = i < MID ? C.c1 : C.c2; g.fill(); g.strokeStyle = C.panel; g.lineWidth = 1.5; g.stroke(); }
      // displacement trace
      const ty = H * .72, sc = H * .15;
      g.strokeStyle = C.line2; g.lineWidth = 1; g.beginPath(); g.moveTo(0, ty); g.lineTo(W, ty); g.stroke();
      g.strokeStyle = C.ink; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
      for (let i = VIS; i < N - VIS; i++) { const x = X(i), y = ty - sc * S.u[i]; i === VIS ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      g.font = '500 12px ' + C.ui; g.textBaseline = 'alphabetic'; g.fillStyle = C.c1; g.textAlign = 'left'; g.fillText('m₁', 10, 18);
      g.fillStyle = C.c2; g.fillText('m₂ = ' + p.m2.toFixed(2) + ' m₁', X(MID - .5) + 10, 18);
      g.fillStyle = C.sub; g.textAlign = 'right'; if (W > 500) g.fillText('drag up / down', W - 10, 18); g.textAlign = 'left'; g.fillStyle = C.faint; g.fillText('displacement', 10, H - 8);
      // grab handle: up/down triangles
      const hx = W - 22, hy = y0 + H * .12; g.fillStyle = C.sub;
      g.beginPath(); g.moveTo(hx, hy - 9); g.lineTo(hx + 6, hy - 3); g.lineTo(hx - 6, hy - 3); g.fill(); g.beginPath(); g.moveTo(hx, hy + 9); g.lineTo(hx + 6, hy + 3); g.lineTo(hx - 6, hy + 3); g.fill();
    },
    pick(S, x, y, p, W, H) { const VIS = vis(W), dx = W / (N - 2 * VIS); return (x > (MID - VIS) * dx && y < H * .55) ? { y0: y, m0: p.m2 } : null; },
    drag(S, x, y, h, p, W, H) { p.m2 = Math.min(4, Math.max(.25, h.m0 * Math.exp((h.y0 - y) / (H * .25)))); },
    drop(S, h, p, api) { api.reset(); },
    table(S, p) {
      const m = Math.sqrt(p.m2), er = energy(S, p, MID, N);
      return [['m₂/m₁', p.m2.toFixed(2)], ['T, theory', (4 * m / ((1 + m) * (1 + m))).toFixed(2)], ['crossed so far', ((er + S.absR) / S.E0).toFixed(2)]];
    }
  };
  // ---------- AMM vs DMM at one interface ----------
  const WW = 1.6, XI = .8, C1 = .5;
  P.dmm = {
    model: 'Particles from medium 1 hit the interface and cross with the same probability p = 4z/(1+z)² (z = Z₂/Z₁, c₂ = z c₁). AMM: mirror / Snell. DMM: leave in a random direction.',
    aspect: 1.6, P0: {},
    params: [{ key: 'mode', options: ['AMM', 'DMM'], value: 'DMM' }, { key: 'z', label: 'Z₂/Z₁', value: 3, min: .25, max: 4, log: true, fmt: v => v.toFixed(2) }],
    init(S, p) { S.pt = []; S.acc = 0; S.n = 0; S.nt = 0; S.t = 0; for (let i = 0; i < 130; i++) P.dmm.step(S, .02, p); S.n = S.nt = 0; },
    step(S, dt, p) {
      S.acc += dt * 12; while (S.acc > 1) { S.acc--; const th = (Math.random() - .5) * 1.7; S.pt.push({ x: 0, y: Math.random(), vx: C1 * Math.cos(th), vy: C1 * Math.sin(th), s: 0 }); }
      const z = p.z, pT = 4 * z / ((1 + z) * (1 + z)), c2 = C1 * z;
      S.pt = S.pt.filter(q => {
        const ox = q.x; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.y < 0 || q.y > 1) { q.vy = -q.vy; q.y = q.y < 0 ? -q.y : 2 - q.y; }
        if (!q.s && ox < XI && q.x >= XI) {
          q.s = 1; q.x = XI; S.n++;
          const s1 = q.vy / C1, s2 = z * s1, cross = Math.random() < pT && (p.mode === 'DMM' || Math.abs(s2) < 1), s = 2 * Math.random() - 1;
          if (cross) { S.nt++; q.s = 2; if (p.mode === 'DMM') { q.vx = c2 * Math.sqrt(1 - s * s); q.vy = c2 * s; } else { q.vx = c2 * Math.sqrt(1 - s2 * s2); q.vy = c2 * s2; } }
          else if (p.mode === 'DMM') { q.vx = -C1 * Math.sqrt(1 - s * s); q.vy = C1 * s; } else q.vx = -q.vx;
        }
        return q.x > -.1 && q.x < WW + .1;
      });
    },
    draw(g, S, p, W, H, C) {
      const k = W / WW, xi = XI * k; g.fillStyle = C['c1-soft']; g.fillRect(0, 0, xi, H); g.fillStyle = C['c2-soft']; g.fillRect(xi, 0, W - xi, H);
      g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(xi, 0); g.lineTo(xi, H); g.stroke();
      const r = Math.max(4, W * .011);
      S.pt.forEach(q => {
        const x = q.x * k, y = q.y * H, col = q.x > XI ? C.c2 : C.c1;
        g.strokeStyle = col; g.globalAlpha = .3; g.lineWidth = r * .9; g.lineCap = 'round'; g.beginPath(); const sp = Math.hypot(q.vx, q.vy) || 1; g.moveTo((q.x - q.vx / sp * .09) * k, (q.y - q.vy / sp * .09) * H); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill();
      });
      g.font = '500 12px ' + C.ui; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = C.c1; g.fillText('medium 1', 10, 18); g.fillStyle = C.c2; g.fillText('medium 2, c₂ = ' + p.z.toFixed(2) + ' c₁', xi + 10, 18);
    },
    table(S, p) { const z = p.z; return [['p (cross)', (4 * z / ((1 + z) * (1 + z))).toFixed(2)], ['crossed / hit', S.n ? (S.nt / S.n).toFixed(2) + '  (' + S.nt + '/' + S.n + ')' : '–']]; }
  };
  // ---------- damped spring ----------
  P.spring = {
    model: 'm ẍ + c ẋ + k x = 0, m = 1 kg, integrated in small steps. Drag the mass; let go.',
    aspect: 2.1, P0: {},
    params: [{ key: 'k', label: 'k', value: 16, min: 2, max: 40, step: .5, fmt: v => v.toFixed(1) }, { key: 'c', label: 'damping c', value: 1.2, min: 0, max: 12, step: .1, fmt: v => v.toFixed(1) }],
    init(S) { S.x = .8; S.v = 0; S.h = []; S.held = false; },
    step(S, dt, p) {
      if (!S.held) { const n = Math.ceil(dt / .004), h = dt / n; for (let i = 0; i < n; i++) { S.v += (-p.k * S.x - p.c * S.v) * h; S.x += S.v * h; } }
      S.h.push([S.t + dt, S.x]); while (S.h.length && S.t - S.h[0][0] > 6) S.h.shift();
    },
    draw(g, S, p, W, H, C) {
      const split = W * .42, y0 = H * .5, sc = H * .26, my = y0 + S.x * sc, bs = H * .15, cx = split * .5;
      g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 40, 14); g.lineTo(cx + 40, 14); g.stroke();
      g.strokeStyle = C.sub; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx, 14);
      const top = my - bs / 2, L = top - 22, n = 12; for (let i = 0; i < n; i++) g.lineTo(cx + (i % 2 ? 1 : -1) * 13, 22 + L * (i + .5) / n); g.lineTo(cx, 22 + L); g.lineTo(cx, top); g.stroke();
      g.fillStyle = C.c1; g.fillRect(cx - bs / 2, top, bs, bs); g.strokeStyle = C.panel; g.lineWidth = 1.5; g.strokeRect(cx - bs / 2, top, bs, bs);
      g.setLineDash([3, 4]); g.strokeStyle = C.faint; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 52, y0); g.lineTo(cx + 52, y0); g.stroke(); g.setLineDash([]);
      g.strokeStyle = C.line; g.beginPath(); g.moveTo(split, 8); g.lineTo(split, H - 8); g.stroke();
      const tx = t => split + 14 + (t - (S.t - 6)) / 6 * (W - split - 24);
      g.setLineDash([3, 4]); g.beginPath(); g.moveTo(split + 14, y0); g.lineTo(W - 10, y0); g.stroke(); g.setLineDash([]);
      g.strokeStyle = C.hl; g.lineWidth = 2; g.beginPath(); S.h.forEach((q, i) => { const x = tx(q[0]), y = y0 + q[1] * sc; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      g.font = '12px ' + C.ui; g.fillStyle = C.faint; g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.fillText('x over the last 6 s', W - 10, H - 8); g.textAlign = 'left'; g.fillText('drag the mass', 10, H - 8);
    },
    pick(S, x, y, p, W, H) { const cx = W * .21, my = H * .5 + S.x * H * .26; return Math.abs(x - cx) < H * .13 && Math.abs(y - my) < H * .13 ? { dy: y - my } : null; },
    drag(S, x, y, h, p, W, H) { S.held = true; S.x = Math.max(-1.1, Math.min(1.1, (y - h.dy - H * .5) / (H * .26))); S.v = 0; },
    drop(S) { S.held = false; },
    table(S, p) { const w = Math.sqrt(p.k), z = p.c / (2 * w); return [['ω₀ (rad/s)', w.toFixed(2)], ['ζ', z.toFixed(2)], ['regime', z < .98 ? 'under-damped' : z > 1.02 ? 'over-damped' : 'critical']]; }
  };
})();
