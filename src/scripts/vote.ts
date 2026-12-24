// Стан голосування на сторінці: скоро → триває → завершено, і годинник до потрібної миті.
const pad = (n: number) => String(n).padStart(2, '0');
const roots = [...document.querySelectorAll<HTMLElement>('[data-vote]')];
const tick = () => {
  const now = Date.now();
  for (const el of roots) {
    const start = Date.parse(el.dataset.start ?? '');
    const end = Date.parse(el.dataset.end ?? '');
    const over = now >= Date.parse(el.dataset.until ?? '');
    const state = !start ? (over ? 'done' : 'soon') : now < start ? 'soon' : now < end ? 'live' : 'done';
    if (el.dataset.vote !== state) el.dataset.vote = state;
    if (!start || state === 'done') continue;
    const s = Math.floor(((state === 'soon' ? start : end) - now) / 1000);
    const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad);
    el.querySelectorAll<HTMLElement>('[data-clock]').forEach((c) => {
      c.hidden = false;
      c.querySelectorAll('b').forEach((b, i) => {
        if (b.textContent !== parts[i]) b.textContent = parts[i];
      });
    });
  }
};
if (roots.length) {
  tick();
  if (roots.some((r) => r.dataset.start)) setInterval(tick, 1000);
}
export {};
