#!/usr/bin/env node
// Перевірка перекладів.
//
//   npm run check:i18n                 збірка + усі перевірки; падає, якщо чогось не перекладено
//   npm run check:i18n -- --partial    те саме, але статті без файлу перекладу лише попередження
//   node scripts/check-i18n.mjs wiki/run/skryzhal updates/0.17.0
//                                      тільки файли перекладу цих статей (без збірки, за секунду)
//   node scripts/check-i18n.mjs --files wiki     усі статті вікі (так само updates, events)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { LANGS, TRANSLATED, X_DEFAULT, langOf, basePath, withLang, LANG_NAME } from '../src/i18n/config.mjs';
import { hasPage, translationFile, LANDING_EVENTS } from '../src/i18n/pages.mjs';
import { parseHtml, MISSING_DIR } from '../src/i18n/engine.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const partial = args.includes('--partial');
const filesOnly = args.includes('--files'); // без перевірки зібраного сайту
const only = args.filter((a) => !a.startsWith('--')).map((a) => a.replace(/\\/g, '/').replace(/^src\/content(-\w\w)?\//, '').replace(/\.md$/, ''));

const errors = new Map(); // група -> рядки
const warnings = new Map();
const add = (map, group, line) => (map.get(group) ?? map.set(group, []).get(group)).push(line);
const fail = (group, line) => add(errors, group, line);
const warn = (group, line) => add(warnings, group, line);

const CYR = /[\u0400-\u04FF]/;
const UK_ONLY = /[іїєґІЇЄҐ]/;

// ---------- файли контенту ----------
function walk(dir, ext = '.md') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name), ext) : e.name.endsWith(ext) ? [path.join(dir, e.name)] : [],
  );
}
const idsOf = (lang, collection) => {
  const dir = path.join(root, lang === 'uk' ? 'src/content' : `src/content-${lang}`, collection);
  return walk(dir).filter((f) => !path.basename(f).startsWith('_')).map((f) => path.relative(dir, f).replace(/\\/g, '/').replace(/\.md$/, ''));
};
function read(file) {
  const src = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m ? { data: YAML.parse(m[1]) ?? {}, body: m[2] } : { data: {}, body: src };
}

const dataStrings = (d) =>
  [d.title, d.summary, d.description, ...(d.keywords ?? []), ...(d.rewards ?? []), ...(d.rules ?? []),
    ...(d.changes ?? []).flatMap((c) => [c.label, c.from, c.to])].filter((s) => typeof s === 'string');

const targets = (body) => [...body.matchAll(/\]\(\s*<?([^)\s>]+)/g), ...body.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => decodeURI(m[1])).sort();
const headings = (body) => body.replace(/```[\s\S]*?```/g, '').split('\n').filter((l) => /^#{1,6} /.test(l)).map((l) => l.match(/^#+/)[0].length).join(',');

/** Числа тексту без адрес посилань, у спільному записі (крапка, без пробілів у тисячах). */
function numbers(lang, text) {
  let s = text.replace(/\]\([^)]*\)/g, ']').replace(/\b(?:href|src)="[^"]*"/g, '');
  s = lang === 'en' ? s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1') : s.replace(/(?<![\w-])(\d{1,3})[\u00a0\u202f ](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.');
  return (s.match(/\d+(?:\.\d+)*/g) ?? []).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}
const diff = (a, b) => {
  const rest = [...b];
  const missing = a.filter((x) => { const i = rest.indexOf(x); if (i < 0) return true; rest.splice(i, 1); return false; });
  return { missing, extra: rest };
};

function checkFile(collection, id) {
  const ukFile = translationFile('uk', collection, id);
  if (!existsSync(ukFile)) return fail('Немає оригіналу', `${collection}/${id}: нема ${path.relative(root, ukFile)}`);
  const uk = read(ukFile);
  for (const lang of TRANSLATED) {
    const file = translationFile(lang, collection, id);
    const name = `${lang} ${collection}/${id}`;
    if (!existsSync(file)) {
      if (collection === 'events' && LANDING_EVENTS.includes(id)) continue;
      (partial ? warn : fail)('Нема перекладу', name);
      continue;
    }
    let tr;
    try { tr = read(file); } catch (e) { fail('Зламаний frontmatter', `${name}: ${e.message.split('\n')[0]}`); continue; }
    const allowed = ['title', 'description', 'keywords', 'summary', 'changes', 'rewards', 'rules'];
    for (const key of Object.keys(tr.data)) if (!allowed.includes(key)) fail('Зайве поле у frontmatter', `${name}: ${key} (береться з українського файлу)`);
    for (const key of ['title', 'description', 'summary']) if (uk.data[key] && !tr.data[key]) fail('Нема поля', `${name}: ${key}`);
    for (const key of ['changes', 'rewards', 'rules', 'keywords']) {
      const n = uk.data[key]?.length ?? 0;
      const m = tr.data[key]?.length ?? 0;
      if (key === 'keywords' ? n && !m : n !== m) fail('Список іншої довжини', `${name}: ${key}: в оригіналі ${n}, у перекладі ${m}`);
    }
    if (uk.body.trim() && !tr.body.trim()) fail('Порожнє тіло', name);
    const text = [...dataStrings(tr.data), tr.body.replace(/\]\([^)]*\)/g, ']')].join('\n');
    for (const line of text.split('\n')) {
      if (lang === 'en' && CYR.test(line)) fail('Кирилиця в en', `${name}: ${line.trim().slice(0, 90)}`);
      if (lang === 'ru' && UK_ONLY.test(line)) fail('Українські літери в ru', `${name}: ${line.trim().slice(0, 90)}`);
    }
    // ключові слова пишуться під пошук своєю мовою, їхні числа не звіряються
    const flat = (l, f) => numbers(l, [...dataStrings({ ...f.data, keywords: [] }), f.body].join('\n'));
    const n = diff(flat('uk', uk), flat(lang, tr));
    if (n.missing.length || n.extra.length) fail('Числа не збігаються', `${name}: бракує [${n.missing.join(' ')}], зайві [${n.extra.join(' ')}]`);
    // знімок інтерфейсу своєю мовою (назва-en.png замість назва-uk.png) рахується тим самим зображенням
    const sameShot = (s) => s.replace(new RegExp(`(assets/.+)-${lang}\\.(png|jpe?g|webp)$`), '$1-uk.$2');
    const l = diff(targets(uk.body), targets(tr.body).map(sameShot));
    if (l.missing.length || l.extra.length) fail('Посилання й картинки не як в оригіналі', `${name}: бракує [${l.missing.join(' ')}], зайві [${l.extra.join(' ')}]`);
    if (headings(uk.body) !== headings(tr.body)) fail('Заголовки не як в оригіналі (рівні ##, ###)', `${name}: ${headings(uk.body)} / ${headings(tr.body)}`);
  }
}

const COLLECTIONS = ['wiki', 'updates', 'events'];
for (const collection of COLLECTIONS) {
  const uk = idsOf('uk', collection);
  for (const lang of TRANSLATED) for (const id of idsOf(lang, collection)) if (!uk.includes(id)) fail('Переклад без оригіналу', `${lang} ${collection}/${id}`);
  for (const id of uk) {
    const key = `${collection}/${id}`;
    // аргумент: колекція (wiki), папка (wiki/run) або стаття (updates/0-17-0)
    const wanted = !only.length || only.some((o) => key === o || key.startsWith(`${o}/`));
    if (wanted) checkFile(collection, id);
  }
}
const known = COLLECTIONS.flatMap((c) => idsOf('uk', c).map((id) => `${c}/${id}`));
for (const o of only) if (!known.some((key) => key === o || key.startsWith(`${o}/`))) fail('Немає оригіналу', o);

// ---------- зібраний сайт ----------
if (!only.length && !filesOnly) checkDist(path.join(root, 'dist'));

function checkDist(dist) {
  if (!existsSync(dist)) return fail('Нема збірки', 'спершу npm run build');

  // рядки інтерфейсу без перекладу (пише рушій під час збірки)
  for (const lang of TRANSLATED) {
    const file = path.join(MISSING_DIR, `missing-${lang}.jsonl`);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
      const { key, where } = JSON.parse(line);
      fail(`Нема в словнику src/i18n/${lang}.json`, `${JSON.stringify(key)}  (${where})`);
    }
  }

  // у списках статті без перекладу лишаються українськими: такі рядки не помилка мови
  const ukOnly = new Set();
  for (const collection of COLLECTIONS) {
    for (const id of idsOf('uk', collection)) {
      if (TRANSLATED.every((l) => existsSync(translationFile(l, collection, id)))) continue;
      for (const s of dataStrings({ ...read(translationFile('uk', collection, id)).data, keywords: [] })) ukOnly.add(s);
    }
  }
  const known = [...ukOnly].filter((s) => CYR.test(s) && s.length > 3).sort((a, b) => b.length - a.length);
  const language = (lang, value, where) => {
    // назви мов пишуться своєю мовою
    let s = Object.values(LANG_NAME).reduce((v, name) => v.split(name).join(''), value);
    // короткий заголовок прощається лише цілим рядком, інакше він сховає неперекладений інтерфейс
    for (const k of known) if (s.trim() === k || (k.length >= 12 && s.includes(k))) s = s.split(k).join('');
    if (lang === 'en' && CYR.test(s)) fail('Кирилиця на /en', `${where}: ${value.trim().slice(0, 90)}`);
    if (lang === 'ru' && UK_ONLY.test(s)) fail('Українські літери на /ru', `${where}: ${value.trim().slice(0, 90)}`);
  };

  const fileFor = (p) => {
    const clean = p === '/' ? '/index' : p.replace(/\/$/, '');
    return [clean, `${clean}.html`, `${clean}/index.html`].map((c) => path.join(dist, c)).find((f) => existsSync(f) && statSync(f).isFile());
  };
  const pages = new Map();
  for (const file of walk(dist, '.html')) {
    const rel = '/' + path.relative(dist, file).replace(/\\/g, '/');
    const url = rel.replace(/\.html$/, '').replace(/\/index$/, '') || '/';
    if (/^\/(app|map)(\/|$)/.test(url)) continue; // міні-ап і карта: не сторінки сайту трьома мовами
    const page = { url, ids: new Set(), links: [], alternates: new Map(), texts: [], lang: '', noindex: false };
    const visit = (node, silent) => {
      if (node.comment !== undefined) return;
      if (node.text !== undefined) { if (!silent && node.text.trim()) page.texts.push(node.text); return; }
      const attrs = Object.fromEntries([...(node.open ?? '').matchAll(/\s([^\s"'>/=]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));
      if (node.tag === 'html') page.lang = attrs.lang;
      if (attrs.id) page.ids.add(attrs.id);
      if (node.tag === 'meta' && attrs.name === 'robots' && attrs.content.includes('noindex')) page.noindex = true;
      if (node.tag === 'link' && attrs.hreflang) page.alternates.set(attrs.hreflang, attrs.href);
      if (node.tag === 'a' && attrs.href) page.links.push(attrs.href.replace(/&amp;/g, '&'));
      // перемикач мови, підказка й цитати іншою мовою
      const quiet = silent || 'data-i18n-nolink' in attrs || (attrs.lang && node.tag !== 'html' && attrs.lang !== page.lang);
      if (!quiet) for (const a of ['alt', 'title', 'aria-label', 'placeholder', 'content']) if (attrs[a]) page.texts.push(attrs[a]);
      if (node.tag === 'script') {
        if (/json/.test(attrs.type ?? '')) page.texts.push(node.children.map((c) => c.text).join(''));
        return;
      }
      if (node.tag === 'style') return;
      node.children.forEach((c) => visit(c, quiet));
    };
    visit(parseHtml(readFileSync(file, 'utf8')), false);
    pages.set(url, page);
  }

  for (const page of pages.values()) {
    const lang = langOf(page.url);
    const is404 = /(^|\/)404$/.test(page.url);
    if (page.lang !== lang) fail('Неправильний <html lang>', `${page.url}: ${page.lang}`);
    if (lang !== 'uk') for (const t of page.texts) language(lang, t, page.url);

    for (const href of page.links) {
      const [target, hash] = href.split('#');
      if (target && (!target.startsWith('/') || target.startsWith('//') || /^\/(_vercel|api)\//.test(target))) continue;
      const clean = target.split('?')[0];
      if (clean && !fileFor(clean)) { fail('Биті посилання', `${page.url} -> ${href}`); continue; }
      if (!hash) continue;
      const dest = clean ? pages.get(clean.replace(/(.)\/$/, '$1')) : page;
      if (dest && !dest.ids.has(decodeURIComponent(hash))) fail('Биті якорі', `${page.url} -> ${href}`);
    }

    if (is404 || page.noindex) continue;
    const base = basePath(page.url);
    const expected = LANGS.filter((l) => hasPage(l, base));
    for (const l of [...expected, 'x-default']) {
      const href = page.alternates.get(l);
      if (!href) { fail('Нема hreflang', `${page.url}: ${l}`); continue; }
      const other = new URL(href).pathname.replace(/(.)\/$/, '$1');
      const want = withLang(base, l === 'x-default' ? (expected.includes(X_DEFAULT) ? X_DEFAULT : 'uk') : l);
      if (other !== want) fail('Неправильний hreflang', `${page.url}: ${l} -> ${other}, треба ${want}`);
      else if (!pages.has(other)) fail('hreflang на неіснуючу сторінку', `${page.url}: ${other}`);
    }
  }

  for (const lang of TRANSLATED) {
    for (const file of walk(path.join(dist, lang), '').filter((f) => /\.(txt|xml|json)$/.test(f))) {
      const name = path.relative(dist, file).replace(/\\/g, '/');
      const src = readFileSync(file, 'utf8');
      // у пошуку стаття без перекладу веде на український оригінал і лишається українською
      const lines = name.endsWith('search-index.json')
        ? JSON.parse(src).filter((d) => d.u.startsWith(`/${lang}/`)).map((d) => JSON.stringify(d))
        : src.split(/\n|(?<=},)/);
      for (const line of lines) language(lang, line, name);
    }
  }
}

// ---------- звіт ----------
const LIMIT = args.includes('--all') ? Infinity : 15;
for (const [title, map] of [['УВАГА', warnings], ['ПОМИЛКА', errors]]) {
  for (const [group, lines] of map) {
    console.log(`\n${title}: ${group} (${lines.length})`);
    for (const line of lines.slice(0, LIMIT)) console.log(`  ${line}`);
    if (lines.length > LIMIT) console.log(`  … ще ${lines.length - LIMIT} (усе: --all)`);
  }
}
const total = [...errors.values()].reduce((n, l) => n + l.length, 0);
console.log(total ? `\ncheck:i18n: помилок ${total}` : '\ncheck:i18n: все гаразд');
process.exit(total ? 1 : 0);
