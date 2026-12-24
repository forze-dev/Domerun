// Піксельний сніг для <canvas data-snow="back|front|day">. Поза екраном і з reduced motion стоїть.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SNOW: Record<string, { n: number; v: number; s: number[]; o: number; c: string }> = {
  back: { n: 70, v: 26, s: [2, 3], o: 0.65, c: '#cfe2ff' },
  front: { n: 34, v: 62, s: [4, 5, 7], o: 0.9, c: '#ffffff' },
  day: { n: 60, v: 40, s: [3, 4, 6], o: 0.85, c: '#ffffff' },
};
document.querySelectorAll<HTMLCanvasElement>('canvas[data-snow]').forEach((cv) => {
  const o = SNOW[cv.dataset.snow!];
  const ctx = cv.getContext('2d');
  if (!ctx || !o) return;
  const n = innerWidth < 720 ? Math.round(o.n / 2) : o.n;
  const f = Array.from({ length: n }, (_, i) => ({ x: Math.random(), y: Math.random(), s: o.s[i % o.s.length], k: 0.6 + Math.random() * 0.8, p: Math.random() * 6.3 }));
  let w = 0, h = 0, raf = 0, last = 0, wind = 0, aim = 0;
  const paint = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = o.c;
    for (const p of f) {
      ctx.globalAlpha = o.o * (0.55 + 0.45 * p.k) * Math.min(1, p.y * 8, (1 - p.y) * 8);
      ctx.fillRect(Math.round(p.x * w), Math.round(p.y * h), p.s, p.s);
    }
  };
  const step = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    wind += (aim - wind) * dt * 1.5;
    for (const p of f) {
      p.p += dt * p.k;
      p.y += (o.v * p.k * dt) / h;
      p.x = (p.x + ((Math.sin(p.p) * 14 + wind * o.v) * dt) / w + 1) % 1;
      if (p.y > 1) (p.y = 0), (p.x = Math.random());
    }
    paint();
    raf = requestAnimationFrame(step);
  };
  new ResizeObserver(() => {
    w = cv.width = cv.clientWidth;
    h = cv.height = cv.clientHeight;
    paint();
  }).observe(cv);
  if (still.matches) return;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) (last = performance.now()), (raf = requestAnimationFrame(step));
  }).observe(cv);
  // вітер від курсора
  if (matchMedia('(hover: hover)').matches) cv.parentElement!.addEventListener('pointermove', (e) => (aim = (e.clientX / innerWidth - 0.5) * 1.6), { passive: true });
});
export {};
