import type { APIRoute } from 'astro';
import { getUpdates } from '../../../lib/updates';
import { SITE } from '../../../config';
import { langPaths, withLang } from '../../../i18n/config.mjs';
import { tr, localizeHref } from '../../../i18n/engine.mjs';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const getStaticPaths = langPaths;

export const GET: APIRoute = async ({ site, params }) => {
  const lang = params.lang ?? 'uk';
  const updates = await getUpdates(lang);
  const origin = new URL('/', site).href.replace(/\/$/, '');
  const home = origin + withLang('', lang);
  const t = (s: string) => tr(lang, s, 'rss');
  const items = updates
    .map((u) => {
      const link = origin + localizeHref(lang, `/updates/${u.id}`);
      return `    <item>
      <title>${esc(`${u.data.version}: ${u.data.title}`)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${u.data.date.toUTCString()}</pubDate>
      <description>${esc(u.data.summary)}</description>
    </item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(t(`${SITE.name}: оновлення`))}</title>
    <link>${home}/updates</link>
    <description>${esc(t(`Історія оновлень сервера ${SITE.name}`))}</description>
    <language>${lang}</language>
    <atom:link href="${home}/updates/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
