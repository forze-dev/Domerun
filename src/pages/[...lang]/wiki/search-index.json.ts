import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { getWikiEntries, urlOf, sectionById, BLOCK_TITLES, titleOf, descOf } from '../../../lib/wiki';
import { langPaths } from '../../../i18n/config.mjs';
import { tr, localizeHref } from '../../../i18n/engine.mjs';
import { anchorsOf } from '../../../i18n/anchors';

export const getStaticPaths = langPaths;

export const GET: APIRoute = async ({ params, site }) => {
  const lang = params.lang ?? 'uk';
  const anchors = await anchorsOf(lang);
  const entries = await getWikiEntries(lang);
  const docs = await Promise.all(
    entries.map(async (e) => {
      const { headings } = await render(e);
      return {
        t: titleOf(e),
        d: descOf(e),
        u: urlOf(e),
        s: sectionById(e.data.section)!.title,
        k: [...e.data.keywords, e.data.ref ?? '', ...headings.map((h) => h.text), ...e.data.blocks.map((b) => tr(lang, BLOCK_TITLES[b], 'search-index'))].join(' '),
      };
    }),
  );
  const ctx = { anchors, origin: site?.origin, where: 'search-index' };
  const out = lang === 'uk' ? docs : docs.map((d) => ({
    t: tr(lang, d.t, ctx.where),
    d: tr(lang, d.d, ctx.where),
    u: localizeHref(lang, d.u, ctx),
    s: tr(lang, d.s, ctx.where),
    k: d.k,
  }));
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
