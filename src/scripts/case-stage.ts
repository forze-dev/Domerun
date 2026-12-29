// Вітрина скінів кейса (CaseBlock.astro): клік по картці показує скін, 3D вантажиться, лише коли вітрина близько.
// Назви беруться з уже перекладеної розмітки карток.
const stage = document.querySelector<HTMLElement>('[data-stage]');
if (stage) {
  const root = stage.parentElement!;
  const q = <T extends Element = HTMLElement>(s: string, from: ParentNode = stage) => from.querySelector<T>(s)!;
  const still = q<HTMLImageElement>('[data-still]');
  const canvas = q<HTMLCanvasElement>('[data-gl]');
  const plate = q('[data-plate]');
  const picks = [...root.querySelectorAll<HTMLButtonElement>('[data-pick]')];
  let current = picks.find((b) => b.getAttribute('aria-pressed') === 'true') ?? picks[0];
  let draw: ((gun: string, skin: string) => Promise<void>) | null = null;

  const flat = () => {
    canvas.hidden = true;
    still.hidden = false;
  };
  async function set() {
    const img = q<HTMLImageElement>('img', current);
    still.src = img.src;
    still.alt = img.alt;
    if (!draw) return;
    try {
      // спершу показуємо canvas: без розміру він не знає, як малювати
      canvas.hidden = false;
      still.hidden = true;
      await draw(current.dataset.gun!, current.dataset.skin!);
    } catch {
      flat();
    }
  }

  for (const b of picks)
    b.addEventListener('click', () => {
      current = b;
      for (const o of picks) o.setAttribute('aria-pressed', String(o === b));
      const group = b.closest<HTMLElement>('[data-group]')!;
      plate.className = plate.className.replace(/cs-\w+/, `cs-${group.dataset.group}`);
      q('[data-t-name]').textContent = q('b', b).textContent;
      q('[data-t-gun]').textContent = b.parentElement!.querySelector('a')!.textContent;
      q('[data-t-rar]').textContent = q('[data-one]', group).textContent;
      q('[data-t-chance]').textContent = q('[data-chance]', group).textContent;
      void set();
    });

  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const { viewer } = await import('./gun3d');
      draw = viewer(canvas, stage.dataset.base!);
      if (draw) void set();
    },
    { rootMargin: '300px' },
  );
  io.observe(stage);
  canvas.addEventListener('webglcontextlost', flat);
}
