import { getCollection, type CollectionEntry } from 'astro:content';

export type EventEntry = CollectionEntry<'events'>;
export type EventState = 'active' | 'upcoming' | 'past';

export const stateOf = (e: EventEntry, now = Date.now()): EventState =>
  e.data.end.getTime() <= now ? 'past' : !e.data.start || e.data.start.getTime() > now ? 'upcoming' : 'active';

/** Стан голосування: скоро, триває, завершено. Рахується від одного поля start. */
export type VoteState = 'soon' | 'live' | 'done';
export const voteEnd = (e: EventEntry) =>
  e.data.voteEnd ?? (e.data.start && e.data.voteHours ? new Date(e.data.start.getTime() + e.data.voteHours * 3600e3) : undefined);
export const voteState = (e: EventEntry, now = Date.now()): VoteState => {
  const end = voteEnd(e);
  return !e.data.start || !end || now < e.data.start.getTime() ? (now >= e.data.end.getTime() ? 'done' : 'soon') : now < end.getTime() ? 'live' : 'done';
};
/** Атрибути для scripts/vote.ts: сторінка перемикає стан сама, без перезбірки. */
export const voteAttrs = (e: EventEntry) => ({
  'data-vote': voteState(e),
  'data-start': e.data.start?.toISOString(),
  'data-end': voteEnd(e)?.toISOString(),
  'data-until': e.data.end.toISOString(),
});

// Поки в src/content/events немає жодної події (лише шаблон _shablon.md), getCollection пише в консоль
// попередження «collection does not exist or is empty». Тому порожню папку перевіряємо самі.
const eventFiles = import.meta.glob('../content/events/[!_]*.md');

/** Усі події з колекції; порожній масив без попередження, якщо подій немає. */
export const getEvents = async (): Promise<EventEntry[]> =>
  Object.keys(eventFiles).length ? getCollection('events') : [];

/** Розкладає події на активні, майбутні й минулі (стан на момент збірки). */
export async function getEventGroups() {
  const now = Date.now();
  const all = await getEvents();
  const byStart = (a: EventEntry, b: EventEntry) => (a.data.start ?? a.data.end).getTime() - (b.data.start ?? b.data.end).getTime();
  return {
    all,
    active: all.filter((e) => stateOf(e, now) === 'active').sort((a, b) => a.data.end.getTime() - b.data.end.getTime()),
    upcoming: all.filter((e) => stateOf(e, now) === 'upcoming').sort(byStart),
    past: all.filter((e) => stateOf(e, now) === 'past').sort((a, b) => byStart(b, a)),
  };
}

const f = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('uk-UA', { timeZone: 'Europe/Kyiv', ...opts });
const dayFmt = f({ day: 'numeric', month: 'long' });
const dayYearFmt = f({ day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const formatDay = (d: Date) => dayFmt.format(d);
export const formatDayYear = (d: Date) => dayYearFmt.format(d);
export const formatDateTime = (d: Date) => `${dayFmt.format(d)}, ${timeFmt.format(d)}`;
