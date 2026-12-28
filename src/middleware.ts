import { defineMiddleware } from 'astro:middleware';
import { DEFAULT_LANG, langOf, basePath } from './i18n/config.mjs';
import { translateHtml } from './i18n/engine.mjs';
import { anchorsOf } from './i18n/anchors';

// Працює під час збірки (сайт статичний): сторінки /en і /ru перекладаються після рендеру.
// Українські сторінки повертаються без жодних змін.
export const onRequest = defineMiddleware(async (context, next) => {
  const lang = langOf(context.url.pathname);
  if (lang === DEFAULT_LANG) return next();
  const anchors = await anchorsOf(lang);
  const response = await next();
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  const ukPath = basePath(context.url.pathname);
  const html = translateHtml(lang, await response.text(), {
    anchors,
    ukPath,
    origin: context.site?.origin,
    where: context.url.pathname,
  });
  return new Response(html, { status: response.status, headers: response.headers });
});
