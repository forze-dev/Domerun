// Інтерактив сторінок для стрімерів: демо ефіру, рулетка, макет бота, схема «ефір → сервер → гра».
// Уся інформація є в HTML; скрипт лише показує її в русі. Рух тільки transform/opacity, без reduced motion все міняється одразу.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll<T>(sel)];

/** Анімація, яку reduced motion пропускає. */
const move = (el: Element, frames: Keyframe[], ms: number, easing = 'steps(8)') =>
  still.matches ? undefined : el.animate(frames, { duration: ms, easing });

let viewers = 2;
const nextViewer = (root: HTMLElement) => root.dataset.msgViewer!.replace('{n}', String((viewers = (viewers % 9) + 1)));
/** Рядок з data-атрибута з підставленими {nick}, {what}… (мову сторінки дає сервер). */
const fill = (s: string | undefined, v: Record<string, string | number>) => (s ?? '').replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m));

function weighted(chances: number[]) {
  let x = Math.random() * chances.reduce((a, b) => a + b, 0);
  return Math.max(0, chances.findIndex((c) => (x -= c) < 0));
}

/** Крутить диск так, щоб під стрілкою став сектор i. */
const angles = new WeakMap<Element, number>();
async function spinTo(disc: SVGElement, chances: number[], i: number) {
  const before = chances.slice(0, i).reduce((a, b) => a + b, 0);
  const at = ((before + chances[i] * (0.25 + Math.random() * 0.5)) / 100) * 360;
  const from = angles.get(disc) ?? 0;
  const to = from + 1440 + ((((360 - at - from) % 360) + 360) % 360);
  angles.set(disc, to % 360);
  const end = `rotate(${to % 360}deg)`;
  if (!still.matches) {
    const a = disc.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 2600, easing: 'cubic-bezier(.12,.7,.12,1)' });
    await a.finished.catch(() => {});
  }
  disc.style.transform = end;
}

/** Арти лежать у <template>, тож не вантажаться до першого показу. */
function gallery(root: HTMLElement) {
  const stock = new Map<string, { name: string; tpl: HTMLTemplateElement }[]>();
  $$<HTMLTemplateElement>(root, 'template[data-art]').forEach((tpl) => {
    const k = tpl.dataset.art!;
    stock.set(k, [...(stock.get(k) ?? []), { name: tpl.dataset.name ?? '', tpl }]);
  });
  const ready = new Map<string, { name: string; img: HTMLImageElement }>();
  const load = (kind: string) => {
    let r = ready.get(kind);
    if (!r) {
      const all = stock.get(kind)!;
      const { name, tpl } = all[0];
      all.push(all.shift()!); // наступного разу інший арт
      r = { name, img: tpl.content.querySelector('img')!.cloneNode() as HTMLImageElement };
      r.img = document.importNode(r.img);
      ready.set(kind, r);
    }
    return r;
  };
  return {
    warm: (kind: string) => void (stock.has(kind) && load(kind)),
    async take(kind: string) {
      const r = load(kind);
      ready.delete(kind);
      await r.img.decode().catch(() => {});
      return r;
    },
  };
}

function unit(img: HTMLImageElement, cls: string, nick: string, red = false, glow = false) {
  const el = document.createElement('div');
  el.className = `unit ${cls}`;
  if (nick) {
    const n = document.createElement('span');
    n.className = `nick mono${red ? ' red' : ''}`;
    n.textContent = nick;
    el.append(n);
  }
  if (glow) img.classList.add('glow');
  el.append(img);
  return el;
}
const drop = (el: Element) => move(el, [{ opacity: 0, transform: 'translateY(-60px) scale(.7)' }, { opacity: 1, transform: 'translateY(0) scale(1.06)', offset: 0.7 }, { opacity: 1, transform: 'none' }], 420);

// ---------------------------------------------------------------- демо ефіру
const KIND: Record<string, string> = { follow: 'supply', rose: 'mob', rosa: 'chest', perfume: 'cage', doughnut: 'elite', sunglasses: 'ammo', corgi: 'mini', boss: 'big', kill: 'skull', crown: 'ammo' };

$$(document, '[data-demo]').forEach((root) => {
  const units = $(root, '[data-units]')!;
  const title = $(root, '[data-title]')!;
  const feed = $(root, '[data-feed]')!;
  const say = $(root, '[data-say]')!;
  const hp = $(root, '[data-hp]')!;
  const flash = $(root, '[data-flash]')!;
  const wheel = $(root, '[data-spin]');
  const odds: [number, string, string, number][] = JSON.parse(root.dataset.wheelOdds!);
  const art = gallery(root);
  const keep = feed.children.length;
  let slot = 1;
  let turn = 0;
  let wave = 0; // моби з кількох швидких натискань приходять усі, доки сцену не очистили

  const line = (text: string) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = '[DR]';
    li.append(b, ` ${text}`);
    feed.append(li);
    while (feed.children.length > keep) feed.firstElementChild!.remove();
  };
  const head = (text: string, sub: string, tone: string) => {
    title.style.setProperty('--title-tone', tone);
    title.children[0].textContent = text;
    title.children[1].textContent = sub;
    move(title, [{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'none' }], 260, 'steps(5)');
  };
  const health = (v: number) => {
    hp.style.transform = `scaleX(${v})`;
  };
  const hit = (strength: number) => move(flash, [{ opacity: strength }, { opacity: 0 }], 500, 'steps(6)');
  const clear = (sel: string) => $$(units, sel).forEach((e) => e.remove());

  /** Ставить ефект на сцену. Повертає ім’я боса, якщо воно є. */
  const put = async (kind: string, nick: string, my: number) => {
    const began = wave;
    const { name, img } = await art.take(kind);
    if (kind === 'mob' || kind === 'elite' ? began !== wave : my !== turn) return '';
    let el: HTMLElement;
    if (kind === 'mob' || kind === 'elite') {
      const big = $(units, '.big');
      const s = slot++ % 4;
      clear(`.s${s}`);
      if (big && s === 2) big.remove();
      el = unit(img, `small s${s}`, nick, false, kind === 'mob');
    } else if (kind === 'mini' || kind === 'big') {
      clear('.big, .s2, .item');
      el = unit(img, 'big', nick, true);
    } else {
      clear('.item');
      if (kind === 'cage' || kind === 'skull') clear('.unit');
      el = unit(img, `item${kind === 'cage' || kind === 'skull' ? ' full' : ''}`, kind === 'cage' ? fill((root as HTMLElement).dataset.msgCage, { nick }) : '');
    }
    units.append(el);
    drop(el);
    return name;
  };

  const give = async (btn: HTMLButtonElement) => {
    const my = ++turn;
    const id = btn.dataset.gift!;
    if (id === 'crown' || id === 'perfume' || id === 'kill') wave++;
    const tone = btn.dataset.tone!;
    const nick = nextViewer(root as HTMLElement);
    say.textContent = btn.dataset.text!;
    say.style.setProperty('--say-tone', tone);
    // за підписку гра не пише в чат, лише рядок під смугами босів із тим, що випало
    head(btn.dataset.title!, fill((root as HTMLElement).dataset[id === 'follow' ? 'msgFollow' : 'msgFrom'], { nick }), tone);
    if (id !== 'follow') line(`${nick}: ${btn.dataset.name}`);
    clear('.full');
    if (wheel) wheel.hidden = true;
    health(1);

    if (id === 'crown' && wheel) {
      clear('.unit');
      wheel.hidden = false;
      const i = weighted(odds.map((o) => o[0]));
      const [chance, what, kind, n] = odds[i];
      if (kind !== 'heart' && kind !== 'take') art.warm(kind);
      await spinTo($<SVGElement>(wheel, '[data-disc]')!, odds.map((o) => o[0]), i);
      if (my !== turn) return;
      wheel.hidden = true;
      head(`${what}!`, fill((root as HTMLElement).dataset.msgWheelFrom, { nick }), 'var(--gold)');
      line(fill((root as HTMLElement).dataset.msgWheelLine, { nick, what }));
      say.textContent = fill((root as HTMLElement).dataset.msgSay, { what, chance });
      if (kind === 'heart') {
        health(0.1);
        hit(0.55);
      } else if (kind === 'take') hit(0.45);
      else for (let k = 0; k < n; k++) await put(kind, nick, my);
      return;
    }
    const name = await put(KIND[id], nick, my);
    if (my !== turn) return;
    if (name) line(fill((root as HTMLElement).dataset.msgGift, { name, nick }));
    if (id === 'sunglasses') line((root as HTMLElement).dataset.msgAmmo!);
    if (id === 'boss' || id === 'corgi') {
      hit(0.3);
      move($(root, '[data-scene]')!, [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 240, 'steps(3)');
    }
    if (id === 'kill') {
      health(0);
      hit(0.8);
    }
  };

  $$<HTMLButtonElement>(root, 'button[data-gift]').forEach((btn) => {
    const warm = () => art.warm(KIND[btn.dataset.gift!]);
    btn.addEventListener('pointerenter', warm);
    btn.addEventListener('focus', warm);
    btn.addEventListener('click', () => void give(btn));
  });
  new IntersectionObserver(([e]) => root.classList.toggle('off', !e.isIntersecting)).observe(root);
});

// курсор і вогник ефіру в кроках блимають лише на екрані
$$(document, '[data-blink]').forEach((el) => {
  new IntersectionObserver(([e]) => el.classList.toggle('off', !e.isIntersecting)).observe(el);
});

// ---------------------------------------------------------------- рулетка
$$(document, '[data-roulette]').forEach((root) => {
  const btn = $<HTMLButtonElement>(root, 'button')!;
  const out = $(root, '[data-result]')!;
  const rows = $$(root, 'tr[data-chance]');
  const chances = rows.map((r) => Number(r.dataset.chance));
  btn.addEventListener('click', async () => {
    if (btn.getAttribute('aria-disabled') === 'true') return;
    btn.setAttribute('aria-disabled', 'true');
    rows.forEach((r) => r.classList.remove('hit'));
    out.textContent = (root as HTMLElement).dataset.msgSpinning!;
    const i = weighted(chances);
    await spinTo($<SVGElement>(root, '[data-disc]')!, chances, i);
    rows[i].classList.add('hit');
    out.textContent = fill((root as HTMLElement).dataset.msgResult, { what: rows[i].dataset.what! });
    btn.removeAttribute('aria-disabled');
  });
});

// ---------------------------------------------------------------- макет бота
$$(document, '[data-bot]').forEach((root) => {
  const ask = $(root, '[data-ask]')!;
  const answers = $$(root, '[data-answer]');
  const keys = $$<HTMLButtonElement>(root, 'button[data-key]');
  keys.forEach((k) =>
    k.addEventListener('click', () => {
      keys.forEach((o) => o.setAttribute('aria-pressed', String(o === k)));
      ask.textContent = k.textContent!.trim();
      answers.forEach((a) => {
        a.hidden = a.dataset.answer !== k.dataset.key;
        if (!a.hidden) move(a, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 220, 'steps(5)');
      });
      move(ask, [{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], 180, 'steps(4)');
    }),
  );
});

// ---------------------------------------------------------------- схема «ефір → сервер → гра»
$$(document, '[data-flow]').forEach((root) => {
  const packet = $(root, '[data-packet]')!;
  const stops = $$(root, '[data-stop]');
  const units = $(root, '[data-units]')!;
  const chat = $(root, '[data-chat]')!;
  const say = $(root, '[data-say]')!;
  const art = gallery(root);
  let turn = 0;
  const centre = (el: Element) => {
    const a = root.getBoundingClientRect(), b = el.getBoundingClientRect();
    return `translate(${b.left - a.left + b.width / 2}px, ${b.top - a.top + b.height / 2}px)`;
  };
  $$<HTMLButtonElement>(root, 'button[data-event]').forEach((btn) => {
    const kind = btn.dataset.kind!;
    btn.addEventListener('pointerenter', () => art.warm(kind));
    btn.addEventListener('focus', () => art.warm(kind));
    btn.addEventListener('click', async () => {
      const my = ++turn;
      const nick = nextViewer(root as HTMLElement);
      root.style.setProperty('--tone', btn.dataset.tone!);
      chat.textContent = `${nick}: ${btn.dataset.event}`;
      move(chat, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 200, 'steps(4)');
      art.warm(kind);
      packet.getAnimations().forEach((a) => a.cancel());
      const [a, b, c] = stops.map(centre);
      await move(packet, [{ opacity: 1, transform: a }, { opacity: 1, transform: b, offset: 0.45 }, { opacity: 1, transform: b, offset: 0.55 }, { opacity: 1, transform: c }], 1100, 'linear')?.finished.catch(() => {});
      if (my !== turn) return;
      const { img } = await art.take(kind);
      if (my !== turn) return;
      const item = kind === 'chest' || kind === 'supply';
      const el = unit(img, 'one', item ? '' : nick, kind === 'big', kind === 'mob');
      units.replaceChildren(el);
      drop(el);
      say.textContent = btn.dataset.text!;
    });
  });
});
