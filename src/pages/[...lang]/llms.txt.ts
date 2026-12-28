import type { APIRoute } from 'astro';
import { buildLlms } from '../../lib/llms';
import { langPaths } from '../../i18n/config.mjs';

export const getStaticPaths = langPaths;

export const GET: APIRoute = async ({ site, params }) =>
  new Response(await buildLlms(site!, false, params.lang ?? 'uk'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
