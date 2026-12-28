// Мови сайту. Українська без префікса (усі старі адреси без змін), en і ru під /en та /ru.
export const DEFAULT_LANG = 'uk';
export const LANGS = ['uk', 'en', 'ru'];
export const TRANSLATED = ['en', 'ru'];
export const X_DEFAULT = 'en';
export const OG_LOCALE = { uk: 'uk_UA', en: 'en_US', ru: 'ru_RU' };
export const DATE_LOCALE = { uk: 'uk-UA', en: 'en-US', ru: 'ru-RU' };
export const SWITCH_LABEL = { uk: 'UA', en: 'EN', ru: 'RU' };
export const LANG_NAME = { uk: 'Українська', en: 'English', ru: 'Русский' };

/** Шлях без .html, /index і кінцевої скісної. */
export const cleanPath = (pathname) =>
  pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/(.)\/$/, '$1') || '/';

export const langOf = (pathname) => {
  const head = pathname.split('/')[1]?.replace(/\.html$/, '');
  return TRANSLATED.includes(head) ? head : DEFAULT_LANG;
};

/** /en/wiki -> /wiki, /en -> / */
export const basePath = (pathname) => {
  const p = cleanPath(pathname);
  return langOf(p) === DEFAULT_LANG ? p : p.replace(/^\/(en|ru)/, '') || '/';
};

/** /wiki + en -> /en/wiki, / + ru -> /ru */
export const withLang = (path, lang) =>
  lang === DEFAULT_LANG ? path : path === '/' ? `/${lang}` : `/${lang}${path}`;

/** Для getStaticPaths маршрутів [...lang]. */
export const langPaths = () => LANGS.map((l) => ({ params: { lang: l === DEFAULT_LANG ? undefined : l } }));
