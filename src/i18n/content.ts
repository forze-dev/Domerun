// Колекції потрібною мовою: дані української, поверх них поля з файлу перекладу (і його тіло).
import { getCollection, type CollectionEntry } from 'astro:content';
import { DEFAULT_LANG } from './config.mjs';
import { keep } from './engine.mjs';

export const urlOfEntry = (name: 'wiki' | 'updates' | 'events', id: string) => `/${name}/${id}`;

type Name = 'wiki' | 'updates' | 'events';
export type Localized<N extends Name> = CollectionEntry<N> & { translated: boolean };

const files = import.meta.glob('../content-{en,ru}/**/[!_]*.md');
/** Записи колекції перекладів; порожня не читається, щоб не було попереджень «does not exist». */
export async function getTranslations(name: Name, lang: string): Promise<any[]> {
  const prefix = `../content-${lang}/${name}/`;
  return Object.keys(files).some((f) => f.startsWith(prefix)) ? ((await getCollection(`${name}-${lang}` as any)) as any[]) : [];
}

/** Віддає рушію тексти, які вже потрібною мовою (або свідомо лишаються українськими без перекладу). */
function keepTexts(lang: string, data: any, url: string) {
  keep(
    lang,
    [...(data.rewards ?? []), ...(data.rules ?? []), ...(data.keywords ?? []), ...(data.changes ?? []).flatMap((c: any) => [c.label, c.from, c.to])],
    [data.title, data.summary, data.description],
    url,
  );
}

/** Усі записи колекції. Без перекладу лишається український запис із translated: false. */
export async function getLocalized<N extends Name>(name: N, lang: string): Promise<Localized<N>[]> {
  const originals = (await getCollection(name)) as CollectionEntry<N>[];
  if (lang === DEFAULT_LANG) return originals.map((e) => ({ ...e, translated: true }));
  const translations = new Map((await getTranslations(name, lang)).map((e) => [e.id, e]));
  return originals.map((uk: any) => {
    const tr = translations.get(uk.id);
    if (!tr) {
      keepTexts(lang, uk.data, urlOfEntry(name, uk.id)); // в списках лишається українським, доки нема перекладу
      return { ...uk, translated: false };
    }
    const data = { ...uk.data };
    for (const [key, value] of Object.entries(tr.data)) {
      if (value === undefined || (Array.isArray(value) && value.length === 0)) continue;
      data[key] = key === 'changes' ? uk.data.changes.map((c: any, i: number) => ({ ...c, ...(value as any)[i] })) : value;
    }
    keepTexts(lang, tr.data, urlOfEntry(name, uk.id));
    return { ...tr, collection: tr.collection, data, translated: true };
  });
}
