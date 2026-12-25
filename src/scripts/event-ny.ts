// Новорічна сторінка: сніг, проба голосування, вітрина, порівняння островів, бар, музика, цукерки.
// Увесь зміст є в HTML, скрипт додає рух і дотик. Без reduced motion все міняється одразу.
import './snow';
const still = matchMedia('(prefers-reduced-motion: reduce)');
const one = <T extends Element = HTMLElement>(r: ParentNode, s: string) => r.querySelector<T>(s)!;
const all = <T extends Element = HTMLElement>(r: ParentNode, s: string) => [...r.querySelectorAll<T>(s)];
const move = (el: Element, k: Keyframe[], ms: number, easing = 'steps(8)', fill: FillMode = 'none') => (still.matches ? undefined : el.animate(k, { duration: ms, easing, fill }));

// ---------------------------------------------------------------- календар: сьогодні за Києвом
all(document, '[data-calendar]').forEach((cal) => {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Kyiv' }).format(new Date());
  const td = cal.querySelector(`[data-day="${day}"]`);
  td?.classList.add('today');
  td?.setAttribute('aria-current', 'date');
});

// ---------------------------------------------------------------- проба голосування
interface S { n: string; l: string; i: string; t: string }
all(document, '[data-duel]').forEach((root) => {
  const pairs: { n: string; s: [S, S] }[] = JSON.parse(root.dataset.pairs!);
  const cards = all(root, '[data-card]'), picks = all<HTMLButtonElement>(root, '[data-pick]'), slots = all(root, '[data-slot]'), pips = all(root, '.pips i');
  const play = one(root, '[data-play]'), end = one(root, '[data-end-panel]'), gun = one(root, '[data-gun]'), num = one(root, '[data-n]');
  let at = 0, busy = false;
  const preload = (i: number) => pairs[i]?.s.forEach((s) => (new Image().src = s.i));
  const show = () => {
    const p = pairs[at];
    gun.textContent = p.n;
    num.textContent = String(at + 1);
    pips.forEach((e, i) => (e.className = i < at ? 'ok' : i === at ? 'cur' : ''));
    cards.forEach((c, i) => {
      const img = one<HTMLImageElement>(c, 'img');
      img.removeAttribute('srcset');
      img.src = p.s[i].i;
      img.alt = `${p.n}, скін «${p.s[i].n}»`;
      one(c, '[data-name]').textContent = p.s[i].n;
      one(c, '[data-look]').textContent = p.s[i].l;
      one(picks[i], '[data-label]').textContent = p.s[i].n;
    });
    preload(at + 1);
  };
  const choose = async (side: number, from = 0) => {
    if (busy || at >= pairs.length) return;
    busy = true;
    const dir = side ? 1 : -1, win = cards[side], lose = cards[1 - side];
    const slot = slots[at], s = pairs[at].s[side];
    const thumb = document.createElement('img');
    thumb.src = s.t;
    thumb.alt = `${pairs[at].n}: ${s.n}`;
    slot.replaceChildren(thumb);
    slot.title = `${pairs[at].n}: ${s.n}`;
    if (!still.matches) {
      const a = win.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const low = b.top > innerHeight - 20; // полиця за краєм екрана: картка летить просто вниз
      const dx = low ? 0 : b.left + b.width / 2 - a.left - a.width / 2, dy = low ? innerHeight - a.top : b.top + b.height / 2 - a.top - a.height / 2;
      const x = [
        move(lose, [{ transform: 'none', opacity: 1 }, { transform: `translate(${-dir * 130}%, 40px) rotate(${-dir * 26}deg)`, opacity: 0 }], 380, 'cubic-bezier(.5,0,.8,.5)', 'forwards'),
        move(win, [{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.35 }, { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0.5 }], 520, 'cubic-bezier(.4,0,.6,1)', 'forwards'),
      ];
      await Promise.all(x.map((k) => k?.finished.catch(() => {})));
      x.forEach((k) => k?.cancel());
      move(thumb, [{ transform: 'scale(1.5)' }, { transform: 'none' }], 200, 'steps(4)');
    }
    cards.forEach((c) => (c.style.transform = ''));
    at++;
    if (at < pairs.length) {
      show();
      cards.forEach((c, i) => move(c, [{ transform: `translateY(-26px) rotate(${i ? 3 : -3}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 260, 'steps(6)'));
    } else {
      pips.forEach((e) => (e.className = 'ok'));
      play.hidden = true;
      end.hidden = false;
      end.focus({ preventScroll: true });
      move(end, [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
    }
    busy = false;
  };
  picks.forEach((b, i) => b.addEventListener('click', () => void choose(i)));
  cards.forEach((c, i) => {
    let x0 = 0, dx = 0, on = false;
    c.addEventListener('pointerdown', (e) => {
      if (busy) return;
      on = true;
      x0 = e.clientX;
      dx = 0;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!on) return;
      dx = e.clientX - x0;
      c.style.transform = `translateX(${dx}px) rotate(${dx / 26}deg)`;
    });
    const up = (go: boolean) => {
      if (!on) return;
      on = false;
      // картку тягнуть назовні або просто торкаються: це вибір саме її
      if (go && (Math.abs(dx) > 70 || Math.abs(dx) < 5)) void choose(i, dx);
      else c.style.transform = '';
    };
    c.addEventListener('pointerup', () => up(true));
    c.addEventListener('pointercancel', () => up(false));
  });
  let near = false;
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && at === 0) preload(1);
  }, { threshold: 0.6 }).observe(one(root, '.table'));
  addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (!near || play.hidden || e.altKey || e.ctrlKey || e.metaKey || t.closest('input, canvas, [data-view]')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      void choose(e.key === 'ArrowRight' ? 1 : 0);
    }
  });
  one(root, '[data-again]').addEventListener('click', () => {
    if (busy) return;
    at = 0;
    slots.forEach((s, i) => ((s.innerHTML = `<span class="sr-only">${pairs[i].n}: ще не вибрано</span>`), (s.title = pairs[i].n)));
    end.hidden = true;
    play.hidden = false;
    show();
  });
});

// ---------------------------------------------------------------- вітрина
all(document, '[data-skins]').forEach((root) => {
  const stage = one(root, '[data-stage]'), stillImg = one<HTMLImageElement>(stage, '[data-still]'), cv = one<HTMLCanvasElement>(stage, '[data-gl]');
  const tGun = one(stage, '[data-t-gun]'), tSkin = one(stage, '[data-t-skin]');
  const seg = all<HTMLButtonElement>(stage, '[data-v]');
  const items = all(root, '[data-pair]');
  let gun = stage.dataset.gun!, skin = stage.dataset.skin!, draw: ((g: string, s: string) => Promise<void>) | null = null;
  const sideOf = (g: string) => all<HTMLButtonElement>(items.find((i) => i.dataset.pair === g)!, '[data-show]');
  const set = async () => {
    const pair = sideOf(gun);
    const idx = pair.findIndex((b) => b.dataset.show === skin);
    tGun.textContent = items.find((i) => i.dataset.pair === gun)!.dataset.name!;
    tSkin.textContent = idx < 0 ? 'Стандартний вигляд' : pair[idx].dataset.skinName!;
    seg.forEach((b, i) => {
      if (i) b.textContent = pair[i - 1].dataset.skinName!;
      b.setAttribute('aria-pressed', String(i === idx + 1));
    });
    all(root, '[data-show].shown').forEach((b) => b.classList.remove('shown'));
    pair[idx]?.classList.add('shown');
    try {
      if (!draw) throw 0;
      await draw(gun, skin);
      if (cv.hidden) {
        cv.hidden = false;
        stillImg.hidden = true;
        await draw(gun, skin);
      }
    } catch {
      // без WebGL лишається звичайна картинка вибраного скіна
      const src = pair[Math.max(idx, 0)].querySelector('img')!;
      stillImg.srcset = src.srcset;
      stillImg.src = src.src;
      stillImg.hidden = false;
      cv.hidden = true;
    }
  };
  items.forEach((li) =>
    all<HTMLButtonElement>(li, '[data-show]').forEach((b) =>
      b.addEventListener('click', () => {
        gun = li.dataset.pair!;
        skin = b.dataset.show!;
        void set();
      }),
    ),
  );
  seg.forEach((b, i) =>
    b.addEventListener('click', () => {
      skin = i ? sideOf(gun)[i - 1].dataset.show! : 'std';
      void set();
    }),
  );
  // гортаєш список, і вітрина сама показує пару навпроти
  let pinned = 0;
  root.addEventListener('click', () => (pinned = scrollY));
  let timer = 0;
  const follow = new IntersectionObserver((es) => {
    const hit = es.find((e) => e.isIntersecting);
    if (!hit || !draw || Math.abs(scrollY - pinned) < 260) return;
    const li = hit.target as HTMLElement;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (li.dataset.pair === gun) return;
      gun = li.dataset.pair!;
      skin = (li.querySelector<HTMLElement>('.won [data-show]') ?? one(li, '[data-show]')).dataset.show!;
      void set();
    }, 140);
  }, { rootMargin: '-42% 0px -56% 0px' });
  items.forEach((li) => follow.observe(li));
  const filters = all<HTMLButtonElement>(root, '[data-c]');
  filters.forEach((b) =>
    b.addEventListener('click', () => {
      filters.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      items.forEach((li) => (li.hidden = b.dataset.c !== 'all' && li.dataset.cls !== b.dataset.c));
      const first = items.find((li) => !li.hidden)!;
      gun = first.dataset.pair!;
      skin = (first.querySelector<HTMLElement>('.won [data-show]') ?? one(first, '[data-show]')).dataset.show!;
      void set();
    }),
  );
  // 3D вантажиться, лише коли вітрина близько
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const { viewer } = await import('./gun3d');
    draw = viewer(cv, '/events/skins3d');
    if (draw) void set();
  }, { rootMargin: '300px' });
  io.observe(stage);
  sideOf(gun)[0].classList.add('shown');
});

// ---------------------------------------------------------------- два острови
all(document, '[data-compare]').forEach((root) => {
  const input = one<HTMLInputElement>(root, 'input');
  let touched = false;
  const cut = (v: number) => root.style.setProperty('--cut', `${v}%`);
  input.addEventListener('input', () => {
    touched = true;
    cut(Number(input.value));
  });
  if (still.matches) return;
  // сніг сам накриває острів, коли той з'являється на екрані
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const run = (t: number) => {
      if (touched) return;
      const k = Math.min(1, (t - t0) / 1800), v = 4 + 64 * (1 - (1 - k) ** 3);
      cut(v);
      input.value = String(Math.round(v));
      if (k < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }, { threshold: 0.55 });
  io.observe(root);
});

// ---------------------------------------------------------------- бар
all(document, '[data-bar]').forEach((root) => {
  type Spot = Record<string, [number, number, number]>;
  const spots: Spot[] = JSON.parse(root.dataset.spots!);
  const nights: { src: string; srcset: string }[] = JSON.parse(root.dataset.nights!);
  const img = one<HTMLImageElement>(root, '[data-img]'), room = one(root, '[data-room]'), view = one(root, '[data-view]'), say = one(root, '[data-say]');
  const urls = [{ src: img.src, srcset: img.srcset }, ...nights];
  const pins = all<HTMLButtonElement>(root, '[data-who]'), people = all(root, '[data-person]');
  let night = 0, who = '';
  const talk = (id: string, glide = true) => {
    who = id;
    const [x, y] = spots[night][id];
    pins.forEach((p) => p.classList.toggle('on', p.dataset.who === id));
    people.forEach((p) => p.classList.toggle('on', p.dataset.person === id));
    say.textContent = people.find((p) => p.dataset.person === id)!.dataset.line!;
    say.style.left = `${Math.max(13, Math.min(87, x))}%`;
    say.style.top = `${y}%`;
    say.hidden = false;
    move(say, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 200, 'steps(5)');
    if (glide && view.scrollWidth > view.clientWidth) view.scrollTo({ left: (x / 100) * room.clientWidth - view.clientWidth / 2, behavior: still.matches ? 'instant' : 'smooth' });
  };
  pins.forEach((p) => p.addEventListener('click', () => talk(p.dataset.who!)));
  one(root, '[data-next]').addEventListener('click', async () => {
    const to = (night + 1) % urls.length;
    const next = new Image();
    next.sizes = img.sizes;
    next.srcset = urls[to].srcset;
    next.src = urls[to].src;
    await next.decode().catch(() => {});
    night = to;
    // блимнуло світло, і всі вже на інших місцях
    await move(img, [{ filter: 'brightness(1)' }, { filter: 'brightness(.12)' }], 180, 'steps(3)')?.finished.catch(() => {});
    img.srcset = next.srcset;
    img.src = next.src;
    pins.forEach((p) => {
      const [x, y, b] = spots[night][p.dataset.who!];
      Object.assign(p.style, { left: `${x}%`, top: `${y}%`, height: `${b - y}%` });
    });
    move(img, [{ filter: 'brightness(.12)' }, { filter: 'brightness(1.25)', offset: 0.6 }, { filter: 'brightness(1)' }], 320, 'steps(6)');
    const guests = ['hunter', 'medic', 'demolition', 'scout'];
    talk(who && who !== 'barman' ? who : guests[night], false);
  });
  // перший гість озивається сам, коли бар на екрані
  const hello = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    hello.disconnect();
    if (!who) talk('scout', false);
  }, { threshold: 0.7 });
  hello.observe(view);
  // на вузькому екрані сцена починається з бармена
  if (view.scrollWidth > view.clientWidth) view.scrollLeft = (spots[0].barman[0] / 100) * room.clientWidth - view.clientWidth / 2;
});

// ---------------------------------------------------------------- музика
all(document, '[data-music]').forEach((root) => {
  const box = one(root, '[data-box]'), put = one<HTMLButtonElement>(root, '[data-put]'), state = one(root, '[data-state]');
  const rows = all(root, '[data-track]');
  const audio = new Audio();
  audio.preload = 'none';
  let cur: HTMLElement | null = null, own = false, raf = 0;
  const VOL = 0.8;
  const words = () => {
    const name = cur && !audio.paused ? one(cur, 'h3').textContent : '';
    state.textContent = own ? (name ? `Грає твоя платівка, «${name}» стих` : 'Грає твоя платівка, новорічна музика мовчить') : name ? `Тихо грає «${name}»` : 'На острові тихо грає новорічна музика';
  };
  const sync = () => {
    rows.forEach((r) => {
      const on = r === cur && !audio.paused;
      const b = one(r, '[data-play]');
      b.setAttribute('aria-pressed', String(on));
      if (r !== cur) one(r, '[data-fill]').style.setProperty('--p', '0%');
    });
    words();
  };
  const tick = () => {
    if (cur && audio.duration) one(cur, '[data-fill]').style.setProperty('--p', `${(audio.currentTime / audio.duration) * 100}%`);
    raf = audio.paused ? 0 : requestAnimationFrame(tick);
  };
  const fade = (to: number) => {
    const from = audio.volume, t0 = performance.now();
    const f = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      audio.muted = to === 0 && k === 1; // iOS не міняє volume, тож приглушуємо
      if (k < 1) requestAnimationFrame(f);
    };
    audio.muted = false;
    requestAnimationFrame(f);
  };
  rows.forEach((r) =>
    one(r, '[data-play]').addEventListener('click', () => {
      if (cur === r && !audio.paused) return audio.pause();
      if (cur !== r) {
        cur = r;
        audio.src = `/events/music/${r.dataset.track}.m4a`;
      }
      if (own) (own = false), box.classList.remove('own'), put.setAttribute('aria-pressed', 'false'), (put.textContent = 'Покласти свою платівку');
      audio.muted = false;
      audio.volume = VOL;
      audio.play().catch(() => (state.textContent = 'Не вдалося ввімкнути звук'));
    }),
  );
  for (const e of ['play', 'pause', 'ended']) audio.addEventListener(e, sync);
  audio.addEventListener('play', () => raf || tick());
  audio.addEventListener('ended', () => cur && one(cur, '[data-fill]').style.setProperty('--p', '0%'));
  put.addEventListener('click', () => {
    own = !own;
    box.classList.toggle('own', own);
    put.setAttribute('aria-pressed', String(own));
    put.textContent = own ? 'Забрати платівку' : 'Покласти свою платівку';
    fade(own ? 0 : VOL);
    words();
  });
});

// ---------------------------------------------------------------- цукерки
all(document, '[data-moroz]').forEach((root) => {
  const sweets = all(root, '[data-candy]');
  all<HTMLButtonElement>(root, '[data-mob]').forEach((b) =>
    b.addEventListener('click', async () => {
      const to = sweets[Math.floor(Math.random() * sweets.length)];
      const src = one<HTMLImageElement>(to, 'img'), num = one(to, '[data-count]');
      const add = () => (num.textContent = String(Number(num.textContent) + 1));
      move(b, [{ transform: 'none' }, { transform: 'translateY(6px) scaleY(.94)' }, { transform: 'none' }], 220, 'steps(4)');
      if (still.matches) return add();
      const a = b.getBoundingClientRect(), c = num.getBoundingClientRect();
      const fly = src.cloneNode() as HTMLImageElement;
      fly.alt = '';
      Object.assign(fly.style, { position: 'fixed', left: `${a.left + a.width / 2 - 20}px`, top: `${a.top + a.height / 3}px`, width: '40px', height: 'auto', zIndex: '40', pointerEvents: 'none' });
      document.body.append(fly);
      const dx = c.left + c.width / 2 - a.left - a.width / 2, dy = c.top - a.top - a.height / 3;
      await fly
        .animate([{ transform: 'scale(.4)' }, { transform: `translate(${dx * 0.4}px, ${Math.min(dy, 0) * 0.5 - 90}px) scale(1.2) rotate(40deg)`, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.6) rotate(10deg)` }], { duration: 650, easing: 'ease-in' })
        .finished.catch(() => {});
      fly.remove();
      add();
      move(num, [{ transform: 'scale(1.4)' }, { transform: 'none' }], 200, 'steps(4)');
    }),
  );
});
export {};
