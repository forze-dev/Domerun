// Адреса сервера для блоку «Як зайти» (публікуємо за рішенням власника). Та сама адреса вписана в текст
// src/content/wiki/start/how-to-join.md: при зміні правити обидва місця.
export const SERVER_ADDRESS = 'mc.domerun.com';

// Наша сторінка на monicore (моніторинг серверів): віджет і голосування в блоці «Як зайти».
export const MONICORE = { id: '893', url: 'https://monicore.com.ua/server/893/domerun/' };

// Бот сервера в Telegram (посилання у футері).
export const TG_BOT = 'domerun_bot';

// Telegram розробника сервера (футер і сторінки для стрімерів).
export const DEV_TG = 'forzeoldgg';

// Сторінки для стрімерів: хаб і лендинг TikTok LIVE.
export const HUB_PATH = '/streaming';
export const STREAM_PATH = '/streaming/tiktok';

// Сторінка поповнення /shop.
export const SHOP = {
  // Посилання на гривневу Банку monobank, вигляду https://send.monobank.ua/jar/XXXXXXXX. Воно публічне, не секрет.
  // Якщо порожнє, кнопка оплати неактивна.
  jarUrl: 'https://send.monobank.ua/jar/6TV7KhBv4T',
  // Ціни в ігровому магазині (рубіни). Мають збігатися з грою. 1 рубін = 1 гривня.
  vipPrice: 49,
  vipDays: 30,
  keyPrice: 10,
  quick: [10, 49, 100, 200, 500],
  amount: 49, // коли в адресі суми нема
  // Межі платежу в Банку, грн (написані на її сторінці).
  minAmount: 10,
  maxAmount: 29999,
} as const;

export const SITE = {
  name: 'Domerun',
  title: 'Domerun: український Minecraft-сервер, рогалик-шутер',
  description:
    'Перший український майнкрафт-сервер у дусі Isaac, Doom і Vampire Survivors: рогалик-шутер, 17 стволів із прокачкою, рейд на 3 рівні, орди мобів, 16 босів, кооп до 4. Java, версія 26.3.',
  themeColor: '#14111F',
  mcVersion: '26.3',
  minClient: '1.21.6',
} as const;

// Новорічний вигляд сайту: значок у вкладці, смужка події та трохи снігу на головній. Час київський (взимку +02:00).
// Браузер сам звіряє дату до першого малювання, тож після until сайт стане звичайним без нової публікації.
export const SEASON = {
  from: Date.parse('2026-12-01T00:00:00+02:00'),
  until: Date.parse('2027-01-15T00:00:00+02:00'),
} as const;
/** Сезон на мить збірки: який вигляд лежить у HTML без скриптів. */
export const WINTER = Date.now() >= SEASON.from && Date.now() < SEASON.until;

export const NAV = [
  { label: 'Гра', href: '/#run' },
  { label: 'Зброя', href: '/#arsenal' },
  { label: 'Боси', href: '/#bosses' },
  // 3D-карта куполів (public/map, дані з сервера гри): не сторінка Astro, мови префіксом не має
  { label: 'Карта', en: 'Map', href: '/map' },
  { label: 'Вікі', href: '/wiki' },
  { label: 'Оновлення', href: '/updates' },
  { label: 'Події', href: '/events' },
  { label: 'Стрімерам', href: HUB_PATH },
  // en тут, а не в словнику: там «Магазин» це Magazine з таблиці зброї
  { label: 'Магазин', en: 'Shop', href: '/shop' },
] as const;
export const navLabel = (item: (typeof NAV)[number], lang: string) => (lang === 'en' && 'en' in item ? item.en : item.label);
