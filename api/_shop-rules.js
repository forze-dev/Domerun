// Правила поповнення, спільні для сторінки /shop і функції api/shop.js (файл з "_" Vercel не публікує як функцію).
// Секретів тут немає.

export const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
/** Скільки рубінів в одному товарі Tebex. Сервер може перебити змінною TEBEX_PACK_SIZE. */
export const PACK = 10;
export const MIN_AMOUNT = 10;
export const MAX_AMOUNT = 5000;
export const DEFAULT_AMOUNT = 50;
export const QUICK_AMOUNTS = [10, 50, 100, 200, 500];

/** Ціле число рубінів із рядка чи числа; null, якщо це не воно. */
export function parseAmount(value) {
  const text = typeof value === 'number' ? String(value) : value;
  return typeof text === 'string' && /^\d{1,7}$/.test(text) ? Number(text) : null;
}

/** Вгору до цілої пачки, у межах [мінімум, максимум]: { packs, rubies }. */
export function toPacks(amount, pack = PACK, min = MIN_AMOUNT, max = MAX_AMOUNT) {
  const low = Math.ceil(min / pack);
  const high = Math.max(low, Math.floor(max / pack));
  const packs = Math.min(high, Math.max(low, Math.ceil(amount / pack)));
  return { packs, rubies: packs * pack };
}

/** Адреса сторінки оплати: лише https і лише домени Tebex. */
export function isTebexUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && /(^|\.)tebex\.io$/.test(url.hostname);
  } catch {
    return false;
  }
}
