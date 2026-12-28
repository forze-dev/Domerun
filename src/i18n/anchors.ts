// Якорі заголовків у перекладі інші, ніж в оригіналі. Зіставляємо їх за порядком заголовків,
// тому перекладач лишає посилання такими, як в українському файлі.
import { getCollection, render } from 'astro:content';
import { TRANSLATED } from './config.mjs';
import { urlOfEntry, getTranslations } from './content';

const cache = new Map<string, Promise<Map<string, Map<string, string>>>>();

async function build(lang: string) {
  const map = new Map<string, Map<string, string>>();
  for (const name of ['wiki', 'updates'] as const) {
    const originals = await getCollection(name);
    for (const tr of await getTranslations(name, lang)) {
      const uk = originals.find((e) => e.id === tr.id);
      if (!uk) continue;
      const a = (await render(uk as any)).headings;
      const b = (await render(tr)).headings;
      map.set(urlOfEntry(name, tr.id), new Map(a.map((h, i) => [h.slug, b[i]?.slug ?? h.slug])));
    }
  }
  return map;
}

export function anchorsOf(lang: string) {
  if (!TRANSLATED.includes(lang)) return Promise.resolve(new Map());
  if (!import.meta.env.PROD) return build(lang);
  if (!cache.has(lang)) cache.set(lang, build(lang));
  return cache.get(lang)!;
}
