<div align="center">

# Domerun

**Сайт гри Domerun — рогалик-шутера на сервері Minecraft**

Острів під куполом · забіги через кімнати хвиль мобів · 17 стволів із прокачкою · рейд на 5 рівнів · паті до 4 гравців

[![Astro](https://img.shields.io/badge/Astro-7-FF5D01?logo=astro&logoColor=white)](https://astro.build)
![Node](https://img.shields.io/badge/Node-22%2B-339933?logo=node.js&logoColor=white)
![Static](https://img.shields.io/badge/сайт-статичний-2ea44f)
![Version](https://img.shields.io/badge/гра-0.10.0-7c3aed)

</div>

---

## Що це

Статичний сайт гри: головна з презентацією, вікі, історія оновлень і події. Без бекенду й адмінки — увесь контент лежить у Markdown і JSON у репозиторії, сайт збирається в чистий HTML.

| Розділ | Що там |
|---|---|
| **Головна** | що за гра, шлях забігу, біоми, острів, боси, FAQ |
| **Вікі** | 60+ статей: початок гри, ран і рейд, зброя й прокачка, моби й боси, острів, паті |
| **Оновлення** | загальна сторінка й окрема сторінка кожної версії з таблицею «було → стало» |
| **Події** | анонси й історія подій сервера |

## Як зайти в гру

Адреса сервера — на головній сторінці та у вікі: «Як зайти». Клієнт Minecraft Java 1.21.6 або новіший, при вході прийміть ресурс-пак.

## Стек

- [Astro 7](https://astro.build) — статична генерація, content collections для вікі й оновлень
- Власні стилі без UI-фреймворків, анімації на CSS scroll-driven
- Шрифти самохостяться (Onest, JetBrains Mono, Tektur)
- SEO: canonical, Open Graph, sitemap, robots, `llms.txt` / `llms-full.txt`
- Пошук по вікі на клієнті, без зовнішніх сервісів

## Запуск локально

Потрібен **Node 22.12+**.

```bash
npm install
npm run dev        # http://localhost:4321
```

Збірка й перегляд збірки:

```bash
npm run build      # готовий сайт у dist/
npm run preview    # http://localhost:4321
```

Адреса сайту для canonical / OG / sitemap — змінна `SITE_URL` (типово `https://domerun.com`).

## Структура

```
src/
  pages/          сторінки: головна, вікі, оновлення, події, llms.txt, robots
  content/
    wiki/         статті вікі (Markdown), по розділах: start, run, weapons, mobs, bosses, island, party
    updates/      сторінка на кожну версію гри
    events/       події
  data/           game.json, wiki.json — числа гри (зброя, моби, боси, ціни)
  sections/       блоки головної
  components/     спільні компоненти, блоки вікі з таблицями
  styles/         токени й глобальні стилі
public/           іконки, OG-зображення
scripts/          синхронізація даних із репозиторію гри, рендер ілюстрацій
art/              готові ілюстрації
```

## Дані гри

Числа на сайті (шкода й ціни зброї, HP мобів і босів, прокачка, нагороди) не пишуться руками: їх генерують `npm run sync` і `npm run sync:wiki` з балансу гри. Скрипти очікують поруч репозиторій гри (`../docs`, `../plugin`); без нього сайт збирається з уже збережених `src/data/*.json`.

## Додати статтю або оновлення

1. Створіть `.md` у `src/content/wiki/<розділ>/` або `src/content/updates/` — поля frontmatter див. у сусідніх файлах і `src/content.config.ts`.
2. `npm run build` — Astro перевірить frontmatter і зібере сторінку.

## Правове

Domerun — неофіційний проєкт, не пов'язаний із Mojang Studios чи Microsoft. Minecraft — торгова марка Mojang Synergies AB. Гра й сайт оригінальні: власні назви, арт і механіки.
