// Сніг у скляній кулі (HeroGlobe.astro). Один canvas: дальні пластівці ховає маска острова, ближні падають перед ним і лягають на землю.
// Пластівець злітає збоку, гальмує ближче до центру й м'яко падає. Наведення чи дотик струшує кулю.
// Поза екраном і з reduced motion стоїть.
import air from '../assets/events/globe-air.webp?url';

const root = document.querySelector<HTMLElement>('[data-globe]');
const cv = root?.querySelector('canvas');
const ctx = cv?.getContext('2d');
if (root && cv && ctx) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toy = cv.parentElement!;
  const small = innerWidth < 720;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  // Координати в радіусах кулі: центр 0,0, скло 1. age < 0: лежить на землі й чекає.
  type Flake = { x: number; y: number; vx: number; vy: number; fall: number; end: number; p: number; s: number; o: number; age: number; rest: number; w: number };
  const DRAG = 1.6; // секунд, за які опір гасить швидкість
  let size = 0, raf = 0, last = 0, now = 0, stir = 0, spin = 1;

  // Поштовх рівно такої сили, щоб опір спинив пластівець над точкою tx, ty; далі його тягне вниз.
  // wide: після струсу сніг розлітається по всій кулі, а не купою.
  const push = (f: Flake, wide = false) => {
    const tx = wide ? rnd(-0.8, 0.8) : Math.max(-0.75, Math.min(0.75, f.x * rnd(0, 0.6) + rnd(-0.35, 0.35)));
    const ty = -Math.sqrt(0.86 - tx * tx) * (wide ? rnd(0.1, 1.3) : rnd(0.45, 1.3));
    f.vx = (tx - f.x) / DRAG;
    f.vy = (ty - f.y) / DRAG - f.fall;
    f.age = 0;
  };
  const launch = (f: Flake) => {
    // сторона, звідки летить сніг, поволі міняється
    const side = Math.random() < 0.5 + 0.18 * Math.sin(now * 0.45) ? 1 : -1;
    f.y = rnd(-0.35, 0.2);
    f.x = side * rnd(0.62, 0.92) * Math.sqrt(1 - f.y * f.y);
    push(f);
  };
  const make = (n: number, sizes: number[], front: boolean) =>
    Array.from({ length: n }, (_, i) => {
      const s = sizes[i % sizes.length];
      const f: Flake = { x: 0, y: 0, vx: 0, vy: 0, fall: rnd(0.07, 0.13) + s * 0.012, end: front ? rnd(0.3, 0.76) : 0.12, p: rnd(0, 6.3), s, o: front ? rnd(0.75, 1) : rnd(0.5, 0.9), age: -1, rest: rnd(0, 14), w: rnd(-0.6, 1.2) };
      return f;
    });
  const back = make(small ? 240 : 560, small ? [2, 2, 3] : [2, 3, 3, 4], false);
  const front = make(small ? 120 : 280, small ? [2, 3, 3, 4] : [3, 4, 3, 5, 3, 4, 6], true);
  const mask = new Image();

  const move = (f: Flake[], dt: number, front: boolean) => {
    for (const p of f) {
      if (p.age < 0) {
        if ((p.rest -= dt) <= 0) launch(p);
        continue;
      }
      p.age += dt;
      p.p += dt * 1.7;
      p.vx -= (p.vx / DRAG) * dt;
      p.vy += ((p.fall - p.vy) / DRAG) * dt;
      // легкий вир; після струсу сильний, потім стихає
      const w = spin * p.w * (0.06 + stir * 1.3);
      p.x += (p.vx - p.y * w + Math.sin(p.p) * 0.035) * dt;
      p.y += (p.vy + p.x * w) * dt;
      const r = Math.hypot(p.x, p.y);
      // ближче до скла вода тягне назад до центру
      if (r > 0.84) (p.vx -= p.x * (r - 0.84) * 9 * dt), (p.vy -= p.y * (r - 0.84) * 9 * dt);
      if (r > 0.95) (p.x *= 0.95 / r), (p.y *= 0.95 / r);
      if (p.y > p.end && p.vy > 0 && stir < 0.35) {
        p.y = p.end;
        p.age = -1;
        p.rest = front ? rnd(2, 8) : rnd(0, 2.5);
      }
    }
  };
  const draw = (f: Flake[]) => {
    for (const p of f) {
      // з'являється біля скла поступово, а на землі тане перед новим зльотом
      const a = p.age < 0 ? Math.min(1, p.rest * 1.2) : Math.min(1, p.age * 2.5 + stir * 3);
      if (a <= 0) continue;
      ctx.globalAlpha = p.o * a;
      ctx.fillRect(Math.round((p.x + 1) * size), Math.round((p.y + 1) * size), p.s, p.age < 0 && p.s > 2 ? p.s - 1 : p.s);
    }
  };
  const paint = () => {
    ctx.clearRect(0, 0, size * 2, size * 2);
    ctx.fillStyle = '#dbe8ff';
    draw(back);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0, size * 2, size * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    draw(front);
  };
  const tick = (dt: number) => {
    now += dt;
    stir = Math.max(0, stir - stir * dt * 0.9 - dt * 0.03);
    move(back, dt, false);
    move(front, dt, true);
  };
  const step = (t: number) => {
    tick(Math.min((t - last) / 1000, 0.05));
    last = t;
    paint();
    raf = requestAnimationFrame(step);
  };
  const shake = () => {
    if (stir > 0.3) return;
    stir = 1;
    spin = -spin;
    for (const p of [...back, ...front]) push(p, true);
    toy.classList.add('shake');
  };
  mask.onload = () => {
    // куля одразу повна снігу, а не порожня
    for (let i = 0; i < 400; i++) tick(0.05);
    new ResizeObserver(() => {
      size = cv.clientWidth / 2;
      cv.width = cv.height = cv.clientWidth;
      paint();
    }).observe(cv);
    if (still) return;
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) (last = performance.now()), (raf = requestAnimationFrame(step));
    }).observe(cv);
    toy.addEventListener('animationend', (e) => e.target === toy && toy.classList.remove('shake'));
    toy.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && shake());
    toy.addEventListener('click', shake);
  };
  mask.src = air;
}
