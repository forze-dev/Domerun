// Бестіарій: хто в якому порталі водиться і які в нього ілюстрації. Числа беруться з wiki.json (npm run sync:wiki).
// Новий моб чи портал: додати запис у ENTRIES з `portal` і покласти PNG у src/assets/mobs/
// (`<art>.png`, а для мобів зі стилями під локацію `<art>-jungle.png`, `-desert`, `-winter`, `-forest`).
import type { ImageMetadata } from 'astro';
import { data, fmt, mmss, mobById, mobUrl, type Mob } from './wiki';
import { BOSSES, bossArt, bossUrl, hpSummary } from './bosses';

export const PORTALS: Record<number, string> = { 1: 'Корені Світу', 2: 'Попелисті Кузні', 3: 'Зоряна Безодня' };

export const THEMES = [
  { id: 'jungle', label: 'Джунглі', color: 'var(--jungle)' },
  { id: 'desert', label: 'Пустеля', color: 'var(--desert)' },
  { id: 'winter', label: 'Зима', color: 'var(--winter)' },
  { id: 'forest', label: 'Ліс', color: 'var(--forest)' },
] as const;

/** Моби Скрижалі (0.17.0): з якого ступеня моб з’являється в кімнатах. У звичайному спавні їх нема (ваги нульові). */
export const TIER_MOBS: Record<string, string> = { shieldbearer: 'I', tusker: 'II', frost_archer: 'III', warlock: 'IV', bandit: 'V' };

/** Шкода моба в кімнаті 1 / 2 / 3: власна по кімнатах (`dmgRoom`), інакше базова з множником кімнати. */
export const mobDmg = (m: Mob, r: number) =>
  (('dmgRoom' in m && m.dmgRoom ? (m.dmgRoom as number[])[r] : m.dmgBase * data.rooms[r].dmgMult)) * data.mobDamageScale;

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
  /** готовий арт (боси з lib/bosses.ts) */
  img?: ImageMetadata;
}

// Портал 1, версія 0.12.0: моби з вагою > 0 у кімнатах, еліти, 11 мінібосів кімнат і 5 великих босів арен.
const ENTRIES: Entry[] = [
  { id: 'rotwalker', group: 'mob', portal: 1, art: 'rotwalker', themed: true, desc: 'Основна маса орди й найшвидший моб кімнат. Біжить прямо на тебе та б’є зблизька.' },
  { id: 'bonebow', group: 'mob', portal: 1, art: 'bonebow', themed: true, desc: 'Тендітний скелет-лучник. Тримає дистанцію й стріляє, поки ти зайнятий кимось іншим.' },
  { id: 'leaper', group: 'mob', portal: 1, art: 'leaper', desc: 'Швидкий павук із малим запасом HP. Біжить за тобою, стрибає й кусає.' },
  { id: 'jelly', group: 'mob', portal: 1, art: 'jelly', desc: 'Повільний драглистий моб. Випускає отруйний газ, тож не підходь до нього впритул.' },
  { id: 'husk', group: 'mob', portal: 1, art: 'husk', themed: true, desc: 'Висушений родич Гнилоброда: помітно більше HP і сильніший удар.' },
  { id: 'hisser', group: 'mob', portal: 1, art: 'hisser', desc: 'Жива бомба: мало HP, але вибух найболючіший серед звичайних мобів. Убий його, поки не підійшов.' },
  { id: 'brewer', group: 'mob', portal: 1, art: 'brewer', desc: 'Кидає колби, що сповільнюють і труять, та лікує інших мобів.' },
  { id: 'brute', group: 'mob', portal: 1, art: 'brute', themed: true, desc: 'Важкий бугай у броні: твої постріли б’ють його слабше. Повільний, але удар найсильніший серед мобів ближнього бою.' },
  { id: 'shieldbearer', group: 'mob', portal: 1, art: 'shieldbearer', desc: 'Зомбі з великим щитом: спереду кулі не проходять. Заходь збоку або кидай вибухівку.' },
  { id: 'tusker', group: 'mob', portal: 1, art: 'tusker', desc: 'Вепр, що таранить по червоній лінії. Зійди з неї, а врізавшись у стіну, він стоїть оглушений.' },
  { id: 'frost_archer', group: 'mob', portal: 1, art: 'frost-archer', desc: 'Далекий лучник: його стріли сповільнюють на 3 секунди.' },
  { id: 'warlock', group: 'mob', portal: 1, art: 'warlock', desc: 'Накриває мобів куполом, крізь який не проходить шкода, і кидає вогняні колби.' },
  { id: 'bandit', group: 'mob', portal: 1, art: 'bandit', desc: 'Стрілець з арбалетом: спершу видно промінь прицілу, потім болт, який летить крізь мобів.' },
  { id: 'elite-stone', group: 'elite', portal: 1, art: 'elite-stone', themed: true, name: 'Еліта', variant: 'кам’яне тіло', href: '/wiki/mobs/elites', desc: 'Міні-бос кімнати: жовте світіння, нік і смуга HP, великий запас HP і випадковий афікс.' },
  { id: 'elite-bone', group: 'elite', portal: 1, art: 'elite-bone', themed: true, name: 'Еліта', variant: 'кістяне тіло', href: '/wiki/mobs/elites', desc: 'Еліта може бути й на кістяному тілі. У кімнаті стільки еліт, який номер рівня рейду; монети за еліту отримує вся паті.' },
  // 0.12.0: усі боси з lib/bosses.ts (5 великих + 11 мінібосів), арт src/assets/bosses
  ...BOSSES.map((b): Entry => ({
    id: b.id, group: b.kind === 'big' ? 'final-boss' : 'room-boss', portal: 1, art: b.art, img: bossArt(b), name: b.name, href: bossUrl(b), desc: b.blurb,
  })),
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
  if (e.img) return { img: e.img, themes: [] };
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
      { label: 'Монети рейду, соло', value: String(data.config.eliteCoinsSolo), gold: true },
    ];
  if (e.group === 'final-boss' || e.group === 'room-boss') {
    const boss = BOSSES.find((x) => x.id === e.id)!;
    const hp = hpSummary(boss);
    const speed = e.group === 'final-boss' ? data.finalBosses[e.id as keyof typeof data.finalBosses].speedBps : mobById(e.id).speedBps;
    return [
      { label: 'HP соло', value: hp.solo, wide: true },
      { label: 'Швидкість', value: `${fmt(speed, 1)} бл/с` },
      { label: 'Де', value: e.group === 'final-boss' ? 'арена X-4' : 'кімнати рівнів 1-3' },
      ...(e.group === 'room-boss' ? [{ label: 'Монети рейду, соло', value: String(data.config.rbCoinsSolo), gold: true }] : []),
    ];
  }
  const m = mobById(e.id);
  const hp = data.rooms.map((r, i) => fmt(m.hpRoom ? m.hpRoom[i] : m.hpBase * r.hpMult, 1));
  const tier = TIER_MOBS[e.id];
  if (tier)
    return [
      { label: 'HP у кімнатах 1 / 2 / 3', value: hp.join(' / '), wide: true },
      e.id === 'warlock'
        ? { label: 'Вогонь колби', value: `${fmt(data.config.warlockBurnHpS, 1)} HP/с, ${data.config.warlockBurnS} с` }
        : { label: 'Шкода, кімната 1', value: fmt(mobDmg(m, 0), 1) },
      { label: 'Швидкість', value: `${fmt(m.speedBps, 1)} бл/с` },
      { label: 'Зі ступеня', value: tier },
      { label: 'Частка спавну', value: `${fmt(data.config.tierMobShare * 100)} %` },
    ];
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
