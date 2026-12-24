// @ts-check
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// lastmod для sitemap: дата оновлення з frontmatter, для решти сторінок дата останнього коміту їхнього вихідника.
// Час файлу (на свіжому клоні це час клонування) лише запасний варіант, коли git недоступний.
/** @param {string} p */
const src = (p) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));
/** @param {string} p @returns {number} */
const mtime = (p) => {
  if (!existsSync(p)) return 0;
  try {
    const t = Date.parse(execFileSync('git', ['log', '-1', '--format=%cI', '--', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    if (t) return t;
  } catch {}
  const s = statSync(p);
  if (!s.isDirectory()) return s.mtimeMs;
  return Math.max(0, ...readdirSync(p).filter((f) => !f.startsWith('_')).map((f) => mtime(`${p}/${f}`)));
};
/** @param {string} id */
const updateDate = (id) => {
  const m = readFileSync(src(`content/updates/${id}.md`), 'utf8').match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
  return m ? Date.parse(m[1]) : 0;
};
/** @param {string} path */
const lastmod = (path) => {
  const [a, b, c] = path.split('/').filter(Boolean);
  let t = 0;
  if (!a) t = Math.max(mtime(src('pages/index.astro')), mtime(src('sections')), mtime(src('data')));
  else if (a === 'wiki') t = c ? mtime(src(`content/wiki/${b}/${c}.md`)) : mtime(src(b ? `content/wiki/${b}` : 'content/wiki'));
  else if (a === 'updates')
    t = b
      ? updateDate(b)
      : Math.max(...readdirSync(src('content/updates')).filter((f) => /^[^_].*\.md$/.test(f)).map((f) => updateDate(f.slice(0, -3))));
  else if (a === 'streaming') t = Math.max(mtime(src(b ? `pages/streaming/${b}.astro` : 'pages/streaming.astro')), mtime(src('components/streaming')), mtime(src('data/streaming.ts')));
  else if (b === 'new-year-2027') t = Math.max(mtime(src(`content/events/${b}.md`)), mtime(src(`pages/events/${b}.astro`)), mtime(src('components/event')), mtime(src('data/event-ny.ts')));
  else if (a === 'events') t = b ? mtime(src(`content/events/${b}.md`)) : Math.max(mtime(src('pages/events.astro')), mtime(src('content/events')));
  return t ? new Date(t).toISOString() : undefined;
};

// Адреса сайту для canonical, OG, robots та sitemap. Змінна SITE_URL, якщо задана, має пріоритет.
const site = process.env.SITE_URL || 'https://domerun.com';

// Розділи-заглушки «Скоро»: noindex і не в sitemap. Коли розділ готовий, прибрати його звідси.
const soon = [];

const font = (name, cssVariable, weights, fallbacks) => ({
  name,
  cssVariable,
  weights,
  styles: /** @type {['normal']} */ (['normal']),
  subsets: /** @type {[string, ...string[]]} */ (['latin', 'cyrillic']),
  fallbacks,
  provider: fontProviders.fontsource(),
});

export default defineConfig({
  site,
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (page) => !soon.includes(new URL(page).pathname.replace(/\/$/, '')),
      serialize: (item) => ({ ...item, lastmod: lastmod(new URL(item.url).pathname) }),
    }),
  ],
  fonts: [
    // Шрифт заголовків, свій woff2 (ліцензія поруч із файлом).
    {
      name: 'Tektur',
      cssVariable: '--font-display',
      fallbacks: ['sans-serif'],
      provider: fontProviders.local(),
      options: {
        variants: [{ src: ['./src/assets/fonts/tektur-700.woff2'], weight: 700, style: 'normal' }],
      },
    },
    font('Onest', '--font-body', ['100 900'], ['sans-serif']),
    font('JetBrains Mono', '--font-mono', ['100 800'], ['monospace']),
  ],
});
