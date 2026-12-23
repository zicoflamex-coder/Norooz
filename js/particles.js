// ذره‌های نورانی پس‌زمینه و آتش‌بازی طلایی جشن تحویل سال (Canvas)
import { reduceMotion } from './ui.js';

function fit(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2);
  canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr);
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return ctx;
}

export function startAmbient(canvas) {
  let ctx = fit(canvas); const mobile = innerWidth < 700;
  const count = mobile ? 26 : 46;
  const mk = () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: .5 + Math.random() * 1.7, v: .08 + Math.random() * .3, ph: Math.random() * 6.28, sw: Math.random() * .6, gold: Math.random() < .72 });
  let ps = Array.from({ length: count }, mk), raf = 0, t0 = performance.now();
  const draw = (t, still) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      const tw = still ? .7 : .45 + .55 * Math.sin(t / 900 + p.ph);
      ctx.globalAlpha = Math.max(0, tw) * .85; ctx.fillStyle = p.gold ? '#f0cf85' : '#8ff1e4';
      ctx.beginPath(); ctx.arc(p.x + (still ? 0 : Math.sin(t / 2600 + p.ph) * 14 * p.sw), p.y, p.r, 0, 6.283); ctx.fill();
      if (!still) { p.y -= p.v; if (p.y < -6) { p.y = innerHeight + 6; p.x = Math.random() * innerWidth; } }
    }
  };
  const loop = t => { draw(t - t0); raf = requestAnimationFrame(loop); };
  const run = () => { cancelAnimationFrame(raf); if (reduceMotion()) draw(0, true); else if (!document.hidden) raf = requestAnimationFrame(loop); };
  run();
  document.addEventListener('visibilitychange', run);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { ctx = fit(canvas); ps = Array.from({ length: count }, mk); run(); }, 200); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', run);
}

export function burst(canvas, { x = innerWidth / 2, y = innerHeight * .55, n = 160, ms = 5200 } = {}) {
  if (reduceMotion()) return;
  const ctx = fit(canvas); const cols = ['#f0cf85', '#d4a84b', '#8ff1e4', '#fff3cf', '#5f86ff'];
  const ps = Array.from({ length: n }, () => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 4 + Math.random() * 9; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 3.5, c: cols[Math.floor(Math.random() * cols.length)], rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 1 }; });
  const start = performance.now(); let raf = 0;
  const loop = t => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += .14; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life = Math.max(0, 1 - (t - start) / ms);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.life; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.6, p.r * .7, 0, 0, 6.283); ctx.fill(); ctx.restore();
    }
    if (t - start < ms) raf = requestAnimationFrame(loop); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
}
