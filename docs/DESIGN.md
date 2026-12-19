# Domerun: як зробити сайт

Практичний документ для агента, який верстає сайт. Написаний 2026-12-16. Вимоги власника: `website/BRIEF.md`,
референси: `website/references/`. Напрямок: **«Піксельний купол»** + з «Тактичного HUD» екран вибору зброї,
patch notes «було → стало» і події з таймером.

Позначки в тексті: **[перевірено]** = запущено на цій машині 2026-12-16; решта = рішення або дані з документації.

---

## 0. Головне за хвилину

1. **Astro 7.5.2, статичний вивід, без адаптера, без React, без Tailwind.** Звичайний CSS із токенами.
2. **Анімації: CSS scroll-driven + CSS transitions + ~3 КБ свого JS.** GSAP, Lenis, Motion, WebGL на старті не брати.
3. **Пастка Astro 7:** Lightning CSS згортає `animation` + `animation-timeline` у невалідний shorthand, і scroll-анімації
   мовчки зникають у продакшн-збірці. Писати тільки лонгхендами (розділ 2.2). **[перевірено]**
4. **Pixelify Sans і Tiny5 не брати:** у першого немає великих П, О, І, другий нечитабельний (5 пікселів у висоту літери).
   Заголовки: **Tektur 700** (вибір власника, розділ 4.2),
   текст: **Onest**, цифри: **JetBrains Mono**. **[перевірено]**
5. **Ілюстрації: Codex** (36–90 с на картинку). **Стволи: не Codex** (модерація блокує зброю), а рендер справжніх
   3D-моделей гри скриптом із розділу 3.6: 13 прозорих PNG за ~20 с. **[перевірено]**
6. **Увесь текст сторінки є в HTML без JS.** Анімація ніколи не ховає контент, якщо скрипт або фіча не спрацювали.
7. **Нічого вигаданого:** ні онлайну, ні відгуків, ні нагород, ні подій, яких немає. Числа гри беруться з
   `plugin/src/main/resources/balance/*.json`.

---

## 1. Що таке хороший ігровий сайт у 2026

З референсів і оглядів трендів:

- **Один сильний перший екран**: великий арт або сцена, назва, одне речення що це, одна головна кнопка
  (Hytale `live/02`, PoE2 `live/13`). Для сервера друга дія: адреса з кнопкою копіювання (Wynncraft `live/05`, BERRY MC `portfolio/03`).
- **Скрол як розповідь, але без захоплення скролу.** Секція «як проходить ран» веде по кроках через `position: sticky`.
  Scroll-hijacking, декоративні прелоадери, важке hero-відео і fade-in на кожному абзаці вже читаються як застарілі.
- **UI сайту = UI гри.** Екран вибору зброї, слоти інвентаря, серця, смуги HP. Це те, що відрізняє ігровий сайт від
  SaaS-лендингу з темною темою.
- **Показувати справжнє**: моделі зброї з гри, числа з балансу, зміни з реальних патчів. Для маленької гри це
  переконує сильніше за кінематографічний рендер.
- **Ритм секцій різний**: повноекранна → щільна → повноекранна. Шість секцій «заголовок + три картки» поспіль виглядають як шаблон.
- **Motion-бюджет**: 1 фірмова анімація на сторінку (у нас левітація й паралакс острова), 2–3 середні, решта мікро.

---

## 2. Анімації

### 2.1. Що брати

| Техніка | Коли | Ціна | Підтримка | Мобільний | Рішення |
|---|---|---|---|---|---|
| CSS transitions / keyframes | hover, натискання, левітація острова | майже нуль, якщо лише `transform`/`opacity`/`translate` | усі | так | **брати** |
| CSS scroll-driven (`view()`, `scroll()`) | появи, паралакс, прогрес-бар, sticky-історія | 0 КБ JS, на compositor для transform/opacity | Chrome/Edge 115+, Safari 26+, Firefox 159+ (27.10.2026) | так, амплітуду вдвічі менше | **брати, основний інструмент**, за `@supports` |
| Cross-document View Transitions | перехід список → сторінка оновлення | 0 КБ JS | Chrome/Edge 126+, Safari 18.2+, Firefox: повна з 162, раніше часткова | так | **брати**, progressive enhancement |
| Astro `<ClientRouter />` | якщо треба зберегти стан між сторінками (музика, відео) | JS-роутер, скрипти треба переініціалізувати на `astro:page-load` | усі (є fallback) | так | **не брати зараз**, стану немає |
| GSAP 3.15 + ScrollTrigger | складний таймлайн із десятків елементів, pin зі scrub | ~45 КБ gzip, робота на main thread. Безкоштовний, з усіма плагінами | усі | pin на iOS капризний | лише якщо CSS реально не вистачає, і лише `import()` у видимій секції |
| Lenis 1.3.30 | «маслянистий» скрол | невеликий, але rAF щокадру і чужа фізика скролу | усі | на тачі за замовчуванням вимкнений | **не брати**: для контентного сайту користі мало |
| Motion 15 (`motion`) | spring-анімації, React-острови | кілька–десятки КБ | усі | так | **не брати**: React немає, CSS покриває |
| Партикли на canvas | сніг/листя/пісок у секції біомів, іскри в hero | CPU пропорційно кількості; ≤40 частинок це копійки | усі | ≤15 частинок або вимкнути | **брати, свій код ~2 КБ**, пауза поза екраном |
| WebGL / three.js | 3D-острів, який крутиться | 150+ КБ, GPU, батарея, ризик для LCP і INP | майже всі | слабкі телефони гріються | **не брати.** Шари PNG + паралакс дають 90% враження |
| Hero-відео | коли буде справжній запис геймплею | 2–8 МБ | усі | лише постер | пізніше; `preload="none"`, постер = LCP-картинка |

### 2.2. Scroll-driven: обов'язкова форма запису

Astro 7 мініфікує CSS через Lightning CSS. Цей звичний код:

```css
/* ЛАМАЄТЬСЯ в `astro build` */
.reveal { animation: rise linear both; animation-timeline: view(); }
```

у збірці стає `animation:linear both rise view()`. Chrome вважає це невалідним: `animation-name: none`. У `astro dev`
при цьому все працює, тому помилку легко пропустити. **[перевірено: Astro 7.5.2 + headless Chrome]**

Правильно, лонгхендами (ця форма переживає збірку без змін):

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal {
      animation-name: rise;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: view();
      animation-range: entry 0% entry 60%;
    }
  }
}
@keyframes rise {
  from { opacity: 0; translate: 0 24px; }
}
```

Правила:
- Базовий стан елемента = фінальний вигляд. `opacity: 0` існує тільки всередині keyframes, тобто без підтримки або з
  reduced motion усе просто видно.
- Жодного `animation:` shorthand у тому ж елементі, де є `animation-timeline`.
- Firefox хоче ненульову тривалість: якщо десь анімація не йде в Firefox, додати `animation-duration: 1ms`.
- **LCP-елемент (арт hero і H1) не анімувати з `opacity: 0`**: це відкладає LCP. Їм дозволені лише `translate`/`scale`.
- Після верстки перевіряти в `astro build && astro preview`, а не лише в dev.

### 2.3. Паралакс hero (без JS)

```css
.hero__layer { will-change: translate; }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    .hero__layer {
      animation-name: drift;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: scroll(root);
      animation-range: 0 100svh;
    }
  }
}
@keyframes drift { to { translate: 0 var(--depth, 60px); } }
/* sky: --depth: 160px; island: --depth: 70px; debris: --depth: -90px */
@media (max-width: 720px) { .hero__layer { --depth: 30px !important; } }
```

Левітація острова йде на **іншому елементі** (вкладений wrapper), інакше дві анімації б'ються за `translate`:

```css
@media (prefers-reduced-motion: no-preference) {
  .island-float { animation: float 7s ease-in-out infinite alternate; }
}
@keyframes float { to { translate: 0 -14px; } }
```

### 2.4. Прогрес рану (sticky + scroll)

```css
.run      { view-timeline-name: --run; view-timeline-axis: block; }
.run__hud { position: sticky; top: 96px; }
.run__bar { transform-origin: left; }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: --run) {
    .run__bar {
      animation-name: fill;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: --run;
      animation-range: contain 0% contain 100%;
    }
  }
}
@keyframes fill { from { scale: 0 1; } }
```

`position: sticky` не працює, якщо в предка `overflow: hidden`. Для обрізання брати `overflow: clip`.

### 2.5. View Transitions між сторінками (без ClientRouter)

```css
/* global.css */
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}
```

```astro
<!-- у списку і на сторінці оновлення однакове ім'я, унікальне в межах сторінки -->
<img style={`view-transition-name: update-${slug}`} ... />
```

### 2.6. Піксельні частинки

```ts
export function particles(canvas: HTMLCanvasElement, color: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d')!;
  const n = matchMedia('(max-width: 720px)').matches ? 12 : 36;
  const ps = Array.from({ length: n }, () => ({
    x: Math.random(), y: Math.random(), s: 3 + 3 * Math.round(Math.random()), v: 0.02 + Math.random() * 0.04,
  }));
  let raf = 0, last = 0;
  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05); last = t;
    const w = (canvas.width = canvas.clientWidth), h = (canvas.height = canvas.clientHeight);
    ctx.fillStyle = color;
    for (const p of ps) {
      p.y = (p.y + p.v * dt) % 1;
      ctx.fillRect(Math.round(p.x * w), Math.round(p.y * h), p.s, p.s);
    }
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(frame);
  }).observe(canvas);
}
```

### 2.7. Мікроанімації

- Кнопка: блокова фаска, на `:active` `translate: 0 3px` і тінь зникає (як натиснутий блок). 120 мс.
- Картка: `translate: 0 -4px` + рамка в акцентний колір. 180 мс. Тільки в `@media (hover: hover)`.
- Зміна ствола в арсеналі: рендер в'їжджає на 16px, смуги статів доростають за 300 мс (`scale`, не `width`).
- «Крокові» анімації (серця, іскри, курсор у терміналі): `animation-timing-function: steps(4)`. Саме `steps()` дає піксельне відчуття.
- Прожектор-смолоскип за курсором (референс `portfolio/05`): лише секція босів, лише `(hover: hover)`,
  `radial-gradient` із `--x`/`--y`, які ставить `pointermove` через rAF.

### 2.8. Reduced motion і мобільний: загальне правило

- Усе, що рухається саме або від скролу, лежить у `@media (prefers-reduced-motion: no-preference)`.
- Безкінечні анімації довші за 5 с зупиняються поза екраном або мають бути дуже слабкими. Нічого не блимає частіше 3 разів на секунду.
- Тестові ширини: 360, 390, 768, 1280, 1920. На 360 немає горизонтального скролу.
- Для повноекранних блоків `svh`, не `vh`.

---

## 3. Графіка через Codex

### 3.1. Що є на машині

- `codex-cli 0.163.0`, залогінений, у PATH (`%APPDATA%\npm\codex.cmd`). **[перевірено]**
- Скрипт: `C:\Users\popov\.claude\skills\genpixelart\scripts\codex_gen.py`. Одна картинка = одна сесія `codex exec`,
  PNG копіюється в `--out`, повторний запуск дає `_v2`, `_v3`, лог у `<out>\logs\<name>.log`.
- Python 3.12, Pillow 12.3 (WebP і AVIF увімкнені), numpy, scipy, ffmpeg. ImageMagick і `cwebp` немає, вони не потрібні.

### 3.2. Команди, які спрацювали

PowerShell, з кореня репозиторію:

```powershell
$gen = "$env:USERPROFILE\.claude\skills\genpixelart\scripts\codex_gen.py"
python -I $gen --find
python -I $gen --batch website\art\jobs.json -j 2 --out website\art\raw
```

`jobs.json` (UTF-8). Шляхи в `refs` відносні до поточної папки або абсолютні:

```json
{
  "boss-golem": {
    "prompt": "Use the attached image ONLY as a style reference ... BACKGROUND: fully transparent (PNG with a real alpha channel) ...",
    "refs": ["website/docs/probe/hero-island.png"]
  }
}
```

Скрипт сам додає преамбулу «use built-in image_gen, generate exactly ONE image». Свою не писати.
Не більше **2 генерацій одночасно** (`-j 2`): у власника 16 ГБ RAM і поруч працюють інші агенти.

### 3.3. Результати проб

| Проба | Реф | Час | Вихід | Оцінка |
|---|---|---|---|---|
| `probe/hero-island.png`, острів під куполом, «wide landscape 3:2» | немає | **36 с** | 1536×1024, RGB, 1.8 МБ | з першого разу придатна: композиція, порожнє місце зліва, палітра точна |
| `probe/boss-golem.png`, голем, «portrait 2:3», прозорий фон | hero | **87 с** | 1024×1536, **RGBA, справжня альфа** | стиль збігся з hero повністю; альфу треба почистити (3.7) |
| ствол (дробовик), прозорий фон | hero | 178 с, дві спроби | **немає картинки** | `moderation_blocked`, `safety_violations=[illicit]` |

Висновки:
- Розмір задається словами: `3:2` дає 1536×1024, `2:3` дає 1024×1536. Для квадрата писати `square 1:1`.
- Прозорий фон працює прямо промптом, магента-кей не потрібен. Але «непрозорі» пікселі приходять з альфою 250–254,
  а навколо лишається слабкий ореол. Завжди пропускати через `clean_alpha.py`.
- Read/переглядач може показувати прозору картинку з «димним» фоном. Оцінювати вирізання на суцільному кольорі.
- **Зброю в Codex не генерувати**, в тому числі персонажів зі стволом у руках і «зброю на столі». Фільтр не обходити
  перефразуванням: для зброї є кращий шлях (3.6).

### 3.4. Як тримати один стиль

1. **Style bible**: цей абзац вставляється на початок кожного промпту без змін.

   ```
   STYLE: premium stylized 3D voxel render for an original dungeon game, chunky cubic blocks, soft global illumination,
   crisp bevels, deep indigo-violet night palette (#14111F background, #221C38 shadows), portal purple glow #7457A3,
   emerald rim light #2DF4B6, small warm gold accents #FAC324. Clean readable silhouette, large shapes.
   ```

2. **Один майстер-реф** `hero-island.png` іде в `refs` кожної наступної генерації, з фразою
   `Use the attached image ONLY as a style reference (voxel block size, material, lighting, palette). Do not repeat the island or the dome.`
3. **Не ланцюжити рефи** (результат 1 → реф для 2 → реф для 3): стиль дрейфує. Реф завжди майстер.
4. **Якщо предмет існує в грі, другим рефом дати його рендер.** Наприклад Голем у грі сірий, з мохом і **помаранчевими**
   очима та руною: `tools/assets/preview/golem_model.png`. Пробний голем вийшов із смарагдовими очима, бо цього рефа не було.
5. **Без тексту в картинках.** Кожен промпт закінчується:
   `CONSTRAINTS: no text, no letters, no logos, no watermark, no UI, no frame, no border, no Minecraft characters or mobs.`
6. Кожну картинку відкрити й подивитись до того, як класти на сайт. Шукати: зайві об'єкти, псевдотекст, обрізані краї,
   персонажів, схожих на Стіва, кріпера, ендермена.

### 3.5. Шаблони промптів

Скрізь `{STYLE}` = абзац із 3.4.1, `{REF}` = фраза з 3.4.2, `{END}` = рядок CONSTRAINTS з 3.4.5.

**Hero (LCP, один кадр):**
```
Key art for a game website. {STYLE} SUBJECT: one floating voxel island in the night sky under a large transparent glass dome;
a stone temple with three arched portals (left one glowing emerald, two dark), blocky trees, a mine entrance with rails, lanterns.
COMPOSITION: wide landscape 3:2, island in the right 55%, left 40% is calm dark empty sky reserved for a headline, camera slightly above. {END}
```

**Шари для паралаксу** (три окремі генерації, той самий реф):
```
sky:    {REF} {STYLE} Only the background: night sky with sparse square stars and soft violet voxel clouds along the bottom third.
        No island, no objects. Opaque, wide landscape 3:2. {END}
island: {REF} {STYLE} Only the floating island with the temple, without dome, without sky, without clouds. Centered, fully inside the frame
        with 8% margin, 3:2. BACKGROUND: fully transparent (PNG with a real alpha channel), no glow outside the object. {END}
debris: {REF} {STYLE} Only 9 small floating stone and grass cubes of different sizes scattered near the edges of the frame, the center is empty.
        3:2. BACKGROUND: fully transparent (PNG with a real alpha channel). {END}
```
Купол поверх острова дешевше зробити в SVG/CSS (коло з градієнтною обводкою і блиском), ніж вирізати напівпрозоре скло.

**Прозорий об'єкт (загальний):**
```
{REF} {STYLE} SUBJECT: <один предмет, 1-2 речення>. View: three-quarter front. COMPOSITION: single object centered, fills 80% of the frame, square 1:1.
BACKGROUND: fully transparent (PNG with a real alpha channel), no floor, no cast shadow, no particles. {END}
```

**Бос** (саме цей дав `boss-golem.png`; додати другий реф з моделлю гри):
```
{REF} The second image shows the real in-game model: keep its silhouette, stone color, moss and orange glowing eyes and chest rune. {STYLE}
SUBJECT: huge voxel stone golem guardian, mossy stone blocks, broad shoulders, heavy fists. View: full body, three-quarter front,
slightly low camera angle, menacing idle pose. COMPOSITION: single character centered, fully inside the frame with a small margin, portrait 2:3.
BACKGROUND: fully transparent (PNG with a real alpha channel), no floor, no cast shadow, no particles. {END}
```

**Фон біому** (4 штуки, міняється тільки середина):
```
{REF} {STYLE} SUBJECT: interior of a huge voxel dungeon chamber, <jungle: vines, giant leaves, mossy ruins, green light #7BD65A |
desert: sandstone terraces, a lava crack, dust, amber light #F2A65A | winter: snow-covered stone, ice pillars, falling snow, ice-blue light #8FD8FF |
forest: dark pines, shallow water pools, fireflies, teal-green light #4FC98B>, multiple floor levels visible.
COMPOSITION: wide landscape 3:2, deep perspective, lower third darker for text overlay, no characters. Opaque. {END}
```

**Зброя:** не Codex. Див. 3.6. Для фону під стволом:
```
{REF} {STYLE} SUBJECT: an empty voxel display pedestal made of dark indigo stone with a thin emerald light strip, nothing on it.
COMPOSITION: front view, centered low in the frame, wide landscape 3:2, dark empty space above. Opaque. {END}
```

**Іконки** (по одній на генерацію, не листом):
```
{REF} {STYLE} SUBJECT: a single game icon of <a miner's pickaxe stuck in an ore block | a market stall crate with gold coins | a rolled quest scroll with a wax seal |
a full red voxel heart>. View: isometric. COMPOSITION: centered, fills 75%, square 1:1, must read clearly at 64 px.
BACKGROUND: fully transparent (PNG with a real alpha channel). {END}
```

**OG-картинка** (фон; назву накладати кодом, бо кирилиця в генераторі ненадійна):
```
{REF} {STYLE} SUBJECT: the floating voxel island under a glass dome at night, emerald portal glowing.
COMPOSITION: wide landscape, safe for a 1200x630 crop from the center, island on the right, left half dark and empty for a title. Opaque. {END}
```

### 3.6. Стволи: рендер справжніх моделей гри

Джерело форм: затверджені моделі всіх 13 стволів у `website/art/guns-models/` (`new_<id>.json` + `atlas_new.png`, копія з
`D:\Mine\preview\mobs\wmodels` і `wtex`, 2026-12-16; на момент копії в `resourcepack/` ще не змерджені). Знімає їх чистий
Python-рендерер гри (`tools/assets/render3d.py`) з прозорим фоном (два рендери, на чорному і на білому, різниця дає альфу),
ракурс GUI гри `[18, 34, 0]`, ортографія. 1–3 с на ствол. **[перевірено на всіх 13]**

`website/scripts/render_guns.py`:

```python
# Рендер 3D-моделей стволів гри в прозорі PNG для сайту. Для збірки сайту не потрібен.
# python -I website/scripts/render_guns.py <корінь репозиторію гри> <вихідна тека> [тека з моделями]
# Тека з моделями (типово website/art/guns-models): new_<id>.json + atlas_new.png.
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
src = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else Path(__file__).resolve().parents[1] / "art" / "guns-models"
out.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / "tools" / "assets"))
import render3d as r3  # noqa: E402

pack = r3.Pack()
pack._tex["skydungeons:item/gun/atlas"] = np.array(Image.open(src / "atlas_new.png").convert("RGBA"))
W, H = 1800, 1100
ids = "glock17 beretta_m9 revolver deagle ak47 m4a1 scar_h remington870 spas12 aa12 rpg7 m32 minigun".split()
for wid in ids:
    mid = f"site:new_{wid}"
    model = json.loads((src / f"new_{wid}.json").read_text(encoding="utf-8"))
    pack._models[mid] = model
    # Ракурс як у GUI гри; 1/_fit повертає спільний масштаб для всіх стволів.
    disp = {"rotation": [18, 34, 0], "translation": [0, 0, 0], "scale": [1.0 / model["_fit"]] * 3}
    faces = r3.transform_faces(r3.model_faces(pack, mid), disp, False)
    cam = r3.Camera(eye=np.array([0.0, 0.0, 3.0]), ortho_scale=26 * 16.0)
    k = np.asarray(r3.render(faces, cam, W, H, bg=(0, 0, 0), ss=2)).astype(np.float32)
    w = np.asarray(r3.render(faces, cam, W, H, bg=(255, 255, 255), ss=2)).astype(np.float32)
    a = np.clip(1 - (w - k).mean(axis=2) / 255, 0, 1)
    rgb = np.clip(k / np.maximum(a, 1e-3)[..., None], 0, 255)
    im = Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), "RGBA")
    box = im.getchannel("A").getbbox()
    if box[0] == 0 or box[1] == 0 or box[2] == W or box[3] == H:
        sys.exit(f"{wid}: ствол не вмістився в кадр {W}x{H}, {box}")
    im = im.crop(box)
    im.save(out / f"{wid}.png")
    print(wid, im.size)
```

```powershell
python -I -B website\scripts\render_guns.py . website\src\assets\guns
```

Виходять кадри від 504×442 (Glock) до 1498×543 (RPG-7) у **спільному масштабі** (`1/_fit` з JSON моделі): відносні розміри
стволів справжні. Звірка з прев'ю моделей: `shots/guns-new.png`; попередні рендери: `website/art/guns-old/`.
Темні стволи на `#14111F` треба ставити на світліший п'єдестал або з `filter: drop-shadow(0 0 24px rgb(116 87 163 / .7))`.

### 3.7. Обробка

**Чистка альфи після Codex.** `website/scripts/clean_alpha.py`:

```python
# python -I website/scripts/clean_alpha.py <in.png> <out.png>
import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).copy()
al = np.clip((a[..., 3].astype(np.float32) - 32) * 255 / (240 - 32), 0, 255)
a[..., 3] = al.round().astype(np.uint8)
a[a[..., 3] == 0, :3] = 0
im = Image.fromarray(a, "RGBA")
im.crop(im.getchannel("A").getbbox()).save(sys.argv[2])
```

На пробному големі: до чистки 0% повністю непрозорих пікселів і 63% напівпрозорих, після 66.8% і 0.9%. **[перевірено]**

Якщо модель колись не дасть альфу: згенерувати на суцільній мадженті `#FF00FF` і вирізати функцією `key_magenta` з
`~/.claude/skills/genpixelart/scripts/keying.py`.

**Апскейл і піксельність.**
- Воксельні рендери Codex це звичайні картинки: зменшувати Lanczos (типово в sharp), `image-rendering` не чіпати.
- **Не розтягувати** понад 1536 px і не ставити ІІ-апскейлери. Якщо треба full-bleed на 2560, краї закрити градієнтом у `--bg`.
- Справжній піксель-арт (GUI-іконки гри, текстури 16×16 з `resourcepack/`) масштабувати **лише в ціле число разів**
  (`Image.NEAREST`, ×4, ×8) і показувати з `image-rendering: pixelated`.
- Скілл `genpixelart` (конвертація в піксель-арт) для сайту не потрібен.

**Формати і `astro:assets`.** Вихідники PNG кладуться в `website/src/assets/` (не в `public/`), WebP/AVIF робить збірка:

```astro
---
import { Picture } from 'astro:assets';
import hero from '../assets/hero.png';
---
<Picture src={hero} alt="Воксельний острів гравця під скляним куполом" formats={['avif', 'webp']} fallbackFormat="webp"
  widths={[640, 1024, 1536]} sizes="(max-width: 720px) 100vw, 60vw" quality={60} priority />
```

`priority` лише на hero. Решта лишається lazy за замовчуванням.

Виміряна вага пробного hero (PNG 1836 КБ) **[перевірено]**:

| Ширина | WebP (Pillow q78) | AVIF (Pillow q55) |
|---|---|---|
| 640 | 25 КБ | 18 КБ |
| 1024 | 50 КБ | 37 КБ |
| 1536 | 90 КБ | 67 КБ |

У sharp число `quality` для AVIF і WebP означає різне: при `quality={60}` Astro дав WebP 70 КБ і AVIF 84 КБ на 1536.
Подивитись на розміри в лозі збірки; якщо AVIF важчий, знизити його якість або лишити `formats={['webp']}`.

### 3.8. Бюджети ваги (головна)

| Що | Ліміт |
|---|---|
| Hero-картинка, мобільний / десктоп | 60 КБ / 150 КБ |
| Усі шари hero разом | 300 КБ |
| Фон біому, одна штука | 90 КБ |
| Рендер ствола | 40 КБ |
| Арт боса | 140 КБ |
| Шрифти разом (woff2, latin + cyrillic) | 120 КБ |
| JS | 30 КБ gzip |
| CSS | 40 КБ gzip |
| Перший екран разом | 450 КБ |
| Уся сторінка після повного скролу | 1.8 МБ |
| OG-картинка (JPG 1200×630) | 250 КБ |

### 3.9. Шари

```
z 0  sky          opaque, object-fit: cover, --depth 160px
z 1  dome glow    CSS radial-gradient, без картинки
z 2  island       прозорий PNG, wrapper з float, --depth 70px   <- LCP
z 3  dome glass   inline SVG, pointer-events: none
z 4  debris       прозорий PNG, --depth -90px, ховати на <720px
z 5  vignette     CSS linear-gradient у --bg знизу
z 6  текст і CTA
```

Старт простіший: **один кадр hero + float + vignette**. Розкладати на шари лише коли генерація шарів справді зійшлась
(окремі шари ще не пробували).

---

## 4. Правила дизайну

### 4.1. Токени

```css
:root {
  /* поверхні */
  --bg: #14111F;
  --panel: #221C38;
  --panel-2: #2E2649;
  --line: rgb(183 148 246 / .16);
  /* текст */
  --text: #F4F1FB;        /* 16.7:1 на bg */
  --text-2: #B9AFD3;      /*  9.0:1 */
  --text-3: #9A8FB8;      /*  6.2:1 на bg, 4.7:1 на panel-2: мінімум для тексту */
  /* акценти */
  --portal: #7457A3;      /* заливки, свічення, рамки. 3.2:1: НЕ для тексту */
  --portal-text: #B794F6; /*  7.6:1: фіолетовий текст і посилання */
  --emerald: #2DF4B6;     /* 13.0:1: головна дія, активний стан */
  --gold: #FAC324;        /* 11.4:1: монети, цифри, нагороди */
  --danger: #FF6B7A;      /*  6.8:1: nerf, серця */
  /* біоми: міняють --accent секції */
  --jungle: #7BD65A; --desert: #F2A65A; --winter: #8FD8FF; --forest: #4FC98B;

  /* відступи, крок 4 */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px; --s7: 48px; --s8: 64px; --s9: 96px; --s10: 144px;
  --section: clamp(72px, 10vw, 144px);
  --container: 1200px;
  --gutter: clamp(16px, 4vw, 32px);

  /* форма */
  --px: 4px;                /* «піксель» інтерфейсу: рамки, фаски, зрізи кутів */
  --radius: 0px;
  --bevel: inset 0 calc(-1 * var(--px)) 0 rgb(0 0 0 / .35), inset 0 var(--px) 0 rgb(255 255 255 / .08);

  /* рух */
  --t-fast: 120ms; --t-mid: 180ms; --t-slow: 320ms;
  --ease: cubic-bezier(.2, .8, .2, 1);
}
html { color-scheme: dark; }
```

Контраст у коментарях пораховано за формулою WCAG. На смарагді й золоті текст кнопки **темний** (`--bg`: 13.0 і 11.4),
на `--portal` текст світлий (5.2).

Співвідношення: ~80% темні поверхні, ~15% фіолетовий, ~5% смарагд + золото. Смарагд = «натисни сюди», золото = «цінне». Не міняти місцями.

### 4.2. Типографіка

| Роль | Шрифт | Кирилиця з і ї є ґ (великі й малі) |
|---|---|---|
| H1, H2, великі числа, лейбли слотів, кнопки мобільного меню | **[Tektur](https://github.com/hyvyys/Tektur) 700** (OFL): квадратне техно зі зрізаними кутами. Власник вибрав із `references/fonts.html`, варіант 2 | є повністю: і ї є ґ, `’` `ʼ` `'`, `№`, `→` **[перевірено по cmap і рендером, `docs/shots/tektur-*.jpg`]** |
| ~~власний піксельний / Monocraft~~ | прибрано | власник: заголовки нечитабельні |
| ~~Tiny5~~ | не брати | 5 пікселів у висоту великої літери: в/ы, и/н зливаються, власник: «нечитабельний, розмито» |
| Текст, H3, кнопки, меню | **Onest** variable | є повністю **[перевірено]** |
| Характеристики, «було → стало», версії, адреса сервера | **JetBrains Mono** variable | є повністю **[перевірено]** |
| ~~Pixelify Sans~~ | не брати | немає П, О, І; ґ виглядає як Y; немає `→` **[перевірено: google/fonts і @fontsource 5.3.1]** |

Усі OFL. Підключення через Fonts API Astro 7, шрифти самохостяться, `experimental` не потрібен **[перевірено збіркою]**.
Tektur іде локальним провайдером: `src/assets/fonts/tektur-700.woff2` (9 КБ, один файл: latin, cyrillic, апострофи, стрілки, `№`; підмножина з Google Fonts, ліцензія `tektur-OFL.txt` поруч), з preload.

```js
// astro.config.mjs
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const font = (name, cssVariable, weights) => ({
  name, cssVariable, weights, styles: ['normal'], subsets: ['latin', 'cyrillic'], provider: fontProviders.fontsource(),
});

export default defineConfig({
  site: process.env.SITE_URL || 'https://domerun.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  fonts: [
    {
      name: 'Tektur', cssVariable: '--font-display', provider: fontProviders.local(),
      options: { variants: [{ src: ['./src/assets/fonts/tektur-700.woff2'], weight: 700, style: 'normal' }] },
    },
    font('Onest', '--font-body', ['100 900']),
    font('JetBrains Mono', '--font-mono', ['100 800']),
  ],
});
```

```astro
---
import { Font } from 'astro:assets';
---
<Font cssVariable="--font-display" preload />
<Font cssVariable="--font-body" preload={[{ subset: 'cyrillic' }]} />
<Font cssVariable="--font-mono" />
```

Шкала:

```css
/* Tektur 700, плавні clamp(), line-height 1.14. Назва токенів fs-px-* історична. */
--fs-px-s:   clamp(1.3125rem, 1.2rem + .5vw, 1.625rem);  /* h3 карток, стрічка */
--fs-px-m:   clamp(1.5rem, 1.25rem + 1.1vw, 2.125rem);   /* h2 у текстах, назви стволів і босів */
--fs-px-l:   clamp(1.75rem, 1.2rem + 2.4vw, 3rem);       /* h2 секцій, h1 вікі */
--fs-px-xl:  clamp(2rem, 1.2rem + 3.6vw, 4rem);          /* h1 сторінок */
--fs-px-xxl: clamp(2.25rem, .9rem + 6vw, 5.25rem);       /* CTA */
--fs-h3: clamp(1.25rem, 1.1rem + .8vw, 1.625rem);  /* Onest 650, line-height 1.25 */
--fs-lead: clamp(1.125rem, 1rem + .5vw, 1.3125rem);/* Onest 400, line-height 1.55 */
--fs-body: 1.0625rem;                              /* Onest 400, line-height 1.65 */
--fs-small: .875rem;                               /* Onest 500 */
```

- Tektur тільки для заголовків, великих чисел і коротких лейблів (від ~19 px). Абзаци ним не набирати.
- Вага лише 700 (іншої у файлі немає), faux bold не робити, `line-height` багаторядкових не менше 1.12 (Й, Ї, Щ).
- `-webkit-font-smoothing` не форсувати, `text-wrap: balance` на заголовках, `text-wrap: pretty` на абзацах.
- Текстова колонка до 68ch.
- Апостроф у текстах: `’` (U+2019). У Pixelify і деяких шрифтах немає U+02BC, в Onest і JetBrains Mono є обидва.
- `<html lang="uk">`.

### 4.3. Сітка

- 12 колонок, `--container` 1200, `--gutter` 16–32. Брейкпоінти: 720 і 1024, решту робить `clamp`.
- Між секціями `--section`. Усередині секції: заголовок → текст `--s5`, текст → контент `--s7`.
- Переходи між секціями **піксельні**: смуга з квадратів кольору наступної секції (референс `portfolio/06`), CSS `mask` або SVG, не картинка.

### 4.4. Компоненти

| Компонент | Як виглядає |
|---|---|
| `Button` primary | фон `--emerald`, текст `--bg`, кути зрізані на `--px` (`clip-path`), `--bevel`, висота 48 |
| `Button` ghost | прозора, рамка 2px `--line`, текст `--text` |
| `Panel` | `--panel`, рамка 2px `--line`, зрізані кути, без blur |
| `Slot` | квадрат-слот інвентаря: `--panel-2`, вдавлена фаска; активний з рамкою `--emerald` |
| `Kicker` | надзаголовок JetBrains Mono капсом: `// АРСЕНАЛ`, колір `--portal-text` |
| `StatBar` | 10 квадратних поділок, заповнені `--accent`, поруч число mono |
| `Hearts` | 3 піксельні серця, inline SVG |
| `Badge` | версія / статус: `v0.6.0`, `СКОРО`, `АКТИВНИЙ` |
| `Delta` | «було → стало»: старе `--text-3` закреслене, нове `--text`; стрілка SVG; buff `--emerald` ▲, nerf `--danger` ▼, плюс слово для скрінрідера |
| `CopyField` | адреса mono + кнопка «Скопіювати», результат у `aria-live="polite"` |

`clip-path` обрізає `outline`: focus-ринг робити на обгортці або через `box-shadow: inset`.

### 4.5. Ознаки дешевого «AI-дизайну»: не робити

- фіолетово-синій градієнт на весь фон і градієнтний текст у заголовку;
- glassmorphism: напівпрозорі картки з `backdrop-filter` поверх усього;
- `border-radius: 16–24px` на всьому (у нас світ кубів, кути 0 або зрізані);
- три однакові картки «іконка + заголовок + два рядки», повторені в кожній секції;
- емодзі замість іконок; набір Lucide поруч із піксельною графікою;
- бейдж-пігулка «Новинка» над H1 і блимаюча зелена крапка без реального статусу;
- лічильники, що докручуються до вигаданих «10k+ гравців»;
- неонове свічення на кожному елементі. Світяться лише портал, головна кнопка і активний слот;
- усе по центру. Чергувати: текст зліва, щільна сітка, full-bleed;
- копірайт типу «Поринь у захопливий світ незабутніх пригод». Писати конкретно: «Три кімнати, магазин між ними, бос у кінці»;
- канцелярська або машинно перекладена українська. Звертання на «ти», короткі речення;
- ІІ-арт із розсипом безглуздих деталей і псевдолітерами.

### 4.6. Доступність

- Текст ≥ 4.5:1, великий текст і межі контролів ≥ 3:1. Текст на арті лише поверх затемнення ≥ 70% `--bg`.
- Видимий `:focus-visible` (2px `--emerald`, offset 2px). Skip-link «До змісту».
- Цілі дотику ≥ 44×44.
- Один `h1`, заголовки без пропуску рівнів, секції як `<section aria-labelledby>`.
- Інформація не лише кольором: buff/nerf мають стрілку й слово.
- Декоративні шари `alt=""` або `aria-hidden="true"`; смислові картинки з `alt` українською.
- Вибір зброї працює з клавіатури (радіокнопки дають це безкоштовно).

---

## 5. SEO і Core Web Vitals

Цілі на 75-му перцентилі, окремо мобільний і десктоп: **LCP ≤ 2.5 с, INP ≤ 200 мс, CLS ≤ 0.1.**

### 5.1. Проєкт і деплой

- [ ] Astro `7.5.2`, `@astrojs/sitemap` `3.7.8`, Node ≥ 22.23.4 (на машині 22.23.5). Версії з npm на 2026-12-16.
- [ ] `output` статичний. Адаптер `@astrojs/vercel` для статичного сайту **не потрібен**, Vercel збирає без конфігу.
- [ ] Root Directory проєкту у Vercel = `website`.
- [ ] Дані гри лежать поза `website/`. Скрипт `npm run sync` копіює потрібні JSON у `website/src/data/`, результат комітиться,
      щоб збірка на Vercel не залежала від батьківської папки.
- [ ] Astro 7: `compressHTML` за замовчуванням `'jsx'`, пробіли між inline-елементами можуть зникнути (`{" "}`).
      Rust-компілятор не прощає незакритих тегів і неправильної вкладеності.
- [ ] Prod-деплой лише за командою власника.

### 5.2. LCP

- [ ] LCP = арт hero через `<Picture priority>`: `eager` + `fetchpriority="high"`, не `lazy`, не CSS background.
- [ ] LCP-елемент не з'являється з `opacity: 0` і не чекає JS.
- [ ] Preload рівно двох шрифтів (display і body, cyrillic).
- [ ] Жодних сторонніх скриптів у `<head>`.

### 5.3. CLS

- [ ] Усі `<img>` мають `width`/`height` (astro:assets ставить сам).
- [ ] Fonts API лишити з метрично підігнаними fallback (типова поведінка).
- [ ] Місце під бейдж версії, таймер події, арсенал зарезервоване до виконання JS.

### 5.4. INP

- [ ] ≤ 30 КБ JS, без гідрації фреймворків.
- [ ] Арсенал на радіокнопках + `:has()`, акордеон FAQ на `<details>`: без JS.
- [ ] Анімуються лише `transform`/`translate`/`scale`/`opacity`. Canvas на паузі поза екраном.

### 5.5. Метадані

- [ ] `title` головної: `Domerun: кооперативний рогалик-шутер у Minecraft` (назва гри перша, Minecraft лише як опис платформи).
- [ ] `description` 140–160 знаків, унікальний на кожній сторінці.
- [ ] `<link rel="canonical">` абсолютний, з `Astro.site`.
- [ ] OG + Twitter `summary_large_image`, `og:locale` = `uk_UA`, картинка 1200×630 абсолютним URL.
- [ ] Для оновлень власна OG (шаблон + номер версії).
- [ ] `robots.txt` з посиланням на `sitemap-index.xml`; preview-деплої Vercel не індексуються, прод має.
- [ ] Favicon SVG + `apple-touch-icon` 180, `theme-color` `#14111F`.
- [ ] Власна 404 з `noindex`.
- [ ] URL латиницею: `/wiki/weapons/ak47`, `/updates/0-6-0`, `/events/<slug>`.
- [ ] hreflang не потрібен, поки мова одна.

### 5.6. Структуровані дані (JSON-LD)

- [ ] Головна: `WebSite` + `VideoGame` (`name`, `description`, `gamePlatform`, `playMode: ["SinglePlayer","CoOp"]`, `inLanguage: "uk"`, `image`).
      Rich result для гри вимагає співтипу і рейтингу або відгуку. **Рейтинг не вигадувати**, розмітка тут лише для розуміння сторінки.
- [ ] Оновлення: `BlogPosting` з `datePublished`. Події: `Event` лише для справжніх подій із датами. Вікі: `BreadcrumbList`.
- [ ] `FAQPage`: Google з травня 2026 не показує FAQ rich results. FAQ робимо для людей, розмітка необов'язкова.

### 5.7. Контент

- [ ] Жанрова фраза в H1 або одразу під ним: «кооперативний рогалик-шутер у Minecraft».
- [ ] Окремий URL на кожне оновлення, ствол, боса.
- [ ] Перший абзац сторінки вікі самодостатній і відповідає на «що це».
- [ ] Внутрішні посилання: арсенал → вікі зброї, оновлення → згадані стволи й боси.
- [ ] Числа у вікі з JSON балансу, не вписані руками.

### 5.8. Перед здачею

- [ ] `astro build` без помилок, далі `astro preview` і перевірка **саме збірки** (див. 2.2).
- [ ] Lighthouse mobile: Performance ≥ 95, SEO 100, Accessibility ≥ 95.
- [ ] Скриншоти 390 і 1440 кожної секції переглянуті.
- [ ] Прохід із увімкненим reduced motion і з вимкненим JS: увесь текст видно.
- [ ] Після першого деплою: Search Console + sitemap; Speed Insights у Vercel для польових даних.

---

## 6. План головної сторінки

### 6.1. Факти, якими можна користуватись

Джерела: `CLAUDE.md`, `docs/rooms.md`, `docs/releases.md`, `docs/decisions.md`, `plugin/src/main/resources/balance/*.json`.

- Рогалик-шутер на сервері Minecraft Java (Paper 26.3). Паті до 4 гравців, можна соло.
- У кожного свій острів під куполом: храм із 3 порталами, 4 ділянки шахт, алмазна жила.
- Портали: **«Корені Світу»** відкритий; **«Попелисті Кузні»** (Незер) і **«Зоряна Безодня»** (Енд) поки закриті.
- Ран: сейв-зона → кімната 1 (2:15) → магазин → кімната 2 (2:30, бос кімнати Палій-Вартовий) → магазин → кімната 3 (2:45, бос кімнати Плакальниця) → магазин → арена фінального боса.
- Теми кімнат: джунглі, пустеля, зима, ліс. Три кімнати рану завжди різних тем.
- Фінальний бос випадково: **Варден** або **Кам'яний Голем-Вартовий**. Голем топче по колу, кидає брили, наприкінці розсипається на менших големів. Обидва телепортуються в позначену точку.
- 3 серця. У паті той, хто втратив серця, чекає в сейв-зоні, а на арені боса дивиться бій.
- 13 стволів: пістолети (4) Glock 17, Beretta M9, Револьвер, Desert Eagle; автомати (3) AK-47, M4A1, SCAR-H; дробовики (3) Remington 870, SPAS-12, AA-12; екстра (3) RPG-7, M32, M134 Мініган. Glock стартовий, решта купується в магазині рану. Ще є гранати й коктейль Молотова.
- Між ранами: шахтарі на острові, ринок між гравцями (комісія 5%, лот стоїть 30 днів), 10 квестів порталу 1, гості на островах.
- Вхід: `/register`, далі `/login`. Ресурс-пак сервер віддає сам.

Числа, які змінюються (урон, ціни, таймери, версія), **читати з даних при збірці**. Поля зброї в `weapons.json`:
`id, nameUk, category, damage, pellets, fireRate, magazine, reloadS, price, fireMode, reserve`.
Нові типи кімнат (хаб, вежа, лабіринт) згадувати лише якщо `docs/releases.md` каже, що вони вже на сервері.

### 6.2. Права і бренд

- Жодних логотипів Minecraft/Mojang, шрифту Minecraft, Стіва, Алекс, кріперів та інших мобів Mojang в арті чи декорі.
- **Варден** ілюструється лише за власним дизайном гри («Сліпий Вартовий Глибин», рішення власника 16.12.2026). Моба Mojang не відтворювати, його текстур у рефи не давати.
- «Minecraft» лише описово («гра на сервері Minecraft»), не в логотипі, не першим словом назви.
- Дисклеймер у футері, **помітним текстом**, не сірим 10px:

  > NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
  > Domerun — незалежний фанатський сервер. Не є офіційним продуктом Minecraft, не схвалений Mojang чи Microsoft і не пов’язаний з ними.

  Формулювання взяте з цитат Usage Guidelines у вторинних джерелах; офіційна сторінка minecraft.net 16.12 не відповіла. Перед публічним запуском звірити з https://www.minecraft.net/en-us/usage-guidelines.

### 6.3. Секції по порядку

**00. Шапка** (sticky, 64px)
- Логотип `DOMERUN` (власний SVG: DOME білим, RUN смарагдовим), меню: Гра, Зброя, Боси, Вікі, Оновлення, Події. Праворуч кнопка «Як зайти».
- Анімація: після 80px скролу фон стає `--panel` (scroll-driven, `animation-range: 0 80px`). Зверху 3px прогрес сторінки `scroll(root)`.
- Мобільний: меню в `<details>` або popover.
- Посилання на ще не зроблені сторінки не ставити (404 з головної шкодить).

**01. Hero** (`100svh`, текст зліва, острів справа; на мобільному острів зверху)
- Kicker: `// КООП ДО 4 ГРАВЦІВ`
- H1: `Domerun`
- Lead: `Кооперативний рогалик-шутер у Minecraft. Бери ствол, клич друзів, пройди три кімнати орд і завали боса.`
- CTA: primary «Як почати грати» (якір на 08), ghost «Подивитись арсенал».
- Під CTA ряд із трьох фактів mono-цифрами: `13 стволів` · `4 біоми` · `до 4 гравців`. Кути екрана: `Badge` з версією з `releases.md`.
- Анімація: левітація острова 7 с, паралакс шарів, смарагдове дихання порталу (`opacity` glow-шару, 4 с), 20 квадратних іскор canvas.
- Картинки: `hero` (готова проба `probe/hero-island.png` годиться як перша версія), пізніше `sky`, `island`, `debris`.

**02. Що це** (коротко, щільно, без картинки на весь екран)
- H2: `Одна спроба. Три кімнати. Один бос.`
- 2–3 речення про цикл: острів → портал → ран → здобич додому → сильніший наступний ран.
- Три `Hearts` поруч із рядком «У тебе три серця».
- Анімація: `.reveal`; серця по черзі «б’ються» `steps(2)`.

**03. Як проходить ран** (фірмова скрол-секція)
- H2: `Шлях одного рану`
- Зліва sticky «HUD»: назва поточного етапу, смуга прогресу, 3 серця. Справа 5 кроків `<ol>`:
  1. Острів: збираєш спорядження, стаєш у портал «Корені Світу».
  2. Кімната 1: орда на кілька поверхів, 2:15.
  3. Магазин: монети за вбивства стають стволами, бустерами, серцями.
  4. Кімнати 2 і 3: у кінці кожної свій бос, Палій-Вартовий і Плакальниця.
  5. Арена: Варден або Голем. Хто саме, дізнаєшся всередині.
- Анімація: смуга прогресу на `view-timeline` (2.4), активний крок підсвічується через `view()`, номери кроків клацають `steps()`.
- Мобільний: без sticky, звичайна вертикальна доріжка з лінією.
- Картинки: 4 іконки `icon-island`, `icon-room`, `icon-shop`, `icon-boss`.

**04. Біоми**
- H2: `Чотири світи, щоразу інші три`
- 4 високі панелі в ряд: Джунглі, Пустеля, Зима, Ліс. Hover/focus розширює панель (`flex-grow`), на мобільному горизонтальний `scroll-snap`.
- Анімація: колір `--accent` на панель, частинки за біомом (листя, пісок, сніг, світлячки) лише в активній.
- Картинки: `biome-jungle`, `biome-desert`, `biome-winter`, `biome-forest`.

**05. Арсенал** (екран вибору зброї, референси `portfolio/18`, `live/11`)
- Kicker `// АРСЕНАЛ`, H2: `13 стволів. Обери свій.`
- Зліва: 4 таби категорій і слоти-мініатюри. Центр: великий рендер на п’єдесталі. Справа: назва + `StatBar` шкода, темп, магазин, перезарядка, ціна в магазині рану.
- Реалізація: радіокнопки + `:has()`, усі 13 описів у HTML (SEO), без JS. Числа з `weapons.json`.
- Анімація: зміна ствола: в’їзд 16px + доростання смуг 300 мс.
- Картинки: 13 рендерів зі скрипта 3.6 + `pedestal` з Codex.

**06. Боси** (найтемніша секція, full-bleed)
- H2: `У кінці тебе чекає один із двох`
- Два екрани шахматкою. Голем: арт справа, зліва три рядки про атаки. Варден: абстрактна темрява зі скалковими тріщинами, текст справа.
- Анімація: арт Голема виїжджає знизу по `view()`, «смолоскип» за курсором на десктопі, назва боса з короткою смугою HP, що заповнюється.
- Картинки: `boss-golem` (перегенерувати з рефом моделі гри), `boss-dark-bg`.
- HP, урон і відсотки не писати: часто міняються.

**07. Острів і життя між ранами** (bento, різні розміри клітинок)
- H2: `Дім, який росте з тобою`
- Клітинки: Шахтарі (велика), Ринок (комісія 5%), 10 квестів, Паті до 4, Два закриті портали зі станом `СКОРО`: «Попелисті Кузні», «Зоряна Безодня».
- Анімація: `.reveal` зі зсувом по клітинках, на закритих порталах повільний «шум».
- Картинки: `icon-miner`, `icon-market`, `icon-quests`, `portal-nether-locked`, `portal-end-locked`.

**08. Як почати грати** (`id="start"`)
- H2: `Зайти за дві хвилини`
- 4 кроки:
  1. Запусти Minecraft Java (версія сервера 26.3; рекомендований мінімум клієнта 1.21.6).
  2. Додай сервер за адресою: `CopyField`.
  3. Прийми ресурс-пак, напиши `/register пароль пароль`.
  4. Один раз поміняй у налаштуваннях керування «Атакувати» і «Використати предмет», щоб стріляти лівою кнопкою. Стань у портал.
- Адреса сервера: одне значення в `src/config.ts`. **Чи публікувати IP відкрито, спитати власника до першого прод-деплою**; поки значення порожнє, замість поля текст «Адресу питай у власника сервера».
- Крок 4 звірити з актуальною грою (джерело: `docs/decisions.md`, рішення про стрільбу).
- Анімація: мінімальна, лише відгук `CopyField`.

**09. Останні оновлення** (стиль patch notes)
- H2: `Гра міняється щотижня` (лишити тільки якщо `docs/releases.md` це підтверджує; інакше `Що нового`).
- 3 рядки `Delta` зі справжніх записів, наприклад: `Лот на ринку: 48 год → 30 днів`, `Радіус гранати: 4 → 5.5`, `Молотов горить: 4.5 с → 7 с` (усе з `docs/releases.md`, 0.5.0). Далі посилання на всю історію, коли сторінка буде.
- Анімація: стрілка промальовується, нове значення «друкується» `steps()`.

**10. Події**
- Рендериться лише якщо в колекції `events` є активна або майбутня подія: назва, статус, таймер (клієнтський, до дати з frontmatter), кнопка.
- Подій немає: секції немає. Жодних демо-подій.

**11. FAQ** (`<details>`)
- Чи безкоштовно? Чи можна грати соло? Яка версія гри потрібна? Чи зникають речі після смерті? Як покликати друга?
- Відповіді писати з `docs/decisions.md`. Якщо відповіді в джерелах немає (наприклад про ліцензію чи донат), питання не ставити.

**12. Фінальний CTA**
- Full-bleed: портал крупно, H2 `Портал відкритий.`, кнопка «Як почати грати».
- Анімація: портал масштабується 1 → 1.08 по `view()`.
- Картинка: `cta-portal`.

**13. Футер**
- Логотип, навігація, дисклеймер із 6.2, рік. Без анімацій.

### 6.4. Які картинки згенерувати

Усі з `{STYLE}`, `{END}` і майстер-рефом. Спершу пачка A (без неї сторінки немає), подивитись на сторінці, потім B.

| Ім'я | Пачка | Формат | Промпт (суть; обгортка з 3.5) |
|---|---|---|---|
| `hero` | готова | 3:2 | вже є: `probe/hero-island.png` |
| `boss-golem` | A | 2:3, alpha | шаблон «Бос» + реф `tools/assets/preview/golem_model.png` |
| `biome-jungle` | A | 3:2 | шаблон «Фон біому», варіант jungle |
| `biome-desert` | A | 3:2 | шаблон «Фон біому», варіант desert |
| `biome-winter` | A | 3:2 | шаблон «Фон біому», варіант winter |
| `biome-forest` | A | 3:2 | шаблон «Фон біому», варіант forest |
| `boss-dark-bg` | A | 3:2 | `SUBJECT: a pitch dark voxel cavern, teal bioluminescent cracks spreading over black stone blocks like veins, heavy shadow in the center, no creatures. COMPOSITION: wide 3:2, right half darkest for text. Opaque.` |
| `cta-portal` | A | 3:2 | `SUBJECT: close-up of an arched stone voxel portal with a swirling emerald square-pixel vortex, gold inlays, floating cubes pulled toward it. COMPOSITION: portal centered, dark margins on all sides. Opaque.` |
| `og-bg` | A | 3:2 | шаблон «OG-картинка» |
| `icon-island`, `icon-room`, `icon-shop`, `icon-boss` | B | 1:1, alpha | шаблон «Іконки»: `a tiny floating island with a dome` / `a dungeon doorway with a torch` / `a merchant counter with gold coins and a red voxel heart` / `a cracked stone golem head with glowing eyes` |
| `icon-miner`, `icon-market`, `icon-quests` | B | 1:1, alpha | шаблон «Іконки»: кирка в руді / ящик із монетами / сувій із печаткою |
| `portal-nether-locked` | B | 1:1, alpha | `a sealed arched stone portal bound with dark chains, faint ember-orange light in the cracks` |
| `portal-end-locked` | B | 1:1, alpha | `a sealed arched stone portal bound with dark chains, faint starry violet light in the cracks` |
| `pedestal` | B | 3:2 | шаблон «Зброя», фон-п’єдестал |
| `sky`, `island`, `debris` | C, за бажанням | 3:2 | шаблон «Шари для паралаксу» |

A: 8 нових генерацій, B: 10, C: 3. По 0.5–1.5 хв кожна, по дві паралельно.

### 6.5. Структура проєкту

```
website/
  astro.config.mjs
  art/            jobs.json, raw/        вихідники Codex (у збірку не йдуть)
  scripts/        render_guns.py, clean_alpha.py, sync
  public/         favicon, robots.txt, og/
  src/
    assets/       оброблені PNG (guns/, biomes/, ...)
    components/   Button, Panel, Slot, StatBar, Delta, CopyField, ...
    sections/     Hero, Run, Biomes, Arsenal, Bosses, Island, Start, Updates, Events, Faq, Cta
    content/      updates/, events/, wiki/  (content collections)
    data/         weapons.json та інше зі скрипта sync
    layouts/      Base.astro               head, шрифти, SEO, JSON-LD
    pages/        index.astro, 404.astro
    styles/       tokens.css, global.css
    config.ts     адреса сервера, посилання
```

### 6.6. Порядок роботи

1. Каркас Astro, токени, шрифти, `Base.astro`. Одразу `astro build`, щоб побачити збірку зеленою.
2. Рендер 13 стволів, запуск пачки A у фоні.
3. Секції 01, 03, 05 (вони тримають враження), далі решта.
4. Анімації в кінці, поверх готової статичної сторінки.
5. Чекліст 5.8.

---

## 7. Джерела

- [Firefox 159 release notes (MDN): scroll-driven animations за замовчуванням](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/159)
- [caniuse: cross-document view transitions](https://caniuse.com/cross-document-view-transitions)
- [Astro: перехід на v7](https://docs.astro.build/en/guides/upgrade-to/v7/)
- [Astro: View transitions](https://docs.astro.build/en/guides/view-transitions/)
- [Astro: Fonts](https://docs.astro.build/en/guides/fonts/)
- [Astro: astro:assets](https://docs.astro.build/en/reference/modules/astro-assets/)
- [Vercel: Astro on Vercel](https://vercel.com/docs/frameworks/frontend/astro)
- [web.dev: Web Vitals](https://web.dev/articles/vitals)
- [Google: Software App structured data (VideoGame)](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Search Engine Journal: Google drops FAQ rich results](https://www.searchenginejournal.com/google-drops-faq-rich-results/574429/)
- [Lenis README](https://github.com/darkroomengineering/lenis)
- [GSAP free (Webflow)](https://webflow.com/blog/gsap-becomes-free)
- [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines), цитата дисклеймера: [ConductAtlas](https://conductatlas.com/platform/minecraft/minecraft-usage-guidelines/mandatory-not-official-disclaimer-requirement/)
- [Web design trends 2026 (utsubo)](https://www.utsubo.com/blog/web-design-trends-2026-decision-makers-guide), [Scroll-driven animations in 2026](https://iliketoplay.dk/insights/scoll-animations/)
