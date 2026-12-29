import type { CollectionEntry } from 'astro:content';
import { getLocalized, type Localized } from '../i18n/content';
import type { ImageMetadata } from 'astro';
import wiki from '../data/wiki.json';
import iconQuests from '../assets/icon-quests.png';
import iconRooms from '../assets/icon-rooms.png';
import iconIsland from '../assets/icon-island.png';
import iconRoom from '../assets/icon-room.png';
import iconBoss from '../assets/icon-boss.png';
import ak47 from '../assets/guns/ak47.png';
import iconCase from '../assets/cases/sands/case.png';

export type WikiEntry = CollectionEntry<'wiki'>;
export type SectionId = WikiEntry['data']['section'];

export interface Section {
  id: SectionId;
  title: string;
  blurb: string;
  img?: ImageMetadata;
  accent: string;
}

export const SECTIONS: Section[] = [
  { id: 'start', title: 'Початок', blurb: 'Як зайти на сервер, команди, клавіші, чат, скіни, перший рейд, Telegram-бот і TikTok LIVE.', img: iconQuests, accent: 'var(--emerald)' },
  { id: 'run', title: 'Рейд', blurb: 'Рейд на 3 рівні, ступені Скрижалі, дари Мари, кімнати, бар із квестами, Тайником та ігровими автоматами, магазин, прокачка, серця, чекальня, монети, стяги й рекорди.', img: iconRooms, accent: 'var(--portal-text)' },
  { id: 'island', title: 'Острів', blurb: 'Купол, храм, Жрець і зброя на острові, рівень гравця, зима, смерть, гості, дуелі, шахти, ринок, квести, календар нагород і енергія.', img: iconIsland, accent: 'var(--gold)' },
  { id: 'weapons', title: 'Зброя', blurb: '17 стволів із цифрами з гри, прокачка кожного, гранати й коктейль Молотова.', img: ak47, accent: 'var(--emerald)' },
  { id: 'cases', title: 'Кейси', blurb: 'Кейси зі скінами зброї: звідки взяти кейс і ключ, як відкривається, шанси й скіни в 3D.', img: iconCase, accent: 'var(--portal-text)' },
  { id: 'mobs', title: 'Моби', blurb: 'Бестіарій, еліти й те, як моби з’являються в кімнаті.', img: iconRoom, accent: 'var(--danger)' },
  { id: 'bosses', title: 'Боси', blurb: '5 великих босів арен і 11 мінібосів кімнат: вміння, фази, HP за місцем і поради.', img: iconBoss, accent: 'var(--ember)' },
  { id: 'party', title: 'Паті', blurb: 'Гра вчотирьох: паті, запрошення на острів і що міняється з розміром групи.', accent: 'var(--winter)' },
];

export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id);

export const slugOf = (e: WikiEntry) => e.id.split('/').slice(1).join('/');
export const urlOf = (e: WikiEntry) => `/wiki/${e.data.section}/${slugOf(e)}`;
export const sectionUrl = (id: string) => `/wiki/${id}`;

/** Усі статті, відсортовані за розділом (як у SECTIONS), порядком і назвою. */
export async function getWikiEntries(lang = 'uk'): Promise<Localized<'wiki'>[]> {
  const all = await getLocalized('wiki', lang);
  const rank = (id: string) => SECTIONS.findIndex((s) => s.id === id);
  return all.sort(
    (a, b) =>
      rank(a.data.section) - rank(b.data.section) || a.data.order - b.data.order || (a.data.title ?? '').localeCompare(b.data.title ?? '', lang),
  );
}

export const data = wiki;
export type Weapon = (typeof wiki.weapons)[number];
export type Mob = (typeof wiki.mobs)[number];

/** Число в українському записі: кома замість крапки, без зайвих нулів. */
export function fmt(n: number, digits = 2): string {
  const r = Math.round(n * 10 ** digits) / 10 ** digits;
  return String(r).replace('.', ',');
}
/** Форма слова «постріл» для чисел: 1 постріл, 2-4 постріли, 5+ пострілів, дробові числа дають «пострілу». */
export function shotsWord(n: number): string {
  if (!Number.isInteger(n)) return 'пострілу';
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'постріл';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'постріли';
  return 'пострілів';
}
export const pct = (n: number, digits = 0) => `${fmt(n * 100, digits)} %`;
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export const CATEGORY: Record<string, string> = { pistol: 'Пістолет', smg: 'ПП', rifle: 'Автомат', shotgun: 'Дробовик', extra: 'Екстра' };
export const CATEGORY_PLURAL: Record<string, string> = { pistol: 'Пістолети', smg: 'ПП', rifle: 'Автомати', shotgun: 'Дробовики', extra: 'Екстра' };
export const FIRE_MODE: Record<string, string> = { hold: 'затиснути', click: 'клік', both: 'затиснути або клік' };
export const AMMO: Record<string, string> = { none: 'безкінечні', light: 'легкі', shell: 'шрот', heavy: 'важкі' };

export const weaponById = (id: string) => {
  const w = wiki.weapons.find((x) => x.id === id);
  if (!w) throw new Error(`wiki: немає зброї ${id}`);
  return w;
};
export const mobById = (id: string) => {
  const m = wiki.mobs.find((x) => x.id === id);
  if (!m) throw new Error(`wiki: немає моба ${id}`);
  return m;
};

/** Теоретична шкода за секунду: шкода x кількість шротин x темп. Без критів і промахів. */
export const dps = (w: Weapon) => w.damage * w.pellets * w.fireRate;
/**
 * Стійка шкода за секунду: один магазин, поділений на повний цикл. Перезарядка стартує в мить останнього пострілу
 * (WeaponEngine), тому стрільба займає (магазин - 1) / темп. Без критів, промахів і розкрутки.
 */
export const sustainedDps = (w: Weapon) => (w.damage * w.pellets * w.magazine) / ((w.magazine - 1) / w.fireRate + w.reloadS);
/** Уся шкода запасу: (магазин + запас) x шкода x шротини. null, якщо запас безкінечний. */
export const totalDamage = (w: Weapon) => (w.reserve < 0 ? null : (w.magazine + w.reserve) * w.damage * w.pellets);

/** Опис особливості стволів з поля behavior (формат ID:арг:арг) і інших полів. Лише те, що є в даних і в рішеннях власника. */
export function weaponTraits(w: Weapon): string[] {
  const t: string[] = [];
  const [id, a, b] = w.behavior.split(':');
  if (id === 'SPREAD_GROWTH') t.push(`розкид росте на ${fmt(Number(a), 1)}° за кожен постріл серії, до ${fmt(Number(b), 1)}°`);
  if (id === 'KNOCKBACK') t.push('відкидає моба, якого зачепила шротина');
  if (id === 'SPIN_UP') t.push(`розкрутка ${fmt(Number(a), 1)} с до першого пострілу, поки стріляєш, рух сповільнений`);
  if (w.pierce > 0) t.push(`прошиває ${w.pierce} ціль`);
  if (w.aoeRadius > 0) t.push(`шкода по площі, радіус ${fmt(w.aoeRadius, 1)} бл.`);
  if (w.projectile === 'rocket') t.push('ракета-снаряд');
  if (w.projectile === 'grenade') t.push('граната летить дугою');
  return t;
}

/** Частка спавну моба серед звичайних мобів кімнати (за вагами з balance/mobs.json), частка від 0 до 1. */
export function spawnShare(id: string, room: 1 | 2 | 3): number {
  const key = `r${room}` as 'r1' | 'r2' | 'r3';
  const total = wiki.mobs.filter((m) => m.kind === 'regular').reduce((s, m) => s + m.weights[key], 0);
  return mobById(id).weights[key] / total;
}

/** Мобів, що реально з’являються в кімнатах рейду (вага > 0 хоча б в одній із трьох). */
export const roomMobs = () => wiki.mobs.filter((m) => m.kind === 'regular' && (m.weights.r1 > 0 || m.weights.r2 > 0 || m.weights.r3 > 0));

/** HP фінального боса залежно від розміру паті: база x (1 + k x (n - 1)). */
export const bossHp = (players: number) => Math.round(wiki.finalBosses.golem.hpBase * (1 + wiki.config.partyBossHpK * (players - 1)));

export const guns = import.meta.glob<{ default: ImageMetadata }>('../assets/guns/*.png', { eager: true });
export const gunImg = (id: string) => {
  const f = guns[`../assets/guns/${id}.png`];
  if (!f) throw new Error(`Немає рендера ствола ${id}`);
  return f.default;
};

export const weaponUrl = (id: string) => `/wiki/weapons/${id.replace(/_/g, '-')}`;
export const mobUrl = (id: string) => `/wiki/mobs/${id.replace(/_/g, '-')}`;

/** Блоки з числами, які шаблон виводить після тексту статті (frontmatter `blocks`). */
export const BLOCK_TITLES: Record<string, string> = {
  'weapons-table': 'Таблиця зброї',
  'weapons-bars': 'Порівняння стволів',
  grenades: 'Граната й Молотов у цифрах',
  rooms: 'Кімнати в цифрах',
  'room-rewards': 'Нагороди за кімнати рівня',
  shop: 'Асортимент магазинів',
  'weapon-upgrades': 'Ціни покращень зброї',
  characteristics: 'Характеристики в цифрах',
  'raid-levels': 'Рівні рейду в цифрах',
  'raid-rewards': 'Нагорода за боса рівня',
  mines: 'Шахтар: рівні й ціни',
  'mine-drops': 'Що видобуває звичайна шахта',
  'mine-slots': 'Звичайна шахта 10 рівня: час на обраний предмет',
  'mine-special': 'Майстерня ремісника та їжа',
  'daily-quests': 'Щоденні квести: повний список',
  quests: 'Разові квести',
  'bar-quests': 'Усі квести бару',
  'holiday-prices': 'Ціни новорічних скінів',
  'case-list': 'Усі кейси',
  'case-skins': 'Скіни з кейса',
  'case-odds': 'Шанси',
  'level-steps': 'Досвід на рівень',
  'level-xp': 'Досвід за заняття',
  armor: 'Броня в цифрах',
  armory: 'Деталі й незерит',
  'armory-ammo': 'Набої зі столу',
  'bestiary-mobs': 'Звичайні моби',
  'bestiary-elites': 'Еліти',
  'bestiary-room-bosses': 'Боси кімнат',
  'bestiary-final-bosses': 'Фінальні боси',
  'elite-affixes': 'Афікси еліт',
  'party-scaling': 'Паті в цифрах',
  'boss-golem': 'Атаки Голема в цифрах',
  'boss-warden': 'Атаки Вардена в цифрах',
  'boss-skills': 'Вміння й фази в цифрах',
  'big-hp': 'HP великих босів за ареною й паті',
  'mini-hp': 'HP мінібосів за місцем і паті',
};
export const blockSlug = (id: string) => `b-${id}`;

/** Рядок про кількість статей: 1 стаття, 2-4 статті, 5+ статей. */
export const articles = (n: number) => {
  const m10 = n % 10;
  const m100 = n % 100;
  const w = m100 >= 11 && m100 <= 14 ? 'статей' : m10 === 1 ? 'стаття' : m10 >= 2 && m10 <= 4 ? 'статті' : 'статей';
  return `${n} ${w}`;
};

const ATTACK_LABEL: Record<string, string> = {
  melee: 'б’є в ближньому бою', ranged: 'стріляє з лука', melee_leap: 'стрибає на гравця', explode: 'підривається поруч',
  ranged_potion: 'кидає колби', ranged_fireball: 'пускає вогняні кулі',
};

/** Назва статті: для зброї й мобів з wiki.json, для решти з frontmatter. */
export function titleOf(e: WikiEntry): string {
  if (e.data.title) return e.data.title;
  if (e.data.kind === 'weapon' && e.data.ref) return weaponById(e.data.ref).nameUk;
  if (e.data.kind === 'mob' && e.data.ref) return mobById(e.data.ref).nameUk;
  throw new Error(`wiki: стаття ${e.id} без title`);
}

/** Опис для SEO й списків. Для зброї й мобів збирається з цифр гри, щоб не дублювати їх у markdown. */
export function descOf(e: WikiEntry): string {
  if (e.data.description) return e.data.description;
  if (e.data.kind === 'weapon' && e.data.ref) {
    const w = weaponById(e.data.ref);
    const dmg = w.pellets > 1 ? `${w.damage}×${w.pellets}` : String(w.damage);
    const reserve = w.reserve < 0 ? 'безкінечний запас' : `запас ${w.reserve}`;
    return `${w.nameUk} у Domerun: ${CATEGORY[w.category].toLowerCase()}, шкода ${dmg}, ${fmt(w.fireRate, 1)} ${shotsWord(Number(fmt(w.fireRate, 1).replace(',', '.')))} за секунду, магазин ${w.magazine}, ${reserve}, ${w.id === wiki.sidearm ? 'стартова зброя' : `ціна ${w.price} монет`}.`;
  }
  if (e.data.kind === 'mob' && e.data.ref) {
    const m = mobById(e.data.ref);
    const hp = m.hpRoom ? m.hpRoom : data.rooms.map((r) => m.hpBase * r.hpMult);
    return `${m.nameUk}: ${ATTACK_LABEL[m.attack] ?? 'моб'}. HP ${hp.map((x) => fmt(x, 1)).join(' / ')} у кімнатах 1, 2, 3, швидкість ${fmt(m.speedBps, 1)} бл/с, з’являється з кімнати ${m.firstRoom}.`;
  }
  throw new Error(`wiki: стаття ${e.id} без description`);
}
