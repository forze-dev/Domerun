import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { existsSync, readdirSync } from 'node:fs';
import { z } from 'astro/zod';

// Файли, назва яких починається з "_", у колекції не потрапляють (шаблони).
const updates = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/updates' }),
  schema: z.object({
    version: z.string(),
    date: z.coerce.date(),
    title: z.string(),
    summary: z.string(),
    // Необов'язково: типи змін для фільтра на /updates (mechanic = нова механіка, balance = баланс, fix = виправлення).
    categories: z.array(z.enum(['mechanic', 'balance', 'fix'])).default([]),
    changes: z
      .array(
        z.object({
          label: z.string(),
          from: z.string(),
          to: z.string(),
          kind: z.enum(['buff', 'nerf', 'change']).default('change'),
        }),
      )
      .default([]),
  }),
});

// Поки подій немає (лише шаблон _shablon.md), glob-завантажувач пише попередження «No files found».
// Тоді підставляємо порожній завантажувач. Читати події треба через getEvents() з src/lib/events.ts.
const hasEvents = existsSync('./src/content/events') && readdirSync('./src/content/events').some((f) => /^[^_].*\.md$/.test(f));
const events = defineCollection({
  loader: hasEvents ? glob({ pattern: '**/[^_]*.md', base: './src/content/events' }) : { name: 'events-empty', load: async () => {} },
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    /** Немає лише в подій із власною сторінкою (landing), поки дата невідома: тоді стан «скоро» */
    start: z.coerce.date().optional(),
    end: z.coerce.date(),
    /** Власна сторінка src/pages/events/<id>.astro замість шаблону [slug].astro */
    landing: z.boolean().default(false),
    /** Підсумок голосування: { ствол: id скіна } */
    winners: z.record(z.string(), z.string()).default({}),
    link: z.string().optional(),
    // Необов'язково: списки для сторінки події. Опис, правила й дати можна також писати markdown-текстом під frontmatter.
    rewards: z.array(z.string()).default([]),
    rules: z.array(z.string()).default([]),
  }).refine((e) => e.start || e.landing, { message: 'Події без власної сторінки потрібен start' }),
});

// Вікі: markdown у src/content/wiki/<розділ>/<slug>.md. Числа беруться з src/data/wiki.json (npm run sync:wiki).
const wiki = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/wiki' }),
  schema: z.object({
    /** Для зброї й мобів не пишеться: бере назву й опис із src/data/wiki.json */
    title: z.string().optional(),
    description: z.string().optional(),
    section: z.enum(['start', 'run', 'island', 'weapons', 'cases', 'mobs', 'bosses', 'party']),
    order: z.number().default(100),
    kind: z.enum(['article', 'weapon', 'mob', 'boss', 'table', 'case']).default('article'),
    /** id зброї, моба чи кейса в wiki.json */
    ref: z.string().optional(),
    /** Блоки з числами з гри, які шаблон виводить після тексту */
    blocks: z.array(z.string()).default([]),
    keywords: z.array(z.string()).default([]),
  }),
});

const hasMd = (dir: string) => existsSync(dir) && readdirSync(dir, { recursive: true }).some((f) => /(^|[\\/])[^_\\/][^\\/]*\.md$/.test(String(f)));

// Переклади: src/content-en і src/content-ru, ті самі відносні шляхи, що й в оригіналу.
// Лише тексти; дати, порядок, блоки, числа гри й усе інше беруться з українського файлу.
const translation = (name: string, lang: string) =>
  defineCollection({
    loader: hasMd(`./src/content-${lang}/${name}`)
      ? glob({ pattern: '**/[^_]*.md', base: `./src/content-${lang}/${name}` })
      : { name: 'translation-empty', load: async () => {} },
    schema: z
      .object({
        title: z.string().optional(),
        description: z.string().optional(),
        summary: z.string().optional(),
        keywords: z.array(z.string()).optional(),
        changes: z.array(z.object({ label: z.string(), from: z.string(), to: z.string() }).strict()).optional(),
        rewards: z.array(z.string()).optional(),
        rules: z.array(z.string()).optional(),
      })
      .strict(),
  });

export const collections = {
  updates,
  events,
  wiki,
  'updates-en': translation('updates', 'en'),
  'updates-ru': translation('updates', 'ru'),
  'events-en': translation('events', 'en'),
  'events-ru': translation('events', 'ru'),
  'wiki-en': translation('wiki', 'en'),
  'wiki-ru': translation('wiki', 'ru'),
};
