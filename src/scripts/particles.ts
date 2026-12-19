// Квадратні піксельні частинки на canvas. Працюють лише поки canvas видно і лише без prefers-reduced-motion.
type Preset = { colors: string[]; count: number; vx: number; vy: number; sway: number; blink?: boolean };

const presets: Record<string, Preset> = {
  sparks: { colors: ['#2df4b6', '#2df4b6', '#fac324', '#b794f6'], count: 26, vx: 0, vy: -0.05, sway: 0.012 },
  jungle: { colors: ['#3bff9a', '#7bd65a'], count: 26, vx: 0.03, vy: 0.08, sway: 0.03 },
  desert: { colors: ['#f2a65a', '#c97f35'], count: 34, vx: 0.16, vy: 0.025, sway: 0.01 },
  winter: { colors: ['#e8f7ff', '#8fd8ff'], count: 40, vx: 0.01, vy: 0.1, sway: 0.02 },
  forest: { colors: ['#ffe45c', '#fac324', '#9bc24a'], count: 22, vx: 0.008, vy: -0.02, sway: 0.035, blink: true },
};

function mount(canvas: HTMLCanvasElement, preset: Preset, isActive: () => boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const n = matchMedia('(max-width: 720px)').matches ? Math.round(preset.count / 2.5) : preset.count;
  const ps = Array.from({ length: n }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: 3 + 3 * Math.round(Math.random()),
    k: 0.6 + Math.random() * 0.9,
    p: Math.random() * Math.PI * 2,
    c: preset.colors[Math.floor(Math.random() * preset.colors.length)],
  }));
  let w = 0, h = 0, raf = 0, last = 0, fade = 0, visible = false;
  new ResizeObserver(() => {
    w = canvas.width = canvas.clientWidth;
    h = canvas.height = canvas.clientHeight;
  }).observe(canvas);

  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    fade = Math.max(0, Math.min(1, fade + (isActive() ? dt * 3 : -dt * 4)));
    ctx.clearRect(0, 0, w, h);
    if (fade > 0) {
      for (const p of ps) {
        p.p += dt * p.k * 1.6;
        p.x = (p.x + (preset.vx * p.k + Math.sin(p.p) * preset.sway) * dt + 1) % 1;
        p.y = (p.y + preset.vy * p.k * dt + 1) % 1;
        ctx.globalAlpha = fade * (preset.blink ? 0.2 + 0.8 * Math.abs(Math.sin(p.p * 0.7)) : 0.75);
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x * w), Math.round(p.y * h), p.s, p.s);
      }
    }
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }).observe(canvas);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-particles]').forEach((canvas) => {
    const preset = presets[canvas.dataset.particles ?? ''];
    if (!preset) return;
    const panel = canvas.closest<HTMLElement>('[data-biome]');
    if (!panel) return mount(canvas, preset, () => true);
    const row = panel.parentElement!;
    const wide = matchMedia('(min-width: 900px)');
    mount(canvas, preset, () => {
      if (!wide.matches) return true;
      if (panel.matches(':hover')) return true;
      if (row.querySelector(':hover')) return false;
      const focused = row.querySelector(':focus');
      return focused ? focused === panel : panel === row.firstElementChild;
    });
  });
}
