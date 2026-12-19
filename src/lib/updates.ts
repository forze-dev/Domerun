import { getCollection, type CollectionEntry } from 'astro:content';

export type UpdateEntry = CollectionEntry<'updates'>;

export const CATEGORIES = {
  mechanic: { label: 'Нова механіка', short: 'Механіка' },
  balance: { label: 'Баланс', short: 'Баланс' },
  fix: { label: 'Виправлення', short: 'Фікси' },
} as const;
export type Category = keyof typeof CATEGORIES;

/** Від новішої версії до старішої. */
export async function getUpdates(): Promise<UpdateEntry[]> {
  const all = await getCollection('updates');
  return all.sort((a, b) => b.data.version.localeCompare(a.data.version, undefined, { numeric: true }));
}

/** Дата без часу, у UTC: у frontmatter лише день. */
const dateFmt = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (d: Date) => dateFmt.format(d);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
