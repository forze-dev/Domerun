import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { getWikiEntries, urlOf, sectionById, BLOCK_TITLES, titleOf, descOf } from '../../lib/wiki';

export const GET: APIRoute = async () => {
  const entries = await getWikiEntries();
  const docs = await Promise.all(
    entries.map(async (e) => {
      const { headings } = await render(e);
      return {
        t: titleOf(e),
        d: descOf(e),
        u: urlOf(e),
        s: sectionById(e.data.section)!.title,
        k: [...e.data.keywords, e.data.ref ?? '', ...headings.map((h) => h.text), ...e.data.blocks.map((b) => BLOCK_TITLES[b])].join(' '),
      };
    }),
  );
  return new Response(JSON.stringify(docs), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
