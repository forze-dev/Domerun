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
    start: z.coerce.date(),
    end: z.coerce.date(),
    link: z.string().optional(),
    // Необов'язково: списки для сторінки події. Опис, правила й дати можна також писати markdown-текстом під frontmatter.
    rewards: z.array(z.string()).default([]),
    rules: z.array(z.string()).default([]),
  }),
});

// Вікі: markdown у src/content/wiki/<розділ>/<slug>.md. Числа беруться з src/data/wiki.json (npm run sync:wiki).
const wiki = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/wiki' }),
  schema: z.object({
    /** Для зброї й мобів не пишеться: бере назву й опис із src/data/wiki.json */
    title: z.string().optional(),
    description: z.string().optional(),
    section: z.enum(['start', 'run', 'island', 'weapons', 'mobs', 'bosses', 'party']),
    order: z.number().default(100),
    kind: z.enum(['article', 'weapon', 'mob', 'boss', 'table']).default('article'),
    /** id зброї або моба в wiki.json */
    ref: z.string().optional(),
    /** Блоки з числами з гри, які шаблон виводить після тексту */
    blocks: z.array(z.string()).default([]),
    keywords: z.array(z.string()).default([]),
  }),
});

export const collections = { updates, events, wiki };
