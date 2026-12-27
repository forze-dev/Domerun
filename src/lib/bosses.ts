// Реєстр босів: 5 великих і 11 мінібосів (з 0.12.0). Тут лише тексти й зв’язки; усі числа беруться з wiki.json (npm run sync:wiki).
// Нового боса додавати сюди: запис у BOSSES + PNG у src/assets/bosses/<art>.png + стаття в content/wiki/bosses/.
import type { ImageMetadata } from 'astro';
import { data, fmt, pct } from './wiki';

export interface Boss {
  /** id у wiki.json: у великих боса (`finalBosses`), у мінібосів моба (`mobs`) */
  id: string;
  name: string;
  kind: 'big' | 'mini';
  /** ім’я файлу в src/assets/bosses без розширення */
  art: string;
  /** адреса статті у вікі */
  slug: string;
  /** колір акценту картки на головній */
  tone: string;
  /** підпис-стисло: хто це */
  epithet: string;
  /** 1-2 речення для слайда */
  blurb: string;
  /** 2-4 головні вміння для слайда: назва + що робить */
  skills: { title: string; text: string }[];
  alt: string;
}

export const BOSSES: Boss[] = [
  {
    id: 'golem', name: 'Кам’яний Голем-Вартовий', kind: 'big', art: 'golem', slug: 'golem', tone: 'var(--ember)', epithet: 'Вартовий, якого забули вимкнути',
    blurb: 'Гора каменю й моху з руною на грудях. Повільний, доки не вирішить, що ти стоїш заблизько.',
    skills: [
      { title: 'Топтання', text: 'ударна хвиля по колу, її можна перестрибнути' },
      { title: 'Брили', text: 'кидає по дузі, на підлозі видно коло приземлення' },
      { title: 'Розпад', text: 'на 25 % HP розсипається на менших големів' },
    ],
    alt: 'Арт боса: Кам’яний Голем-Вартовий із мохом на плечах, помаранчевими очима та руною на грудях',
  },
  {
    id: 'warden', name: 'Варден', kind: 'big', art: 'warden', slug: 'warden', tone: 'var(--emerald)', epithet: 'Сліпий Вартовий Глибин',
    blurb: 'Очей у нього немає, зате під ребрами світиться серце, а кулаки важать як брили. Він чує, як ти боїшся.',
    skills: [
      { title: 'Ривок', text: 'мчить по прямій і лишає за собою лаву' },
      { title: 'Небесна лава', text: 'у кінці ривка в кожного гравця падає снаряд із лавою' },
      { title: 'Звукова хвиля', text: 'кільце, що забирає серце; ховайся за колоною' },
    ],
    alt: 'Арт боса: Варден, Сліпий Вартовий Глибин, зі сланцю, з кістяними рогами та бірюзовим серцем у грудній клітці',
  },
  {
    id: 'thicket_mother', name: 'Матір Хащі', kind: 'big', art: 'thicket_mother', slug: 'thicket-mother', tone: 'var(--forest)', epithet: 'Ліс виростив собі матір',
    blurb: 'Колосальна істота з кори й ліан, у грудях світиться живичне серце. Повільна, але коріння вже під твоїми ногами.',
    skills: [
      { title: 'Корені й спори', text: 'смуги з-під землі та отруйні хмари, що звужують арену' },
      { title: 'Ліани', text: 'хрест на підлозі: сповільнює вдвічі й не дає втекти' },
      { title: 'Бруньки й цвітіння', text: 'розбий бруньки, а потім стрибай по клітках шахівниці' },
    ],
    alt: 'Арт боса: Матір Хащі, істота з темної кори й ліан із бурштиновим серцем у грудях і короною з грибів',
  },
  {
    id: 'dune_reaper', name: 'Піщаний Жнець', kind: 'big', art: 'dune_reaper', slug: 'dune-reaper', tone: 'var(--desert)', epithet: 'Пустеля чекає, Жнець збирає',
    blurb: 'Скарабей зі скорпіоновим хвостом із пісковика й золота. Швидкий, обходить боком і тягне всіх до себе.',
    skills: [
      { title: 'Серпи-магніт', text: 'притягує майже всю арену, рятує лише спринт' },
      { title: 'Хвіст-жало', text: 'три швидкі удари по лініях у бік гравців' },
      { title: 'Підкоп', text: 'з третьої фази: ривок під землею, хто на лінії, той оглушений' },
    ],
    alt: 'Арт боса: Піщаний Жнець, гігантський скарабей зі скорпіоновим хвостом із жовтого пісковика та золота',
  },
  {
    id: 'frost_sovereign', name: 'Крижана Владичиця', kind: 'big', art: 'frost_sovereign', slug: 'frost-sovereign', tone: 'var(--winter)', epithet: 'Остання хвиля холоду',
    blurb: 'Висока крижана примара-королева, що ширяє над підлогою. Тримає дистанцію й б’є з повітря.',
    skills: [
      { title: 'Бурульки', text: 'віяло з п’яти, влучання сповільнює' },
      { title: 'Крижані стовпи', text: 'падають навколо кожного гравця й слугують укриттям' },
      { title: 'Ковзанка й хуртовина', text: 'лід, на якому не повернути, і холод поза теплими колами' },
      { title: 'Крижаний промінь', text: 'з третьої фази два промені заморожують на мить' },
    ],
    alt: 'Арт боса: Крижана Владичиця, висока примара з блакитного кристала з короною з бурульок',
  },
  {
    id: 'rb_pyro', name: 'Палій-Вартовий', kind: 'mini', art: 'pyro', slug: 'pyro', tone: 'var(--ember)', epithet: 'Ковальський шолом без ковалів',
    blurb: 'Магмове ядро в темному ковальському шоломі. Висить над підлогою, тримає дистанцію й палить усе довкола.',
    skills: [
      { title: 'Залп', text: 'три вогняні кулі поспіль, кожна б’є й підпалює' },
      { title: 'Кидок-молотов', text: 'пляшка з вогнем, земля горить кілька секунд' },
      { title: 'Телепорт', text: 'з’являється на мітці там, де ти стояв' },
    ],
    alt: 'Арт боса: Палій-Вартовий, магмове ядро в темному ковальському шоломі з трьома кільцями пластин',
  },
  {
    id: 'rb_weeper', name: 'Плакальниця', kind: 'mini', art: 'weeper', slug: 'weeper', tone: 'var(--winter)', epithet: 'Маска, що плаче вже тисячу років',
    blurb: 'Кам’яна маска під склепінням із дев’ятьма щупальцями. На половині HP ділиться на дві менші.',
    skills: [
      { title: 'Сльози-бомби', text: 'червоне коло під тобою, вибух через 2 секунди' },
      { title: 'Вогняна куля', text: 'повільна, відбити її не можна, лише ухилитися' },
      { title: 'Поділ навпіл', text: 'на 50 % HP дві частини стріляють одночасно' },
    ],
    alt: 'Арт боса: Плакальниця, кам’яна маска з мохом, світними блакитними слізьми та дев’ятьма щупальцями',
  },
  {
    id: 'rb_burrower', name: 'Землерий', kind: 'mini', art: 'sand_burrower', slug: 'sand-burrower', tone: 'var(--desert)', epithet: 'Жив під цією підлогою раніше за кімнату',
    blurb: 'Піщаний черв’як завдовжки сім-вісім блоків. Пірнає під підлогу й виринає під гравцем, а на половині HP ділиться на двох.',
    skills: [
      { title: 'Підкоп', text: 'невразливий під землею, виринає колом із підкиданням' },
      { title: 'Камінний град', text: 'залп із трьох каменів із пащі' },
      { title: 'Поділ на двох', text: 'на 50 % HP розпадається на двох менших черв’яків' },
    ],
    alt: 'Арт боса: Землерий, броньований піщаний черв’як із круглою пащею з кільцем зубів',
  },
  {
    id: 'rb_weaver', name: 'Ткаля', kind: 'mini', art: 'web_weaver', slug: 'web-weaver', tone: 'var(--portal-text)', epithet: 'Чекає, коли кімнати стануть її мережею',
    blurb: 'Велика чорно-фіолетова павучиха з білим піщаним годинником на череві. Плює сітку й отруту, ставить кокони з павучками.',
    skills: [
      { title: 'Павутина', text: 'сітка сповільнює на 60 %, Молотов її спалює' },
      { title: 'Отрута й виводок', text: 'колба отрути та кокони, з яких вилуплюються павучки' },
      { title: 'Телепорт', text: 'спускається на павутині над гравцем' },
    ],
    alt: 'Арт боса: Ткаля, чорно-фіолетова павучиха з білою позначкою піскового годинника на череві',
  },
  {
    id: 'rb_bomber', name: 'Підривник', kind: 'mini', art: 'bomber', slug: 'bomber', tone: 'var(--ember)', epithet: 'Будь-яку стелю можна зробити вищою',
    blurb: 'Присадкуватий шахтарський голем-гном, чорний від сажі, з бочкою пороху за спиною. Вчить не збиватися в купу.',
    skills: [
      { title: 'Липка бомба', text: 'пара бомб, що прилипають і вибухають через 3 секунди' },
      { title: 'Мінне поле', text: 'п’ять мін, що лежать до вибуху або смерті боса' },
      { title: 'Телепорт', text: 'вилазить із-під землі в клубах диму' },
    ],
    alt: 'Арт боса: Підривник, закопчений шахтарський голем-гном із бочкою з вибухівкою та лампою на шоломі',
  },
  {
    id: 'rb_queen', name: 'Рій-Матка', kind: 'mini', art: 'hive_queen', slug: 'hive-queen', tone: 'var(--emerald)', epithet: 'Один крик, і кімната повна крил',
    blurb: 'Велетенська літаюча матка-оса з хітиновою короною. Висить низько над підлогою й безперестанку кличе бджіл.',
    skills: [
      { title: 'Бджоли', text: 'нова кожні дві секунди, до п’ятнадцяти живих' },
      { title: 'Вал жал', text: 'стіна рою з прорізом, колона рятує' },
      { title: 'Телепорт', text: 'прилітає й падає з дзижчанням' },
    ],
    alt: 'Арт боса: Рій-Матка, літаюча матка-оса з пурпурно-зеленими смугами, чотирма крилами та короною з шипів',
  },
  {
    id: 'rb_stormcaller', name: 'Громовик', kind: 'mini', art: 'stormcaller', slug: 'stormcaller', tone: 'var(--winter)', epithet: 'Кожен удар грому колись був чиїмось іменем',
    blurb: 'Висока кам’яна маска, що висить у повітрі, із мідними громовідводами замість рук. Вчить розходитися.',
    skills: [
      { title: 'Удар блискавки', text: 'два-три удари по черзі, кожен туди, де ти стоїш зараз' },
      { title: 'Ланцюгова блискавка', text: 'стрибає між гравцями, колона її рве' },
      { title: 'Телепорт', text: 'зникає в спалаху' },
    ],
    alt: 'Арт боса: Громовик, висока кам’яна маска у каптурі з мідними громовідводами замість рук і блискавками навколо',
  },
  {
    id: 'rb_shade_stalker', name: 'Тінь-Мисливець', kind: 'mini', art: 'shade_stalker', slug: 'shade-stalker', tone: 'var(--danger)', epithet: 'Темрява навчилась ходити',
    blurb: 'Поджара постать із чорного диму з білою маскою й червоною щілиною. Зникає, а тоді стрибає в спину.',
    skills: [
      { title: 'Розчинення', text: 'три секунди невидимий, потім стрибок на гравця' },
      { title: 'Тіньові кинджали', text: 'віяло із семи кинджалів' },
      { title: 'Телепорт', text: 'дим закручується, і мисливець уже поруч' },
    ],
    alt: 'Арт боса: Тінь-Мисливець, постать із чорного диму з білою маскою та червоною вертикальною щілиною, з руками-лезами',
  },
  {
    id: 'rb_prism_eye', name: 'Око-Призма', kind: 'mini', art: 'prism_eye', slug: 'prism-eye', tone: 'var(--winter)', epithet: 'Бачить усе, але світло ламається об власні грані',
    blurb: 'Кришталевий октаедр з одним велетенським оком, довкола обертаються дзеркальні осколки.',
    skills: [
      { title: 'Веселкові промені', text: 'обертаються й палять, колони й осколки їх ловлять' },
      { title: 'Дзеркальні осколки', text: 'самонавідні, але їх можна збити' },
      { title: 'Телепорт', text: 'розсипається кришталевим пилом' },
    ],
    alt: 'Арт боса: Око-Призма, кришталевий октаедр з одним великим блакитним оком і чотирма дзеркальними осколками',
  },
  {
    id: 'rb_puppeteer', name: 'Лялькар', kind: 'mini', art: 'puppeteer', slug: 'puppeteer', tone: 'var(--gold)', epithet: 'Вистава триває, доки хтось дихає',
    blurb: 'Майстер лялькового театру з порцеляновою маскою. Справжнього від копій не відрізнити, і це головна загадка бою.',
    skills: [
      { title: 'Ляльки', text: 'копії-двійники, а він сам стрибає на місце однієї з них' },
      { title: 'Нитки', text: 'золоті лінії з кожної фігури цілять у тебе' },
      { title: 'Обмін місцями', text: 'нижче 50 % HP справжній міняється з копією' },
    ],
    alt: 'Арт боса: Лялькар, високий майстер лялькового театру в порцеляновій масці та червоно-золотій накидці з дерев’яним хрестом-важелем',
  },
  {
    id: 'rb_night_hyena', name: 'Нічна Гієна', kind: 'mini', art: 'night_hyena', slug: 'night-hyena', tone: 'var(--portal-text)', epithet: 'Завжди вже поряд, коли гасне смолоскип',
    blurb: 'Низька кремезна гієна з темно-синіх пластин із гребенем із блакитних голок. Бігає так само швидко, як гравець.',
    skills: [
      { title: 'Голки й ривок', text: 'залп із п’яти голок і один ривок на випередження' },
      { title: 'Виття', text: 'кличе гієнят, до шести живих' },
      { title: 'Телепорт', text: 'зникає в темряві й виходить із мітки' },
    ],
    alt: 'Арт боса: Нічна Гієна, кремезна гієна з темно-синіх пластин із гребенем із блакитних голок уздовж спини',
  },
];

export const BIG = BOSSES.filter((b) => b.kind === 'big');
export const MINI = BOSSES.filter((b) => b.kind === 'mini');
export const bossUrl = (b: Boss) => `/wiki/bosses/${b.slug}`;
export const bossByRef = (ref: string) => BOSSES.find((b) => b.id === ref);

const arts = import.meta.glob<{ default: ImageMetadata }>('../assets/bosses/*.png', { eager: true });
export const bossArt = (b: Boss): ImageMetadata => {
  const f = arts[`../assets/bosses/${b.art}.png`];
  if (!f) throw new Error(`Немає арту боса ${b.id} (src/assets/bosses/${b.art}.png)`);
  return f.default;
};

// ---------- HP

const cfg = data.config as Record<string, number>;
const num = (n: number) => n.toLocaleString('uk-UA');
export const LEVELS = [1, 2, 3] as const;

/** Кімнати з мінібосом на рівні: у 1-1 його нема; 2-1 і 3-1 мають власне фіксоване HP (з 0.13.0). */
export const MINI_PLACES: readonly (readonly [number, 1 | 2 | 3])[] = LEVELS.flatMap((l) => ([1, 2, 3] as const).filter((r) => !(l === 1 && r === 1)).map((r) => [l, r] as const));

/** Гра округлює HP мінібоса до десятків (RoomBossRules.hp). */
const round10 = (n: number) => Math.round(n / 10) * 10;

/** HP великого боса арени X-4: raidBossHp рівня x (1 + partyBossHpK x (гравців - 1)). */
export const bigHp = (level: number, players: number) => Math.round(cfg[`raidBossHp${level}`] * (1 + cfg.partyBossHpK * (players - 1)));
/**
 * HP мінібоса в кімнаті. X-2 / X-3: база слота x множник рівня x (1 + k рівня x (гравців - 1)).
 * 2-1 і 3-1 (з 0.13.0): фіксоване соло-HP (rbSlotHpL2R1 / rbSlotHpL3R1) без множника рівня, паті як у решти.
 */
export const miniHp = (level: number, room: 1 | 2 | 3, players: number) => {
  const party = 1 + cfg[`rbPartyK${level}`] * (players - 1);
  if (room === 1) return round10(cfg[`rbSlotHpL${level}R1`] * party);
  return round10(cfg[room === 2 ? 'rbSlotHpR2' : 'rbSlotHpR3'] * cfg[`rbLevelMult${level}`] * party);
};
/** HP ескорт-мінібоса арени 3-4 (будь-який мінібос із пулу): база арени x (1 + k рівня x (гравців - 1)). */
export const escortHp = (players: number) => round10(cfg.rbArenaHp3 * (1 + cfg.rbPartyK3 * (players - 1)));

const miniRange = (players: number) => {
  const vals = MINI_PLACES.map(([l, r]) => miniHp(l, r, players));
  return [Math.min(...vals), Math.max(...vals)];
};

/** Рядок HP для слайда й картки. */
export function hpSummary(b: Boss): { solo: string; party: string; note: string } {
  if (b.kind === 'big') {
    return {
      solo: `${num(bigHp(1, 1))} – ${num(bigHp(3, 1))}`,
      party: `${num(bigHp(1, 4))} – ${num(bigHp(3, 4))}`,
      note: 'за рівнем арени',
    };
  }
  const [a1, b1] = miniRange(1);
  const [a4, b4] = miniRange(4);
  return { solo: `${num(a1)} – ${num(b1)}`, party: `${num(a4)} – ${num(b4)}`, note: 'за місцем у рейді' };
}

// ---------- Таблиця вмінь (блок boss-skills у WikiBlocks)

export interface SkillRow {
  name: string;
  dmg: string;
  text: string;
  cd: string;
}

function tp(): SkillRow {
  return { name: 'Телепорт на гравця', dmg: String(cfg.rbTpDamage), text: `мітка ${fmt(cfg.rbTpMarkS, 0)} с, радіус удару ${fmt(cfg.rbTpHitRadius, 1)} бл., відкидання`, cd: String(cfg.rbTeleportCdS) };
}

/** Рядки вмінь мінібосів із `config.json` (ключі rb*). */
export function miniRows(ref: string): SkillRow[] {
  const c = cfg;
  switch (ref) {
    case 'rb_pyro':
      return [
        { name: 'Залп', dmg: `${c.rbPyroBallDamage} + підпал ${c.rbPyroBallBurnS} с`, text: `${c.rbPyroVolleyCount} кулі поспіль зі швидкістю ${c.rbPyroBallSpeedBps} бл/с, дальність ${c.rbPyroRange} бл.; кожна куля, що влучила, забирає здоров’я`, cd: fmt(c.rbPyroVolleyCdS, 1) },
        { name: 'Кидок-молотов', dmg: `${c.rbPyroMolotovDamage} + ${c.rbPyroMolotovDps} за с`, text: `пляшка летить ${fmt(c.rbPyroMolotovFlightS, 1)} с, радіус ${fmt(c.rbPyroMolotovRadius, 0)} бл., земля горить ${c.rbPyroMolotovMinS}–${c.rbPyroMolotovMaxS} с; перший кидок через ${c.rbPyroMolotovFirstS} с`, cd: String(c.rbPyroMolotovCdS) },
        { name: 'Дистанція', dmg: '—', text: `тримається за ${c.rbPyroStopDist} бл. від гравця, висить на ${fmt(c.rbPyroHoverH, 0)} бл. над підлогою`, cd: '—' },
        tp(),
      ];
    case 'rb_weeper':
      return [
        { name: 'Сльози-бомби', dmg: String(c.rbWeeperBombDamage), text: `червоне кільце під гравцем, вибух через ${fmt(c.rbWeeperBombMarkS, 0)} с, радіус ${fmt(c.rbWeeperBombRadius, 0)} бл., дальність ${c.rbWeeperBombRange} бл.`, cd: fmt(c.rbWeeperBombCdS, 1) },
        { name: 'Вогняна куля', dmg: String(c.rbWeeperFireDamage), text: `швидкість ${fmt(c.rbWeeperFireBps, 2)} бл/с, радіус вибуху ${fmt(c.rbWeeperFireRadius, 0)} бл.; відбити не можна`, cd: fmt(c.rbWeeperFireCdS, 1) },
        { name: 'Поділ навпіл', dmg: '—', text: `на ${pct(c.rbWeeperSplitHp)} HP дві частини, у кожної ${pct(c.rbWeeperPartHp)} максимуму HP, розмір x${fmt(c.rbWeeperPartScale, 1)}; телепорту в половинок немає`, cd: '—' },
        { name: 'Лють', dmg: '—', text: `нижче ${pct(c.rbWeeperRageHp)} HP перезарядки x${fmt(c.rbWeeperRageCdMult)}, піднімається ближче до склепіння`, cd: '—' },
        tp(),
      ];
    case 'rb_burrower':
      return [
        { name: 'Підкоп', dmg: String(c.rbBurrowerDamage), text: `невразливий, мчить під підлогою ${c.rbBurrowerSpeedBps} бл/с, виринає колом радіуса ${fmt(c.rbBurrowerRadius, 1)} бл. із підкиданням`, cd: String(c.rbBurrowerCdS) },
        { name: 'Камінний град', dmg: String(c.rbBurrowerRockDamage), text: `${c.rbBurrowerRockCount} камені по черзі зі швидкістю ${c.rbBurrowerRockSpeedBps} бл/с, паща відкривається ${fmt(c.rbBurrowerRockWindupS, 1)} с`, cd: 'після виринання' },
        { name: 'Ошелешення', dmg: '—', text: `після виринання ${fmt(c.rbBurrowerDazeS, 0)} с отримує на ${pct(c.rbBurrowerDazeBonus)} більше шкоди`, cd: '—' },
        { name: 'Поділ на двох', dmg: '—', text: `на ${pct(c.rbBurrowerSplitHp)} HP два менших черв’яки по ${pct(c.rbBurrowerPartHp)} HP зі спільною смужкою; пірнають по черзі, не телепортуються; нагорода після обох`, cd: '—' },
        tp(),
      ];
    case 'rb_weaver':
      return [
        { name: 'Павутина', dmg: String(c.rbWeaverWebDamage), text: `сітка радіусом ${c.rbWeaverWebRadius} бл. на ${c.rbWeaverWebLingerS} с, сповільнення ${c.rbWeaverWebSlowPct} %, Молотов спалює; дальність ${c.rbWeaverWebRange} бл.`, cd: `${c.rbWeaverWebCdS}, по черзі з колбою` },
        { name: 'Колба отрути', dmg: `${c.mobPoisonHpPerS} за с, ${c.mobPoisonS} с`, text: 'летить по дузі, на підлозі коло; труїть і ненадовго сповільнює, калюжі не лишає', cd: `${c.rbWeaverWebCdS}, по черзі з сіткою` },
        { name: 'Виводок', dmg: String(c.rbWeaverSpiderDamage), text: `по одному кокону (${pct(c.rbWeaverEggHpFrac)} HP боса, його можна розстріляти); через ${c.rbWeaverHatchS} с із нього павучок (${pct(c.rbWeaverSpiderHpFrac)} HP боса); коконів і павучків разом до ${c.rbWeaverSpiderCap}; нижче ${pct(c.rbWeaverRageHp)} HP кокон раз на ${fmt(c.rbWeaverBroodCdS * c.rbWeaverBroodRageMult, 1)} с`, cd: String(c.rbWeaverBroodCdS) },
        tp(),
      ];
    case 'rb_bomber':
      return [
        { name: 'Липка бомба', dmg: String(c.rbBomberStickyDamage), text: `пара бомб із паузою ${fmt(c.rbBomberPairGapS, 0)} с; прилипає, вибух через ${c.rbBomberStickyFuseS} с, радіус ${c.rbBomberStickyRadius} бл. (шкодить усім поруч); нижче ${pct(c.rbBomberRageHp)} HP по дві на двох гравців`, cd: String(c.rbBomberStickyCdS) },
        { name: 'Мінне поле', dmg: String(c.rbBomberMineDamage), text: `${c.rbBomberMinesCount} мін, готові через ${fmt(c.rbBomberMineArmS, 1)} с, спрацьовують на ${fmt(c.rbBomberMineTrigger, 1)} бл., радіус ${fmt(c.rbBomberMineRadius, 0)} бл.; не зникають до вибуху чи смерті боса, не більше ${c.rbBomberMinesCap} одночасно`, cd: String(c.rbBomberMinesCdS) },
        tp(),
      ];
    case 'rb_queen':
      return [
        { name: 'Бджоли', dmg: String(c.rbQueenBeeDamage), text: `нова кожні ${fmt(c.rbQueenBeeIntervalS, 0)} с (нижче ${pct(c.rbQueenRageHp)} HP кожні ${fmt(c.rbQueenBeeRageIntervalS, 2)} с), до ${c.rbQueenBeeCap} живих, у кожної ${pct(c.rbQueenBeeHpFrac)} HP боса, жалить раз на ${fmt(c.rbQueenBeeStingS, 0)} с, швидкість ${fmt(c.rbQueenBeeBps, 1)} бл/с`, cd: 'постійно' },
        { name: 'Вал жал', dmg: String(c.rbQueenSweepDamage), text: `стіна рою летить ${c.rbQueenSweepSpeedBps} бл/с, попередження ${fmt(c.rbQueenSweepTelegraphS, 1)} с, проріз ${c.rbQueenSweepGap} бл.; колони й стіни рій не проходить`, cd: String(c.rbQueenSweepCdS) },
        { name: 'Політ', dmg: '—', text: `висить на ${fmt(c.rbQueenHoverH, 1)} бл. над підлогою, кружляє радіусом ${c.rbQueenOrbitR} бл.`, cd: '—' },
        tp(),
      ];
    case 'rb_stormcaller':
      return [
        { name: 'Удар блискавки', dmg: String(c.rbStormStrikeDamage), text: `${c.rbStormStrikeMin}–${c.rbStormStrikeMax} удари з паузою ${fmt(c.rbStormStrikeGapS, 0)} с, кожен під гравцем у мить виклику, коло ${fmt(c.rbStormStrikeRadius, 1)} бл., блискавка через ${fmt(c.rbStormStrikeMarkS, 1)} с; нижче ${pct(c.rbStormPhase2Hp)} HP завжди три`, cd: String(c.rbStormStrikeCdS) },
        { name: 'Ланцюгова блискавка', dmg: String(c.rbStormChainDamage), text: `до ${c.rbStormChainJumps} стрибків (${c.rbStormChainJumpsP2} нижче ${pct(c.rbStormPhase2Hp)} HP) у радіусі ${c.rbStormChainRadius} бл., кожен слабший на ${pct(c.rbStormChainFalloff)}; колони й стіни рвуть ланцюг`, cd: String(c.rbStormChainCdS) },
        tp(),
      ];
    case 'rb_shade_stalker':
      return [
        { name: 'Розчинення', dmg: String(c.rbShadeLungeDamage), text: `невидимий ${fmt(c.rbShadeVanishS, 0)} с, блиск маски ${fmt(c.rbShadeGlintS, 1)} с, стрибок у спину ${c.rbShadeLungeBps} бл/с; нижче ${pct(c.rbShadePhase2Hp)} HP без попередження блиском`, cd: String(c.rbShadeVanishCdS) },
        { name: 'Тіньові кинджали', dmg: String(c.rbShadeDaggerDamage), text: `${c.rbShadeDaggerCount} кинджалів віялом ${c.rbShadeDaggerSpread}°, швидкість ${c.rbShadeDaggerSpeedBps} бл/с`, cd: String(c.rbShadeDaggerCdS) },
        tp(),
      ];
    case 'rb_prism_eye':
      return [
        { name: 'Веселкові промені', dmg: `${c.rbPrismBeamDamage} кожні ${fmt(c.rbPrismBeamTickS, 1)} с`, text: `${c.rbPrismBeamCount} промені (${c.rbPrismBeamCountP2} нижче ${pct(c.rbPrismPhase2Hp)} HP), довжина ${c.rbPrismBeamLen} бл., обертаються ${c.rbPrismBeamRotateDps}°/с ${c.rbPrismBeamDurationS} с, попередження ${fmt(c.rbPrismBeamWarnS, 1)} с`, cd: `${c.rbPrismBeamCdS} (${c.rbPrismBeamCdP2S} нижче ${pct(c.rbPrismPhase2Hp)})` },
        { name: 'Дзеркальні осколки', dmg: String(c.rbPrismShardDamage), text: `${c.rbPrismShardCount} осколки по ${c.rbPrismShardHp} HP, самонавідні, швидкість ${c.rbPrismShardSpeedBps} бл/с, живуть ${c.rbPrismShardLifeS} с`, cd: String(c.rbPrismShardCdS) },
        tp(),
      ];
    case 'rb_puppeteer':
      return [
        { name: 'Ляльки', dmg: String(c.rbPuppetDecoyDamage), text: `${c.rbPuppetDecoyCount} копії (${c.rbPuppetDecoyCountP2} нижче ${pct(c.rbPuppetPhase2Hp)} HP) за ${c.rbPuppetRingMin}–${c.rbPuppetRingMax} бл. від боса, у кожної ${pct(c.rbPuppetDecoyHpFrac)} HP боса; вибухають при смерті (радіус ${fmt(c.rbPuppetDecoyRadius, 1)} бл.), зникають через ${c.rbPuppetDecoyLifeS} с; справжній стрибає на місце однієї з них`, cd: String(c.rbPuppetDecoyCdS) },
        { name: 'Нитки', dmg: `${c.rbPuppetStringDamage} (копія ${fmt(c.rbPuppetStringDamage * c.rbPuppetDecoyLashMult, 0)})`, text: `з кожної фігури, слідкує ${fmt(c.rbPuppetStringWarnS, 1)} с і застигає на ${fmt(c.rbPuppetStringLockS, 1)} с, дальність ${c.rbPuppetStringRange} бл.; колони зупиняють`, cd: String(c.rbPuppetStringCdS) },
        { name: 'Обмін місцями', dmg: '—', text: `нижче ${pct(c.rbPuppetPhase2Hp)} HP справжній міняється з копією кожні ${c.rbPuppetSwapS} с`, cd: '—' },
        tp(),
      ];
    case 'rb_night_hyena':
      return [
        { name: 'Голки', dmg: `${c.rbHyenaNeedleDamage} за голку`, text: `${c.rbHyenaNeedleCount} голок по черзі зі швидкістю ${c.rbHyenaNeedleSpeedBps} бл/с, дальність ${c.rbHyenaNeedleRange} бл.; кожна летить туди, де гравець у мить пострілу`, cd: `${c.rbHyenaNeedleCdS} (${fmt(c.rbHyenaNeedleRageCdS, 1)} нижче ${pct(c.rbHyenaRageHp)})` },
        { name: 'Ривок', dmg: String(c.rbHyenaPounceDamage), text: `лінія видна ${fmt(c.rbHyenaPounceAimS, 1)} с, летить ${c.rbHyenaPounceBps} бл/с на випередження руху гравця; потім ${fmt(c.rbHyenaPounceRecoverS, 1)} с відсапується`, cd: String(c.rbHyenaPounceCdS) },
        { name: 'Виття', dmg: String(c.rbHyenaPupDamage), text: `${c.rbHyenaHowlMin}–${c.rbHyenaHowlMax} гієняти (HP ${c.rbHyenaPupHp}, шкода ${c.rbHyenaPupDamage}), живих до ${c.rbHyenaPupCap}; монет не дають`, cd: String(c.rbHyenaHowlCdS) },
        tp(),
      ];
    default:
      return [];
  }
}

const ATTACK: Record<string, string> = {
  roots: 'корені-списи', spores: 'спорова хмара', vines: 'ліани', pods: 'живичні бруньки', bloom: 'цвітіння',
  scythe: 'серпи-магніт', tail: 'хвіст-жало', sandstorm: 'піщана буря', leap: 'стрибок-падіння', burrow: 'підкоп',
  icicles: 'бурульки', pillars: 'крижані стовпи', ice: 'ковзанка', blizzard: 'хуртовина', beam: 'крижаний промінь',
  teleport: 'телепорт', dash: 'ривок', sonic: 'звукова хвиля', projectile: 'снаряд', slam: 'удар', stomp: 'топтання', boulder: 'брила',
};

/** Рядки вмінь трьох нових великих босів з `boss.json` (apex[].params). */
export function bigRows(ref: string): SkillRow[] {
  const b = (data.finalBosses as Record<string, { params: Record<string, number> }>)[ref];
  if (!b) return [];
  const p = b.params;
  const t: SkillRow = { name: 'Телепорт', dmg: String(p.tpDamage), text: `мітка ${fmt(p.tpMarkS, 0)} с, радіус удару ${fmt(p.tpHitRadius, 1)} бл.`, cd: String(p.tpCooldownS) };
  switch (ref) {
    case 'thicket_mother':
      return [
        { name: 'Корені-списи', dmg: String(p.rootsDamage), text: `${p.rootsCount} смуги завширшки ${fmt(p.rootsWidth, 1)} бл., довжина ${p.rootsLength} бл., попередження ${fmt(p.rootsTelegraphS, 1)} с`, cd: String(p.rootsCooldownS) },
        { name: 'Спорова хмара', dmg: `${p.sporeDamage} + ${p.sporeDps} за с`, text: `радіус ${fmt(p.sporeRadius, 0)} бл., хмара ${p.sporeCloudS} с, сповільнення ${p.sporeSlowPct} %, не більше ${p.sporeCloudMax} хмар`, cd: String(p.sporeCooldownS) },
        { name: 'Ліани', dmg: '0', text: `хрест завдовжки ${pct(p.vineLengthFrac)} ширини арени, сповільнення ${p.vineSlowPct} %, лежать ${p.vineLifeMinS}–${p.vineLifeMaxS} с, поки лежать, бос кастує корені й спори`, cd: String(p.vineCooldownS) },
        { name: 'Живичні бруньки', dmg: String(p.podSporeDamage), text: `на ${pct(p.podWave1At)} і ${pct(p.podWave2At)} HP виростає ${p.podCount} бруньки по ${pct(p.podHpFrac)} HP боса; поки жива хоч одна, шкода боса зменшена на ${pct(p.podShield)}, а він відновлює ${fmt(p.podRegenPctS, 1)} % HP на с за кожну`, cd: 'двічі за бій' },
        { name: 'Цвітіння', dmg: String(p.bloomDamage), text: `шахівниця з кліток ${fmt(p.bloomCell, 0)}×${fmt(p.bloomCell, 0)} бл., ${p.bloomWaves} хвилі, попередження ${fmt(p.bloomTelegraph1, 1)} / ${fmt(p.bloomTelegraph2, 1)} / ${fmt(p.bloomTelegraph3, 1)} с, кольори потім міняються місцями`, cd: String(p.bloomCooldownS) },
        t,
      ];
    case 'dune_reaper':
      return [
        { name: 'Серпи-магніт', dmg: `${p.scytheDamage} x ${p.scytheHits}`, text: `крутиться ${p.scytheSpinS} с і тягне гравців із радіуса ${p.scythePullRadius} бл. зі силою ${p.scythePullBps} бл/с, далі ${p.scytheHits} удари в радіусі ${p.scytheHitRadius} бл.; спринт гравця 5,6 бл/с ледь віддаляє, ходьба затягує`, cd: String(p.scytheCooldownS) },
        { name: 'Хвіст-жало', dmg: String(p.tailDamage), text: `${p.tailCount} удари по лініях довжиною ${p.tailLength} бл., попередження ${fmt(p.tailTelegraphS, 1)} с`, cd: String(p.tailCooldownS) },
        { name: 'Піщана буря', dmg: `${p.stormDps} за с`, text: `${p.stormCount} смерчі радіусом ${fmt(p.stormRadius, 1)} бл. дрейфують ${p.stormLifeS} с зі швидкістю ${p.stormSpeedBps} бл/с`, cd: String(p.stormCooldownS) },
        { name: 'Стрибок-падіння', dmg: `${p.leapDamage} + кільце ${p.leapRingDamage}`, text: `з 2 фази; тінь-коло ${fmt(p.leapTelegraphS + (p.leapWindupS ?? 0), 1)} с, радіус ${fmt(p.leapRadius, 0)} бл., кільце до ${fmt(p.leapRingRadius, 0)} бл. (його перестрибують)`, cd: String(p.leapCooldownS) },
        { name: 'Підкоп', dmg: String(p.burrowDamage), text: `з 3 фази; лінія видна ${fmt(p.burrowAimS, 1)} с, ривок під землею ${p.burrowSpeedBps} бл/с, стан ${fmt(p.burrowStunS, 0)} с`, cd: String(p.burrowCooldownS) },
        { name: 'Скарабеї', dmg: String(p.scarabDamage), text: `перша хвиля через ${p.scarabFirstS} с, далі раз на ${p.scarabEveryS} с по ${p.scarabCount}, HP ${p.scarabHp}; у 3 фазі ${p.bombCount} самопідривників (шкода ${p.bombDamage}, радіус ${fmt(p.bombRadius, 0)} бл.)`, cd: String(p.scarabEveryS) },
        t,
      ];
    case 'frost_sovereign':
      return [
        { name: 'Бурульки', dmg: String(p.icicleDamage), text: `віяло з ${p.icicleCount} на ${p.icicleSpread}°, швидкість ${p.icicleSpeed} бл/с, сповільнення ${p.icicleSlowPct} % на ${fmt(p.icicleSlowS, 0)} с`, cd: String(p.icicleCooldownS) },
        { name: 'Крижані стовпи', dmg: String(p.pillarDamage), text: `по ${p.pillarPerPlayer} на гравця: один над ним, решта за ${fmt(p.pillarNearMin, 0)}–${fmt(p.pillarNearMax, 0)} бл.; стоять ${p.pillarLifeS} с як укриття, не більше ${p.pillarMax}`, cd: String(p.pillarCooldownS) },
        { name: 'Ковзанка', dmg: '0', text: `${p.icePatches} плями льоду радіусом ${fmt(p.iceRadius, 1)} бл. на ${p.iceLifeS} с; на льоду не повернути, ковзаєш ${fmt(p.iceSlideBps, 1)} бл/с`, cd: String(p.iceCooldownS) },
        { name: 'Хуртовина', dmg: `${p.blizzardDps} за с`, text: `з 2 фази; заряд ${p.blizzardChargeS} с, потім ${p.blizzardDurationS} с холоду поза ${p.blizzardZones} теплими колами радіусом ${fmt(p.blizzardRadius, 0)} бл., сповільнення ${p.blizzardSlowPct} %`, cd: String(p.blizzardCooldownS) },
        { name: 'Крижаний промінь', dmg: String(p.beamDamage), text: `з 3 фази; ${p.beamCount} промені, оберт ${p.beamSweepDeg}° за ${p.beamSweepS} с, довжина ${p.beamLength} бл., заморожування ${fmt(p.beamFreezeS, 1)} с; стовпи й колони ловлять`, cd: String(p.beamCooldownS) },
        t,
      ];
    default:
      return [];
  }
}

/** Фази великого боса: рядки для таблиці. */
export function bigPhases(ref: string) {
  const b = (data.finalBosses as Record<string, { phases: { phase: number; hpFrom: number; hpTo: number; attacks: string[]; speedMult: number; cooldownMult: number }[] }>)[ref];
  return (b?.phases ?? []).map((p) => ({
    phase: p.phase,
    range: `${Math.round(p.hpFrom * 100)}–${Math.round(p.hpTo * 100)} %`,
    attacks: p.attacks.map((a) => ATTACK[a] ?? a).join(', '),
    speed: fmt(p.speedMult),
    cd: fmt(p.cooldownMult),
  }));
}

export { num as fmtInt };
