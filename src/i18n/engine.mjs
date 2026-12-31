// Переклад готової української сторінки на en / ru під час збірки.
//
// Шаблони пишуться українською, як і раніше. Для /en і /ru сторінка рендериться тими самими шаблонами,
// а потім кожен український рядок замінюється перекладом зі словника src/i18n/<мова>.json
// (ключ: сам український рядок). Числа в ключі замінені на {0}, {1}…, назви з глосарія й тексти
// контенту на {@0}…, вкладені теги на <0>…</0> або <1/>. Тому зміна числа в грі словник не ламає,
// а зміна українського тексту дає «немає перекладу» в npm run check:i18n.
// Елементи з data-i18n-skip (тіло статті з файлу перекладу) не перекладаються, у них лише
// переписуються внутрішні посилання. Елементи з data-i18n-nolink (перемикач мови) не чіпаються.
import { readFileSync, statSync, mkdirSync, appendFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_LANG, DATE_LOCALE, withLang, basePath } from './config.mjs';
import { hasPage } from './pages.mjs';

const root = process.cwd();
const CYR = /[\u0400-\u04FF]/;
const COLUMN = { ru: 3, en: 4 };
export const MISSING_DIR = path.join(root, 'node_modules/.cache/domerun-i18n');

// ---------- словники ----------
const cache = new Map();
function cached(file, parse) {
  let mtime = 0;
  try { mtime = statSync(file).mtimeMs; } catch { return parse(''); }
  const hit = cache.get(file);
  if (hit?.mtime === mtime) return hit.value;
  const value = parse(readFileSync(file, 'utf8'));
  cache.set(file, { mtime, value });
  return value;
}
const dictOf = (lang) => cached(path.join(root, `src/i18n/${lang}.json`), (s) => (s ? JSON.parse(s) : {}));

function csvRow(line) {
  const out = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false; }
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

/** Назви з гри (боси, моби, зброя, квести, дари…): український рядок -> рядок глосарія. */
const NAME_GROUPS = /^(mob|boss|miniboss|boss_add|affix|weapon|booster|gift|quest|daily_quest|bar_quest|npc|portal|theme)\./;
const glossary = () => cached(path.join(root, 'src/i18n/glossary.csv'), (s) => {
  const map = new Map();
  for (const line of s.split(/\r?\n/).slice(1)) {
    if (!line) continue;
    const row = csvRow(line);
    if (NAME_GROUPS.test(row[0]) && !map.has(row[2])) map.set(row[2], row);
  }
  return map;
});

let latin = { from: null, list: [] };
function latinNames() {
  const names = glossary();
  if (latin.from !== names) latin = { from: names, list: [...names.keys()].filter((k) => /\d/.test(k) && !CYR.test(k)).sort((a, b) => b.length - a.length) };
  return latin.list;
}

/** Рядки, які вже є потрібною мовою (frontmatter перекладів) або свідомо лишаються як є. */
// inside: назва й описи самої статті, які шаблон вставляє всередину свого рядка («Назва | Вікі Domerun»).
// Заміняються лише на її сторінці (і в списках оновлень та подій), тому ключі словника не залежать
// від того, які статті вже перекладені.
// окремо на мову: російське слово з frontmatter не має лишати неперекладеним той самий рядок на /en
const passthroughs = (globalThis.__i18nPassthrough ??= new Map());
const insideByUrl = (globalThis.__i18nInside ??= new Map());
const passthroughOf = (lang) => passthroughs.get(lang) ?? passthroughs.set(lang, new Set()).get(lang);
let embedded = [];
export function keep(lang, strings, inside = [], url = '') {
  const passthrough = passthroughOf(lang);
  for (const s of [...strings, ...inside]) if (typeof s === 'string' && s.trim()) passthrough.add(squash(s));
  if (!url) return;
  const id = `${lang} ${url}`;
  const set = insideByUrl.get(id) ?? insideByUrl.set(id, new Set()).get(id);
  for (const s of inside) if (typeof s === 'string' && squash(s).length >= 6) set.add(squash(s));
}
function embeddedFor(lang, ukPath = '') {
  const lists = ukPath === '/' ? ['/updates/', '/events/'] : ukPath === '/updates' || ukPath === '/events' ? [`${ukPath}/`] : [];
  const out = new Set(insideByUrl.get(`${lang} ${ukPath}`));
  for (const [id, set] of insideByUrl) if (lists.some((p) => id.startsWith(`${lang} ${p}`))) set.forEach((s) => out.add(s));
  return [...out].sort((a, b) => b.length - a.length);
}

const MONTHS = 'січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня'.split(' ');
const DATE = new RegExp(`(\\d{1,2}) (${MONTHS.join('|')})( \\d{4})?(?: р\\.)?`, 'g');
/** «27 грудня 2026» -> «December 27, 2026» / «27 декабря 2026». */
function date(lang, day, month, year) {
  const d = new Date(Date.UTC(Number(year ?? 2000), MONTHS.indexOf(month), Number(day)));
  const opts = { day: 'numeric', month: 'long', timeZone: 'UTC', ...(year && { year: 'numeric' }) };
  return new Intl.DateTimeFormat(lang === 'en' ? DATE_LOCALE.en : DATE_LOCALE[lang], opts).format(d).replace(/\s*г\.$/, '');
}
const LETTER = /[\p{L}\p{N}]/u;

// ---------- рядки ----------
const squash = (s) => s.replace(/[ \t\r\n\f]+/g, ' ').trim();
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return ENTITIES[e.toLowerCase()] ?? m;
});
const encodeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const encodeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** en: крапка замість коми, кома в тисячах, відсоток без пробілу. */
export function formatNumbers(lang, s) {
  if (lang !== 'en') return s;
  return s
    .replace(/(\d),(?=\d{1,2}(?!\d))/g, '$1.')
    .replace(/(\d)(?:[\u00a0\u202f]|&nbsp;)(?=\d{3}(?!\d))/g, '$1,')
    .replace(/(\d)(?:[\u00a0 ]|&nbsp;)%/g, '$1%');
}

function plural(lang, raw, forms) {
  const n = Number(String(raw).replace(/[\u00a0\u202f ]/g, '').replace(',', '.'));
  if (lang === 'en') return forms[n === 1 ? 0 : forms.length - 1];
  if (!Number.isInteger(n)) return forms[1] ?? forms[0];
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return forms[0];
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return forms[1] ?? forms[0];
  return forms[2] ?? forms[forms.length - 1];
}

const NUMBER = /\d+(?:[.,:\u00a0\u202f]\d+)*/g;

/** Ключ словника для рядка з тегами-заглушками <0>: назви -> {@n}, числа -> {n}. */
function makeKey(lang, source) {
  const names = glossary();
  const terms = [];
  const term = (value) => `{@${terms.push(value) - 1}}`;
  const nameIn = (s) => (names.has(s) ? names.get(s)[COLUMN[lang]] : embedded.includes(s) ? s : undefined);
  let key = source;
  if (nameIn(key) !== undefined) return { key: '{@0}', terms: [nameIn(key)], nums: [] };
  // заголовки й описи контенту всередині складеного рядка, зокрема обрізані «…»
  for (const s of embedded) {
    const at = key.indexOf(s);
    if (at >= 0 && !LETTER.test(key[at - 1] ?? '') && !LETTER.test(key[at + s.length] ?? '')) key = key.slice(0, at) + term(s) + key.slice(at + s.length);
  }
  if (key.endsWith('…')) {
    for (const s of embedded) {
      const at = key.indexOf(s.slice(0, 30));
      if (at >= 0 && s.startsWith(key.slice(at, -1))) { key = `${key.slice(0, at)}${term(key.slice(at, -1))}…`; break; }
    }
  }
  // латинські назви стволів (Glock 17, AK-47) будь-де: щоб їхні цифри не ставали {0}
  for (const uk of latinNames()) {
    if (key.includes(uk)) key = key.split(uk).map((part, i) => (i ? term(names.get(uk)[COLUMN[lang]]) + part : part)).join('');
  }
  // «Назва статті | Вікі Domerun»: короткі заголовки сюди не потрапляють через embedded
  key = key.replace(/^([^|<>{}]+?)(?= \| )/, (m, name) => (!names.has(name) && passthroughOf(lang).has(name) ? term(name) : m));
  // назва в лапках «…» або на початку заголовка
  key = key.replace(/«([^«»<>{}]+)»/g, (m, name) => (nameIn(name) !== undefined ? `«${term(nameIn(name))}»` : m));
  key = key.replace(/^([^—:|<>{}]{3,}?)(?= — | \| |: )/, (m, name) => (nameIn(name) !== undefined ? term(nameIn(name)) : m));
  key = key.replace(DATE, (m, day, month, year) => term(date(lang, day, month, year?.trim())));
  const nums = [];
  key = key.split(/(<\/?\d+\/?>|\{@\d+\})/).map((part, i) => (i % 2 ? part : part.replace(NUMBER, (n) => `{${nums.push(n) - 1}}`))).join('');
  return { key, terms, nums };
}

function miss(lang, key, where) {
  const seen = (globalThis.__i18nMissing ??= new Set());
  const id = `${lang}\u0000${key}`;
  if (seen.has(id)) return;
  seen.add(id);
  mkdirSync(MISSING_DIR, { recursive: true });
  appendFileSync(path.join(MISSING_DIR, `missing-${lang}.jsonl`), JSON.stringify({ key, where }) + '\n');
}

/** Переклад одного рядка (без тегів або з заглушками <n>). Немає в словнику: лишається український. */
export function tr(lang, text, where = '') {
  if (lang === DEFAULT_LANG || !text || !CYR.test(text)) return formatNumbers(lang, text);
  const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0];
  const source = squash(text);
  if (!source) return text;
  // точний рядок словника важливіший за заміну назв: «Паті» може бути й заголовком статті
  const exact = dictOf(lang)[source];
  if (exact !== undefined && !/\{|\d/.test(source)) return lead + exact + tail;
  const { key, terms, nums } = makeKey(lang, source);
  let value = dictOf(lang)[key];
  if (value === undefined) {
    if (CYR.test(key)) {
      if (!passthroughOf(lang).has(source)) miss(lang, key, where);
      return text;
    }
    value = key; // лишились самі назви, числа й розділові знаки
  }
  const out = value
    .replace(/\{(\d+)\|([^{}]*)\}/g, (m, i, forms) => plural(lang, nums[i], forms.split('|')))
    .replace(/\{(\d+)\}/g, (m, i) => formatNumbers(lang, nums[i] ?? m))
    .replace(/\{@(\d+)\}/g, (m, i) => terms[i] ?? m);
  return lead + out + tail;
}

// ---------- посилання ----------
const NOT_A_PAGE = /^\/(app|map|_astro|_vercel|api|assets|og|fonts)(\/|$)|\.(?!html)(?!xml$)(?!txt$)[a-z0-9]{2,5}$/i;

/** Внутрішнє посилання -> та сама мова, якщо така сторінка є. anchors: Map<український шлях, Map<якір, якір>>. */
export function localizeHref(lang, href, { anchors, ukPath } = {}) {
  if (lang === DEFAULT_LANG || !href) return href;
  const [, pathPart = '', query = '', hash = ''] = href.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/) ?? [];
  const mapHash = (target) => {
    if (!hash) return '';
    let id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch {}
    return `#${anchors?.get(target)?.get(id) ?? hash.slice(1)}`;
  };
  if (!pathPart) return query + mapHash(ukPath);
  if (!pathPart.startsWith('/') || pathPart.startsWith('//') || NOT_A_PAGE.test(pathPart)) return href;
  if (/^\/(en|ru)(\/|$)/.test(pathPart)) return pathPart + query + mapHash(basePath(pathPart));
  const target = basePath(pathPart);
  if (!hasPage(lang, target)) return href;
  return withLang(pathPart, lang) + query + mapHash(target);
}

// ---------- JSON (JSON-LD, рядки для скриптів, пошуковий індекс) ----------
export function translateJson(lang, data, ctx = {}) {
  const origin = ctx.origin;
  const walk = (v, k) => {
    if (Array.isArray(v)) return v.map((x) => walk(x, k));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, walk(x, key)]));
    if (typeof v !== 'string') return v;
    if (k === 'inLanguage') return lang;
    if (origin && v.startsWith(origin)) {
      const rest = v.slice(origin.length) || '/';
      if (rest.startsWith('/#') || rest.startsWith('#')) return v;
      return origin + localizeHref(lang, rest, ctx);
    }
    if (k === 'url' && v.startsWith('/')) return localizeHref(lang, v, ctx);
    return tr(lang, v, ctx.where);
  };
  return walk(data, '');
}

// ---------- HTML ----------
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea']);
const INLINE = new Set('a abbr b br cite code del em i img ins kbd mark q s small span strong sub sup svg time u var wbr'.split(' '));
const TOKEN = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\/[a-zA-Z][^>]*>|<[a-zA-Z][^\s/>]*(?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>`=]+))?|\s+|\/(?!>))*\/?>/g;
const ATTR = /([^\s"'>/=]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)')/g;

export function parseHtml(html) {
  const rootNode = { tag: '#root', open: '', close: '', children: [] };
  const stack = [rootNode];
  let last = 0;
  const push = (node) => stack[stack.length - 1].children.push(node);
  const text = (to) => { if (to > last) push({ text: html.slice(last, to) }); };
  TOKEN.lastIndex = 0;
  let m;
  while ((m = TOKEN.exec(html))) {
    const token = m[0];
    text(m.index);
    last = TOKEN.lastIndex;
    if (token.startsWith('<!')) { push({ comment: token }); continue; }
    if (token.startsWith('</')) {
      const name = token.slice(2, -1).trim().toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === name) { stack[i].close = token; stack.length = i; break; }
      }
      continue;
    }
    const tag = token.match(/^<([^\s/>]+)/)[1].toLowerCase();
    const node = { tag, open: token, close: '', children: [] };
    push(node);
    if (VOID.has(tag) || token.endsWith('/>')) continue;
    if (RAW.has(tag)) {
      const end = new RegExp(`</${tag}\\s*>`, 'ig');
      end.lastIndex = last;
      const found = end.exec(html);
      const stop = found ? found.index : html.length;
      node.children.push({ text: html.slice(last, stop) });
      node.close = found ? found[0] : '';
      last = found ? end.lastIndex : html.length;
      TOKEN.lastIndex = last;
      continue;
    }
    stack.push(node);
  }
  text(html.length);
  return rootNode;
}

const attr = (node, name) => node.open?.match(new RegExp(`\\s${name}(?:\\s*=\\s*"([^"]*)")?(?=[\\s/>])`))?.[1];
const has = (node, name) => new RegExp(`\\s${name}(?=[\\s=/>])`).test(node.open);
const hasCyr = (node) =>
  node.text !== undefined ? CYR.test(node.text) : node.comment === undefined && !['script', 'style'].includes(node.tag) && node.children.some(hasCyr);
const allInline = (node) => node.children.every((c) => c.text !== undefined || c.comment !== undefined || has(c, 'data-i18n-skip') || (INLINE.has(c.tag) && (c.tag === 'svg' || allInline(c))));
const isUnit = (node) => node.tag !== '#root' && node.children.some((c) => c.text !== undefined && CYR.test(c.text)) && allInline(node);

export function translateHtml(lang, html, ctx = {}) {
  if (lang === DEFAULT_LANG) return html;

  const openTag = (node, skip, nolink) => {
    let tag = node.open;
    if (node.tag === 'html') tag = tag.replace(/\slang="[^"]*"/, ` lang="${lang}"`);
    return tag.replace(ATTR, (m, name, eq, dq, sq) => {
      const raw = dq ?? sq ?? '';
      const n = name.toLowerCase();
      if (n === 'href' || n === 'action') {
        if (nolink || node.tag === 'link') return m;
        const value = decode(raw);
        const next = localizeHref(lang, value, ctx);
        return next === value ? m : `${name}="${encodeAttr(next)}"`;
      }
      if (skip || n === 'id' || n === 'class' || n === 'style' || n === 'src' || n === 'd' || !CYR.test(raw)) return m;
      const value = decode(raw);
      if (/^[[{]["[{]/.test(value)) return `${name}="${encodeAttr(JSON.stringify(translateJson(lang, JSON.parse(value), ctx)))}"`;
      return `${name}="${encodeAttr(tr(lang, value, ctx.where))}"`;
    });
  };

  const render = (node, skip, nolink) => {
    if (node.comment !== undefined) return node.comment;
    if (node.text !== undefined) {
      if (skip) return node.text;
      if (!CYR.test(node.text)) return formatNumbers(lang, node.text);
      return encodeText(tr(lang, decode(node.text), ctx.where));
    }
    if (node.tag === 'style') return node.open + node.children.map((c) => c.text).join('') + node.close;
    if (node.tag === 'script') {
      let body = node.children.map((c) => c.text).join('');
      const type = attr(node, 'type');
      if (type === 'application/ld+json' || type === 'application/json') {
        body = JSON.stringify(translateJson(lang, JSON.parse(body), ctx)).replace(/</g, '\\u003c');
      }
      return node.open + body + node.close;
    }
    const s = skip || has(node, 'data-i18n-skip');
    const n = nolink || has(node, 'data-i18n-nolink');
    const inner = !s && isUnit(node) ? unit(node, n) : node.children.map((c) => render(c, s, n)).join('');
    return openTag(node, s, n) + inner + node.close;
  };

  // Увесь вміст елемента як один рядок: теги стають заглушками, щоб перекладач міняв порядок слів.
  const unit = (node, nolink) => {
    const tags = [];
    const source = (children) => children.map((c) => {
      if (c.comment !== undefined) return '';
      if (c.text !== undefined) return decode(c.text);
      const i = tags.length;
      tags.push(c);
      if (c.tag === 'svg' || c.tag === 'code' || has(c, 'data-i18n-skip') || !hasCyr(c)) return `<${i}/>`;
      return `<${i}>${source(c.children)}</${i}>`;
    }).join('');
    const raw = source(node.children);
    const out = tr(lang, raw, ctx.where);
    if (out === raw) return node.children.map((c) => render(c, true, nolink)).join('');
    return out.split(/(<\/?\d+\/?>)/).map((part) => {
      const tag = part.match(/^<(\/)?(\d+)(\/)?>$/);
      if (!tag) return encodeText(part);
      const el = tags[Number(tag[2])];
      if (!el) return '';
      if (tag[3]) return render(el, false, nolink);
      return tag[1] ? el.close : openTag(el, false, nolink || has(el, 'data-i18n-nolink'));
    }).join('');
  };

  embedded = embeddedFor(lang, ctx.ukPath);
  const out = parseHtml(html).children.map((c) => render(c, false, false)).join('');
  embedded = [];
  // мовні OG-картинки: public/og/<мова>/<та сама назва>
  return out.replace(/\/og\/([\w-]+\.jpg)/g, (m, file) => (existsSync(path.join(root, 'public/og', lang, file)) ? `/og/${lang}/${file}` : m));
}
