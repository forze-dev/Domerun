// Бестіарій: хто в якому порталі водиться і які в нього ілюстрації. Числа беруться з wiki.json (npm run sync:wiki).
// Новий моб чи портал: додати запис у ENTRIES з `portal` і покласти PNG у src/assets/mobs/
// (`<art>.png`, а для мобів зі стилями під локацію `<art>-jungle.png`, `-desert`, `-winter`, `-forest`).
import type { ImageMetadata } from 'astro';
import { data, fmt, mmss, mobById, mobUrl, bossHp } from './wiki';

export const PORTALS: Record<number, string> = { 1: 'Корені Світу', 2: 'Попелисті Кузні', 3: 'Зоряна Безодня' };

export const THEMES = [
  { id: 'jungle', label: 'Джунглі', color: 'var(--jungle)' },
  { id: 'desert', label: 'Пустеля', color: 'var(--desert)' },
  { id: 'winter', label: 'Зима', color: 'var(--winter)' },
  { id: 'forest', label: 'Ліс', color: 'var(--forest)' },
] as const;

export type Group = 'mob' | 'elite' | 'room-boss' | 'final-boss';

interface Entry {
  id: string;
  group: Group;
  portal: number;
  /** ім’я файлу в src/assets/mobs без розширення й теми */
  art: string;
  themed?: boolean;
  desc: string;
  /** лише для карток без запису в wiki.json.mobs */
  name?: string;
  variant?: string;
  href?: string;
}

// Портал 1, версія 0.8.3: моби з вагою > 0 у кімнатах, еліти, боси кімнат 2 і 3, два фінальні боси.
const ENTRIES: Entry[] = [
  { id: 'rotwalker', group: 'mob', portal: 1, art: 'rotwalker', themed: true, desc: 'Основна маса орди й найшвидший моб кімнат. Біжить прямо на тебе та б’є зблизька.' },
  { id: 'bonebow', group: 'mob', portal: 1, art: 'bonebow', themed: true, desc: 'Тендітний скелет-лучник. Тримає дистанцію й стріляє, поки ти зайнятий кимось іншим.' },
  { id: 'leaper', group: 'mob', portal: 1, art: 'leaper', desc: 'Швидкий, із малим запасом HP. Зблизька стрибає приблизно на 3 блоки й кусає.' },
  { id: 'jelly', group: 'mob', portal: 1, art: 'jelly', desc: 'Повільний драглистий моб. Випускає отруйний газ, тож не підходь до нього впритул.' },
  { id: 'husk', group: 'mob', portal: 1, art: 'husk', themed: true, desc: 'Висушений родич Гнилоброда: помітно більше HP і сильніший удар.' },
  { id: 'hisser', group: 'mob', portal: 1, art: 'hisser', desc: 'Жива бомба: мало HP, але вибух найболючіший серед звичайних мобів. Убий його, поки не підійшов.' },
  { id: 'brewer', group: 'mob', portal: 1, art: 'brewer', desc: 'Кидає колби, що сповільнюють і труять, та лікує інших мобів.' },
  { id: 'brute', group: 'mob', portal: 1, art: 'brute', themed: true, desc: 'Важкий бугай у броні: твої постріли б’ють його слабше. Повільний, але удар найсильніший серед мобів ближнього бою.' },
  { id: 'elite-stone', group: 'elite', portal: 1, art: 'elite-stone', themed: true, name: 'Еліта', variant: 'кам’яне тіло', href: '/wiki/mobs/elites', desc: 'Міні-бос кімнати: жовте світіння, нік і смуга HP, великий запас HP і випадковий афікс.' },
  { id: 'elite-bone', group: 'elite', portal: 1, art: 'elite-bone', themed: true, name: 'Еліта', variant: 'кістяне тіло', href: '/wiki/mobs/elites', desc: 'Еліта може бути й на кістяному тілі. У кімнаті стільки еліт, який номер рівня рейду; монети за еліту отримує вся паті.' },
  { id: 'rb_pyro', group: 'room-boss', portal: 1, art: 'rb-pyro', href: '/wiki/bosses/pyro', desc: 'Магмове ядро в ковальському шоломі. Тримає дистанцію, б’є залпами вогняних куль і телепортується.' },
  { id: 'rb_weeper', group: 'room-boss', portal: 1, art: 'rb-weeper', href: '/wiki/bosses/weeper', desc: 'Кам’яна маска під склепінням. Скидає сльози-бомби, а її вогняну кулю можна відбити назад.' },
  { id: 'golem', group: 'final-boss', portal: 1, art: 'golem', href: '/wiki/bosses/golem', desc: 'Топче по колу, кидає брили, телепортується, а під кінець бою розсипається на менших големів.' },
  { id: 'warden', group: 'final-boss', portal: 1, art: 'warden', href: '/wiki/bosses/warden', desc: 'Сліпий Вартовий Глибин. Мчить по прямій, б’є звуковою хвилею, стріляє вибуховим снарядом і телепортується.' },
];

const files = import.meta.glob<{ default: ImageMetadata }>(['../assets/mobs/*.png', '../assets/boss-golem.png'], { eager: true });
const file = (name: string) =>
  files[name === 'golem' ? '../assets/boss-golem.png' : `../assets/mobs/${name}.png`]?.default;

export interface ArtVariant {
  id: string;
  label: string;
  color: string;
  img: ImageMetadata;
}

export interface Art {
  img?: ImageMetadata;
  themes: ArtVariant[];
}

export interface Card {
  id: string;
  group: Group;
  portal: number;
  name: string;
  variant?: string;
  href: string;
  desc: string;
  art: Art;
  stats: { label: string; value: string; wide?: boolean; gold?: boolean }[];
}

function artOf(e: Entry): Art {
  if (!e.themed) return { img: file(e.art), themes: [] };
  const themes = THEMES.flatMap((t) => {
    const img = file(`${e.art}-${t.id}`);
    return img ? [{ ...t, img }] : [];
  });
  return { img: themes[0]?.img, themes };
}

function statsOf(e: Entry): Card['stats'] {
  if (e.group === 'elite')
    return [
      { label: 'З’являється в кімнаті 1 / 2 / 3', value: data.rooms.map((r) => mmss(Math.round(r.eliteAt[0] * r.timerS))).join(' / '), wide: true },
      { label: 'Афіксів', value: String(data.elites.affixes.length) },
      { label: 'Монети рану, соло', value: String(data.config.eliteCoinsSolo), gold: true },
    ];
  if (e.group === 'final-boss') {
    const b = data.finalBosses[e.id as keyof typeof data.finalBosses];
    return [
      { label: 'HP, соло', value: bossHp(1).toLocaleString('uk-UA') },
      { label: 'Швидкість', value: `${fmt(b.speedBps, 1)} бл/с` },
      { label: 'Фаз', value: String(b.phases.length) },
      { label: 'Де', value: 'арена' },
    ];
  }
  const m = mobById(e.id);
  if (e.group === 'room-boss')
    return [
      { label: 'HP, рівень 1, соло (далі за місцем)', value: m.hpBase.toLocaleString('uk-UA') },
      { label: 'Швидкість', value: `${fmt(m.speedBps, 1)} бл/с` },
      { label: 'Де', value: `кімната ${m.firstRoom}` },
      { label: 'Монети рану, соло', value: String(data.config.rbCoinsSolo), gold: true },
    ];
  const hp = data.rooms.map((r, i) => fmt(m.hpRoom ? m.hpRoom[i] : m.hpBase * r.hpMult, 1));
  return [
    { label: 'HP у кімнатах 1 / 2 / 3', value: hp.join(' / '), wide: true },
    { label: 'Шкода, кімната 1', value: fmt(m.dmgBase * data.mobDamageScale, 1) },
    { label: 'Швидкість', value: `${fmt(m.speedBps, 1)} бл/с` },
    { label: 'З кімнати', value: String(m.firstRoom) },
    { label: 'Броня', value: m.armorPct ? `${m.armorPct} %` : 'немає' },
  ];
}

export const cards: Card[] = ENTRIES.map((e) => ({
  id: e.id,
  group: e.group,
  portal: e.portal,
  name: e.name ?? mobById(e.id).nameUk.replace(/'/g, '’'),
  variant: e.variant,
  href: e.href ?? mobUrl(e.id),
  desc: e.desc,
  art: artOf(e),
  stats: statsOf(e),
}));

export const cardById = (id: string) => cards.find((c) => c.id === id);
