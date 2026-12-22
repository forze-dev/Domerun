// Адреса сервера для блоку «Як зайти» (публікуємо за рішенням власника). Та сама адреса вписана в текст
// src/content/wiki/start/how-to-join.md: при зміні правити обидва місця.
export const SERVER_ADDRESS = '149.50.101.237:25949';

// Бот сервера в Telegram (посилання у футері).
export const TG_BOT = 'domerun_bot';

// Telegram розробника сервера (футер і сторінки для стрімерів).
export const DEV_TG = 'forzeoldgg';

// Сторінки для стрімерів: хаб і лендинг TikTok LIVE.
export const HUB_PATH = '/streaming';
export const STREAM_PATH = '/streaming/tiktok';

export const SITE = {
  name: 'Domerun',
  title: 'Domerun: український Minecraft-сервер, рогалик-шутер',
  description:
    'Перший український майнкрафт-сервер у дусі Isaac, Doom і Vampire Survivors: рогалик-шутер, 17 стволів із прокачкою, рейд на 3 рівні, орди мобів, 16 босів, кооп до 4. Java, версія 26.3.',
  themeColor: '#14111F',
  mcVersion: '26.3',
  minClient: '1.21.6',
} as const;

export const NAV = [
  { label: 'Гра', href: '/#run' },
  { label: 'Зброя', href: '/#arsenal' },
  { label: 'Боси', href: '/#bosses' },
  { label: 'Вікі', href: '/wiki' },
  { label: 'Оновлення', href: '/updates' },
  { label: 'Події', href: '/events' },
  { label: 'Стрімерам', href: HUB_PATH },
] as const;
