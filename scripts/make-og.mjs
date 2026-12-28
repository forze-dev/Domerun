#!/usr/bin/env node
// Мовні OG-картинки: public/og/<мова>/<назва>.jpg з українських public/og/<назва>.jpg.
// Там, де в картинки є поле uk, так само переписується й сама українська (зараз лише головна).
// Старий текст на тлі затирається (sharp), новий набирається тими самими шрифтами сайту й знімається headless Chrome.
//
//   npm run build && node scripts/make-og.mjs
//
// Шрифти беруться зі зібраного сайту (dist), Chrome шукається за CHROME_PATH або в типовому місці Windows.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = process.cwd();
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const W = 1200;
const H = 630;

// ---------- шрифти сайту всередині сторінки ----------
const page = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const faces = [...page.matchAll(/@font-face\{[^}]*\}/g)].map((m) => m[0]).filter((f) => f.includes('/_astro/fonts/'));
const fontCss = faces
  .map((f) => f.replace(/url\("(\/_astro\/fonts\/[^"]+)"\)/, (m, file) => `url("data:font/woff2;base64,${readFileSync(path.join(root, 'dist', file)).toString('base64')}")`))
  .join('\n');
const family = (name) => faces.map((f) => f.match(/font-family:"?([^;"]+)/)[1]).find((n) => n.startsWith(`${name}-`));
const DISPLAY = family('Tektur');
const BODY = family('Onest');
const MONO = family('JetBrainsMono') ?? family('JetBrains Mono');

// ---------- тло без тексту ----------
/**
 * Затирає текст у прямокутнику: замінюються лише пікселі, які помітно відрізняються від тла (з запасом 3 px),
 * тож саме тло (сітка, градієнт) лишається оригінальним. `fill` дає колір тла з чистої смуги того самого рядка.
 */
function patch(data, [x0, y0, x1, y1], fill) {
  const w = x1 - x0;
  const h = y1 - y0;
  const bg = [];
  const mask = new Uint8Array(w * h);
  const median = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0;
  for (let y = 0; y < h; y++) {
    const row = Array.from({ length: w }, (_, x) => [fill(x0 + x, y0 + y), at(data, x0 + x, y0 + y)]);
    // на скільки тло тут відрізняється від чистої смуги (свічення, віньєтка): міряємо по краях прямокутника, де тексту нема
    const shift = (from) => [0, 1, 2].map((c) => median(row.slice(from, from + 10).map(([rgb, src]) => src[c] - rgb[c])));
    const left = shift(0);
    const right = shift(w - 10);
    row.forEach(([rgb, src], x) => {
      const tone = rgb.map((v, c) => Math.max(0, Math.min(255, Math.round(v + left[c] + ((right[c] - left[c]) * x) / w))));
      bg[y * w + x] = tone;
      if (tone.reduce((n, v, c) => n + Math.abs(src[c] - v), 0) > 24) mask[y * w + x] = 1;
    });
  }
  const grown = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mask[y * w + x])
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) grown[(y + dy) * w + x + dx] = 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (grown[y * w + x]) for (let c = 0; c < 3; c++) data[((y0 + y) * W + x0 + x) * 3 + c] = bg[y * w + x][c];
}
const at = (data, x, y) => [0, 1, 2].map((c) => data[(y * W + x) * 3 + c]);
/** Тло з сіткою: повтор чистої смуги з кроком клітинки. */
const tiled = (data, from, period) => (x, y) => at(data, from + ((((x - from) % period) + period) % period), y);
/** Рівне тло: медіана чистої смуги в рядку. */
const flat = (data, from, to) => {
  const rows = new Map();
  return (x, y) => {
    if (!rows.has(y)) {
      const px = [];
      for (let i = from; i < to; i++) px.push(at(data, i, y));
      rows.set(y, [0, 1, 2].map((c) => px.map((p) => p[c]).sort((a, b) => a - b)[px.length >> 1]));
    }
    return rows.get(y);
  };
};
/** Градієнт неба: перехід між чистими краями рядка. */
const between = (data, left, right) => {
  const l = flat(data, left[0], left[1]);
  const r = flat(data, right[0], right[1]);
  return (x, y) => {
    const t = x / W;
    const a = l(x, y);
    const b = r(x, y);
    return a.map((v, i) => Math.round(v + (b[i] - v) * t));
  };
};

/** Крок сітки: зсув, за якого порожня смуга найбільше схожа сама на себе. */
function gridPeriod(data, from, y0, y1) {
  let best = 48;
  let score = Infinity;
  for (let p = 20; p <= 80; p++) {
    let s = 0;
    for (let y = y0; y < y1; y += 3) for (let x = from; x < from + 80; x++) s += Math.abs(data[(y * W + x) * 3 + 2] - data[(y * W + x + p) * 3 + 2]);
    if (s < score - 1) { score = s; best = p; }
  }
  return best;
}

// ---------- картинки ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Рядок тексту: top задає середину рядка, max — найбільшу ширину (довший стискається кеглем). */
const line = (html, { x, y, size, font = BODY, weight = 400, color = '#f4f1fb', spacing = 0, max = 0, extra = '' }) =>
  `<div class="t" data-max="${max}" style="left:${x}px;top:${y}px;font:${weight} ${size}px/1 '${font}';color:${color};letter-spacing:${spacing}px;${extra}">${html}</div>`;

const MINT = '#2df4b6';
const LAVENDER = '#b592ff';
const MUTED = '#b9b0d6';

const IMAGES = {
  home: {
    patches: (d) => [
      [[40, 180, 520, 212], flat(d, 540, 590)],
      [[40, 350, 520, 446], flat(d, 540, 590)],
    ],
    text: (t) => [
      line(`// ${esc(t.kicker)}`, { x: 55, y: 186, size: 13, font: MONO, color: LAVENDER, spacing: 3 }),
      ...t.lines.map((l, i) => line(l, { x: 55, y: 355 + i * 32, size: 21, color: MUTED, max: 500 })),
    ],
    uk: { kicker: 'КООП ДО 4 ГРАВЦІВ', lines: ['<b>Кооперативний рогалик-шутер у</b>', '<b>Minecraft.</b> Бери ствол, клич друзів,', 'пройди три рівні орд і завали босів.'] },
    en: { kicker: 'CO-OP UP TO 4 PLAYERS', lines: ['<b>Co-op roguelike shooter in</b>', '<b>Minecraft.</b> Grab a gun, call your friends,', 'clear three levels of hordes and beat the bosses.'] },
    ru: { kicker: 'КООП ДО 4 ИГРОКОВ', lines: ['<b>Кооперативный рогалик-шутер в</b>', '<b>Minecraft.</b> Бери ствол, зови друзей,', 'пройди три уровня орд и завали боссов.'] },
  },
  streaming: {
    patches: (d) => {
      const p = gridPeriod(d, 620, 40, 500);
      return [[[50, 66, 620, 372], tiled(d, 622, p)]];
    },
    text: (t) => [
      line(`// ${esc(t.kicker)}`, { x: 70, y: 74, size: 21, font: MONO, weight: 700, color: LAVENDER, spacing: 3.6, max: 590 }),
      line(t.title[0], { x: 70, y: 128, size: 54, font: DISPLAY, weight: 700, max: 610 }),
      line(t.title[1], { x: 70, y: 196, size: 54, font: DISPLAY, weight: 700, color: MINT, max: 610 }),
      ...t.lines.map((l, i) => line(l, { x: 70, y: 286 + i * 40, size: 27, color: MUTED, max: 600 })),
    ],
    en: { kicker: 'STREAMING ON DOMERUN', title: ['Minecraft server', 'for streamers'], lines: ['Raids, hordes and bosses in co-op for up', 'to 4 players'] },
    ru: { kicker: 'СТРИМИНГ НА DOMERUN', title: ['Сервер Minecraft', 'для стримеров'], lines: ['Рейды, орды и боссы в кооперативе до 4', 'игроков'] },
  },
  'streaming-tiktok': {
    patches: (d) => {
      const p = gridPeriod(d, 610, 400, 600);
      return [[[50, 66, 610, 392], tiled(d, 612, p)]];
    },
    text: (t) => [
      line(`// ${esc(t.kicker)}`, { x: 70, y: 74, size: 21, font: MONO, weight: 700, color: LAVENDER, spacing: 3.6 }),
      line('TikTok LIVE', { x: 70, y: 130, size: 58, font: DISPLAY, weight: 700 }),
      line(t.title, { x: 70, y: 210, size: 58, font: DISPLAY, weight: 700, color: MINT, max: 560 }),
      ...t.lines.map((l, i) => line(l, { x: 70, y: 309 + i * 40, size: 27, color: MUTED, max: 570 })),
      `<div class="box" style="left:781px;top:54px;width:329px;height:78px;background:#221c3a;border-left:8px solid #ff9a2e;font:400 26px/1 '${BODY}';color:#f4f1fb;gap:18px">${esc(t.gift)}<span style="color:#ff9a2e;font-size:40px">➜</span><b style="font-family:'${DISPLAY}';color:#ff9a2e;font-size:30px">${esc(t.boss)}</b></div>`,
      `<div class="box" style="left:920px;top:141px;width:148px;height:39px;background:#17121f;font:700 22px/1 '${BODY}';color:#ff6b7d">${esc(t.viewer)}_1</div>`,
      `<div class="box" style="left:689px;top:325px;width:145px;height:43px;background:#17121f;font:700 22px/1 '${BODY}';color:#ffc21f">${esc(t.viewer)}_2</div>`,
    ],
    en: { kicker: 'FOR STREAMERS', title: 'in Minecraft', lines: ['Viewers’ gifts become mobs and', 'bosses in your game'], gift: 'gift', boss: 'boss', viewer: 'Viewer' },
    ru: { kicker: 'СТРИМЕРАМ', title: 'в Minecraft', lines: ['Подарки зрителей становятся мобами', 'и боссами в твоей игре'], gift: 'подарок', boss: 'босс', viewer: 'Зритель' },
  },
  'new-year-2027': {
    patches: (d) => [[[104, 26, 1110, 196], between(d, [20, 100], [1110, 1190])]],
    text: (t) => {
      const title = `${esc(t.title)} <span class="year">2027</span>`;
      const big = { x: 0, y: 34, size: 96, font: DISPLAY, weight: 700, max: 1080, extra: 'width:100%;text-align:center;' };
      return [
        line(title, { ...big, color: '#1d2a6b', extra: `${big.extra}margin-top:8px;--year:#7a4a00;` }),
        line(title, { ...big, color: 'transparent', extra: `${big.extra}--year:transparent;` }).replace('class="t"', 'class="t ice"'),
        line(esc(t.sub), { x: 0, y: 162, size: 26, weight: 700, max: 1080, extra: 'width:100%;text-align:center;text-shadow:0 3px 0 #14112a;' }),
      ];
    },
    en: { title: 'NEW YEAR', sub: 'New Year event on the Domerun Minecraft server' },
    ru: { title: 'НОВЫЙ ГОД', sub: 'Новогоднее событие на сервере Minecraft Domerun' },
  },
};

const tmp = mkdtempSync(path.join(tmpdir(), 'domerun-og-'));
try {
  for (const [name, image] of Object.entries(IMAGES)) {
    const source = path.join(root, 'public/og', `${name}.jpg`);
    if (!existsSync(source)) continue;
    const { data } = await sharp(readFileSync(source)).resize(W, H).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const clean = Buffer.from(data);
    for (const [rect, fill] of image.patches(data)) patch(clean, rect, fill);
    const bg = (await sharp(clean, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer()).toString('base64');

    for (const lang of ['en', 'ru', 'uk'].filter((l) => image[l])) {
      const html = `<!doctype html><meta charset="utf-8"><style>${fontCss}
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;background:url(data:image/png;base64,${bg})}
.t{position:absolute;white-space:nowrap}
.t b{color:#f4f1fb}
.year{color:var(--year,inherit)}
.ice{background:linear-gradient(#fff 35%,#9fe0ff 60%,#5aa8ff);-webkit-background-clip:text;background-clip:text}
.ice .year{background:linear-gradient(#fff3b0 30%,#ffc21f 60%,#ff9a2e);-webkit-background-clip:text;background-clip:text}
.box{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap}
</style><body>${image.text(image[lang]).join('')}<script>
document.fonts.ready.then(() => {
  for (const el of document.querySelectorAll('.t')) {
    const max = Number(el.dataset.max);
    if (!max) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    let size = parseFloat(el.style.fontSize);
    while (range.getBoundingClientRect().width > max && size > 10) el.style.fontSize = (--size) + 'px';
  }
});
</script>`;
      const file = path.join(tmp, `${name}-${lang}.html`);
      const shot = path.join(tmp, `${name}-${lang}.png`);
      writeFileSync(file, html);
      // висота вікна із запасом: headless Chrome віддає під сторінку трохи менше, ніж просять
      execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${path.join(tmp, 'profile')}`,
        `--window-size=${W},${H + 200}`, '--virtual-time-budget=3000', `--screenshot=${shot}`, pathToFileURL(file).href], { stdio: 'ignore', timeout: 60000 });
      const out = lang === 'uk' ? path.join(root, 'public/og') : path.join(root, 'public/og', lang);
      mkdirSync(out, { recursive: true });
      await sharp(shot).extract({ left: 0, top: 0, width: W, height: H }).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(out, `${name}.jpg`));
      console.log(path.relative(root, path.join(out, `${name}.jpg`)).replace(/\\/g, '/'));
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
