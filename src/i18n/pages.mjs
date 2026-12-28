// Які сторінки є якою мовою. Шаблонні сторінки є завжди; стаття, оновлення й подія з текстом
// мають мовну версію лише тоді, коли лежить файл перекладу src/content-<мова>/...
import { existsSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_LANG, LANGS } from './config.mjs';

const root = process.cwd();
/** Події з власною сторінкою-шаблоном (тексти в компонентах, переклад файлу не обов'язковий). */
export const LANDING_EVENTS = ['new-year-2027'];

export const translationFile = (lang, collection, id) =>
  path.join(root, lang === DEFAULT_LANG ? 'src/content' : `src/content-${lang}`, collection, `${id}.md`);

/** Чи є сторінка з українською адресою ukPath мовою lang. */
export function hasPage(lang, ukPath) {
  if (lang === DEFAULT_LANG) return true;
  const article = ukPath.match(/^\/wiki\/([^/]+)\/([^/]+)$/);
  if (article) return existsSync(translationFile(lang, 'wiki', `${article[1]}/${article[2]}`));
  const update = ukPath.match(/^\/updates\/([^/]+)$/);
  if (update && !update[1].includes('.')) return existsSync(translationFile(lang, 'updates', update[1]));
  const event = ukPath.match(/^\/events\/([^/.]+)$/);
  if (event && !LANDING_EVENTS.includes(event[1])) return existsSync(translationFile(lang, 'events', event[1]));
  return true;
}

export const langsOf = (ukPath) => LANGS.filter((l) => hasPage(l, ukPath));
