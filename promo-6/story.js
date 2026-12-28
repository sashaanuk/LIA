/* =====================================================================
   LIA · промо v6 · «точки = обращения гостей».
   Одно окно сопровождает текст про потери и про то, что меняется с LIA:
   точки гаснут и проваливаются (потери), собираются в звезду LIA, загораются (записи) и складываются в отчёт.
   Номер стадии задаёт main.js по тому, какой абзац сейчас в центре экрана.
   ===================================================================== */
const N = 240, COLS = 16, ROWS = 15, LOSS = 0.09, BOOK = 202;

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function initStory(root) {
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const r = rng(11);
  const rank = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rank[i], rank[j]] = [rank[j], rank[i]]; }
  const dots = Array.from({ length: N }, (_, i) => ({ i, k: rank[i], x: 0, y: 0, a: 0, f: 1, g: 0, tx: 0, ty: 0, ta: 1, tf: 1, tg: 0, sp: 0.05 + r() * 0.07, ph: r() * 6.28 }));
  let W = 0, H = 0, dpr = 1, stage = -1, run = false, star = [], t0 = performance.now();

  // точки внутри четырёхлучевой звезды логотипа: длинный горизонтальный луч, короткий вертикальный
  function starPoints() {
    let step = 0.2, pts = [];
    for (let n = 0; n < 40; n++) {
      pts = [];
      for (let y = -0.62; y <= 0.62; y += step * 0.86) for (let x = -1; x <= 1; x += step) {
        if (Math.pow(Math.abs(x), 0.52) + Math.pow(Math.abs(y) / 0.62, 0.52) <= 1) pts.push([x, y]);
      }
      if (pts.length >= N) break; step *= 0.93;
    }
    pts.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    return pts.slice(0, N);
  }
  const grid = (d) => { const c = d.i % COLS, rw = Math.floor(d.i / COLS), gx = (W * 0.8) / (COLS - 1), gy = (H * 0.6) / (ROWS - 1); return [W * 0.1 + c * gx, H * 0.2 + rw * gy]; };

  function target(s) {
    const lostAt = (k) => Math.round(N * LOSS * k), lost7 = lostAt(7);
    const gx = (W * 0.8) / (COLS - 1);
    dots.forEach((d) => {
      let [x, y] = grid(d), a = 1, f = 1, g = 0;
      if (s >= 1 && s <= 7) { if (d.k < lostAt(s)) { f = 0; a = 0.3; y += H * 0.035; } }
      else if (s === 8) { if (d.k < lost7) { f = 0; a = 0.75; } }
      else if (s === 9) { const p = star[d.k] || [0, 0]; x = W * 0.5 + p[0] * W * 0.4; y = H * 0.52 + p[1] * W * 0.4; g = 1; }
      else if (s >= 10 && s <= 15) {
        const blue = Math.round(BOOK * (s - 10) / 5);                // сколько точек уже стали записями
        const pos = N - 1 - d.k;                                      // первыми загораются те, кто и так дошёл
        if (pos < blue) g = 1; else if (d.k < lost7) { f = 0; a = 0.6; }
      } else if (s >= 16) {
        const bars = [[20, 0], [17, 1], [14, 1]]; let n = d.k, placed = false;
        for (let b = 0; b < 3; b++) { const cnt = bars[b][0] * 4; if (n < cnt) { const c = Math.floor(n / 4), rw = n % 4; x = W * 0.1 + c * (W * 0.8 / 19); y = H * (0.36 + b * 0.2) + rw * gx * 0.62; g = bars[b][1]; placed = true; break; } n -= cnt; }
        if (!placed) { a = 0; y = H * 1.05; }
      }
      d.tx = x; d.ty = y; d.ta = a; d.tf = f; d.tg = g;
    });
  }

  function size() {
    const b = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    target(Math.max(stage, 0));
    if (stage < 0) dots.forEach((d) => { d.x = d.tx; d.y = d.ty + 30; });
  }
  function frame(now) {
    if (!run) return; requestAnimationFrame(frame);
    const t = (now - t0) / 1000, R = W * 0.0115;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const d of dots) {
      d.x += (d.tx - d.x) * d.sp; d.y += (d.ty - d.y) * d.sp; d.a += (d.ta - d.a) * 0.08; d.f += (d.tf - d.f) * 0.1; d.g += (d.tg - d.g) * 0.07;
      if (d.a < 0.01) continue;
      const pulse = 1 + Math.sin(t * 1.6 + d.ph) * 0.06 * d.g;
      ctx.globalAlpha = d.a;
      if (d.g > 0.02) { ctx.globalAlpha = d.a * d.g * 0.35; ctx.fillStyle = '#7C97FF'; ctx.beginPath(); ctx.arc(d.x, d.y, R * 2.1 * pulse, 0, 6.2832); ctx.fill(); ctx.globalAlpha = d.a; }
      if (d.f > 0.04) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(d.x, d.y, R * (0.35 + 0.65 * d.f) * pulse, 0, 6.2832); ctx.fill(); }
      if (d.f < 0.96) { ctx.globalAlpha = d.a * (1 - d.f); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(d.x, d.y, R * 0.9, 0, 6.2832); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  star = starPoints();
  addEventListener('resize', size);
  return {
    N, BOOK,
    lost: (s) => (s >= 1 && s <= 9 ? Math.round(N * LOSS * Math.min(s, 7)) : 0),
    booked: (s) => (s >= 16 ? BOOK : s >= 10 ? Math.round(BOOK * (s - 10) / 5) : 0),
    set(s) { if (s === stage) return; if (stage < 0) size(); stage = s; target(s); },
    play(on) { if (on === run) return; run = on; if (on) { if (!W) size(); requestAnimationFrame(frame); } },
  };
}
