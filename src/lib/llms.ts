// Текст для /llms.txt і /llms-full.txt. Збирається з реального контенту сайту: FAQ, вікі, оновлення, події, дані гри.
import { HUB_PATH, SERVER_ADDRESS, SITE, STREAM_PATH } from '../config';
import { GIFTS, STREAM, STREAM_FAQ, WHEEL } from '../data/streaming';
import { FAQ, POSITIONING } from '../data/faq';
import { nyFaq, chosenSkins } from '../data/event-ny';
import game from '../data/game.json';
import { SECTIONS, getWikiEntries, urlOf, sectionUrl, titleOf, descOf, data, CATEGORY, FIRE_MODE, fmt } from './wiki';
import { getUpdates, isoDate } from './updates';
import { getEventGroups } from './events';
import { tr, localizeHref } from '../i18n/engine.mjs';
import { anchorsOf } from '../i18n/anchors';
import { withLang, LANGS, LANG_NAME } from '../i18n/config.mjs';

export async function buildLlms(site: URL, full: boolean, lang = 'uk'): Promise<string> {
  const anchors = await anchorsOf(lang);
  const abs = (p: string) => new URL(localizeHref(lang, p, { anchors }), site).href;
  const t = (s: string) => tr(lang, s, 'llms');
  const [allEntries, allUpdates, events] = await Promise.all([getWikiEntries(lang), getUpdates(lang), getEventGroups(lang)]);
  // без перекладу стаття в іншу мову не йде
  const entries = allEntries.filter((e) => e.translated);
  const updates = allUpdates.filter((u) => u.translated);
  // посилання всередині markdown від кореня сайту -> абсолютні
  // у перекладі якорі лишаються українськими (як в оригіналі), тож їх треба перекласти й для посилань у межах статті
  const links = (md: string, self: string) =>
    md
      .replace(/\]\((\/[^)\s]*)\)/g, (_, p) => `](${abs(p)})`)
      .replace(/\]\((#[^)\s]*)\)/g, (m, hash) => (lang === 'uk' ? m : `](${abs(self + hash)})`));
  // картинки в статтях мають шляхи всередині src: у текст для LLM вони не йдуть
  const noImages = (md: string) => md.replace(/^!\[[^\]]*\]\([^)]*\)\r?\n(\r?\n)?/gm, '');
  // заголовки вкладеного документа опускаємо на `by` рівнів, код не чіпаємо
  const demote = (md: string, by: number) =>
    md
      .split(/(```[\s\S]*?```)/)
      .map((part, i) => (i % 2 ? part : part.replace(/^(#{1,4}) /gm, (_, h) => `${'#'.repeat(Math.min(6, h.length + by))} `)))
      .join('');

  const out: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${t(POSITIONING)} ${t(`Адреса сервера: ${SERVER_ADDRESS}. Minecraft Java Edition ${SITE.mcVersion}, клієнт від ${SITE.minClient}.`)} ${t('Мова сервера: українська. Сайт: українською, англійською й російською.')}`,
    '',
    t(`Domerun — оригінальна гра на сервері Minecraft Java. Гравець живе на власному острові, стає в портал і йде в рейд: три рівні, на кожному три кімнати з ордами мобів, магазин із прокачкою зброї й характеристик і великий бос у кінці (їх п’ять, тасуються щорейду), у кімнатах необов’язкові мінібоси (їх одинадцять). Зараз на сервері версія ${game.version}, стволів: ${game.weapons.length}, життів у рейді: ${game.hearts}. Моди не потрібні: ресурс-пак сервер віддає сам.`),
    '',
    t('The Binding of Isaac, Doom і Vampire Survivors згадуються лише як порівняння жанру. Сервер не пов’язаний із цими іграми та їхніми авторами. NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.'),
    '',
  ];

  if (!full) {
    const page = (title: string, path: string, about: string) => `- [${t(title)}](${abs(path)}): ${t(about)}`;
    out.push(
      t('## Сторінки'),
      '',
      page('Головна', '/', 'що це за сервер, арсенал, боси, як зайти, FAQ'),
      page('Minecraft-сервер із TikTok LIVE', STREAM_PATH, 'подарунки глядачів стають мобами й босами, підписка дає припас, лайки кличуть мобів, підключення, таблиця ефектів, ризики, FAQ'),
      page('Minecraft-сервер для стрімерів', HUB_PATH, 'що стрімити на Domerun, які платформи підтримуються, бот для ефіру, з чого почати'),
      page('Як зайти на сервер', '/wiki/start/how-to-join', 'адреса, версія, ресурс-пак, реєстрація'),
      page('Вікі', '/wiki', 'довідник по грі'),
      `${page('Оновлення', '/updates', 'історія версій сервера')} ([RSS](${abs('/updates/rss.xml')}))`,
      page('Події', '/events', 'дати, правила й нагороди подій сервера'),
      page('Повний текст сайту для LLM', '/llms-full.txt', 'FAQ, усі статті вікі й оновлення одним файлом'),
      ...LANGS.filter((l) => l !== lang).map((l) => `- [${LANG_NAME[l as keyof typeof LANG_NAME]}](${new URL(withLang('/llms.txt', l), site).href})`),
      '',
    );
    for (const s of SECTIONS) {
      out.push(`## ${t('Вікі')}: ${t(s.title)}`, '', `- [${t(`${s.title}, усі статті`)}](${abs(sectionUrl(s.id))}): ${t(s.blurb)}`);
      for (const e of entries.filter((x) => x.data.section === s.id)) out.push(`- [${t(titleOf(e))}](${abs(urlOf(e))}): ${t(descOf(e))}`);
      out.push('');
    }
    out.push(t('## Оновлення'), '');
    for (const u of updates) out.push(`- [${u.data.version}: ${u.data.title}](${abs(`/updates/${u.id}`)}) (${isoDate(u.data.date)}): ${u.data.summary}`);
    out.push('');
    if (events.all.length) {
      out.push(t('## Події'), '');
      for (const e of events.all) out.push(`- [${t(e.data.title)}](${abs(`/events/${e.id}`)}): ${t(e.data.summary)}`);
      out.push('');
    }
    return out.join('\n');
  }

  out.push('## FAQ', '');
  for (const g of FAQ) for (const it of g.items) out.push(`### ${t(it.q)}`, '', t(it.a), '', ...(it.link ? [`[${t(it.link.label)}](${abs(it.link.href)})`, ''] : []));

  out.push(
    t('## TikTok LIVE на сервері'),
    '',
    `URL: ${abs(STREAM_PATH)}`,
    '',
    t(`Подарунки й підписки глядачів TikTok LIVE стають подіями в грі стрімера. Без модів і програми-моста, пароль TikTok не потрібен, нік один раз схвалює адмін. Інші платформи (Twitch, YouTube, Kick) не інтегровані. Domerun не пов’язаний із TikTok.`),
    '',
    t('| Подарунок | Ціна, монет TikTok | У рейді | На острові |'),
    '|---|---|---|---|',
    ...GIFTS.map((g) => `| ${t(g.name)} | ${g.price ?? t('безкоштовно')} | ${t(g.raid)} | ${t(g.island)} |`),
    '',
    `${t('Рулетка (подарунок 99–100 монет), шанси:')} ${WHEEL.map((w) => `${t(w.raid)}${w.note ? ` (${t(w.note)})` : ''} ${t(`${w.chance} %, на острові:`)} ${t(w.island)}`).join('; ')}.`,
    '',
    t(`Підписка дає стрімеру гранату, аптечку або молотов, один раз за стрім від глядача. Кожні ${STREAM.likeStep} лайків одного глядача кличуть моба з його ніком, лайки рахуються з моменту підключення, з одного повідомлення TikTok не більше ${STREAM.likeMax} мобів.`),
    '',
    t('За мобів від подарунків у данжі платять монети рейду, як за звичайних: моб 1, еліта 30 соло або 60 на паті, мінібос 60 або 100, великий бос 100, 150 і 200 на рівнях 1, 2 і 3. Дропу, цукерок, квестів і статистики немає, на острові монет теж.'),
    '',
    t(`Живих мобів від подарунків не більше ${STREAM.maxGiftMobs}, одночасно на сервері до ${STREAM.maxStreams} ефірів.`),
    '',
  );
  for (const f of STREAM_FAQ) out.push(`### ${t(f.q)}`, '', t(f.a), '', ...(f.link ? [`[${t(f.link.label)}](${abs(f.link.href)})`, ''] : []));

  out.push(t('## Зброя в цифрах'), '', t(`Дані балансу гри, версія ${data.version}.`), '');
  out.push(t('| Ствол | Клас | Шкода | Шротин | Пострілів/с | Магазин | Перезарядка, с | Стрільба | Ціна, монет рейду |'), '|---|---|---|---|---|---|---|---|---|');
  for (const w of data.weapons)
    out.push(`| ${t(w.nameUk)} | ${t(CATEGORY[w.category])} | ${w.damage} | ${w.pellets} | ${t(fmt(w.fireRate, 1))} | ${w.magazine} | ${t(fmt(w.reloadS, 1))} | ${t(FIRE_MODE[w.fireMode])} | ${w.id === data.sidearm ? t('стартовий') : w.price} |`);
  out.push('');

  out.push(t('## Вікі'), '');
  for (const s of SECTIONS) {
    for (const e of entries.filter((x) => x.data.section === s.id)) {
      out.push(`### ${t(s.title)}: ${t(titleOf(e))}`, '', `URL: ${abs(urlOf(e))}`, '', t(descOf(e)), '');
      const body = e.body?.trim();
      if (body) out.push(demote(links(noImages(body), urlOf(e)), 2), '');
    }
  }

  out.push(t('## Оновлення'), '');
  for (const u of updates) {
    out.push(`### ${t(`Версія ${u.data.version}`)} (${isoDate(u.data.date)}): ${u.data.title}`, '', `URL: ${abs(`/updates/${u.id}`)}`, '', u.data.summary, '');
    if (u.data.changes.length) out.push(...u.data.changes.map((c) => `- ${c.label}: ${c.from} → ${c.to}`), '');
    const body = u.body?.trim();
    if (body) out.push(demote(links(noImages(body), `/updates/${u.id}`), 2), '');
  }

  if (events.all.length) {
    out.push(t('## Події'), '');
    for (const e of events.all) {
      out.push(`### ${t(e.data.title)}`, '', `URL: ${abs(`/events/${e.id}`)}`, '', `${e.data.start?.toISOString() ?? t('дату старту ще не названо')} — ${e.data.end.toISOString()}`, '', t(e.data.summary), '');
      const body = e.body?.trim();
      if (body) out.push(demote(links(noImages(body), `/events/${e.id}`), 2), '');
      // новорічна сторінка тримає текст у даних, а не в markdown
      if (e.id === 'new-year-2027') {
        out.push(t('#### 17 новорічних скінів, які обрали гравці'), '', ...chosenSkins(e.data.winners).map((s) => `- ${t(s.gunName)}: ${t(`«${s.name}»`)}. ${t(s.look)} ${t(`Ціна: льодяники ${s.price.cane}, шкарпетки ${s.price.stocking}, іграшки ${s.price.ornament}`)}`), '');
        for (const f of nyFaq) out.push(`#### ${t(f.q)}`, '', t(f.a), '');
      }
    }
  }
  return out.join('\n');
}
