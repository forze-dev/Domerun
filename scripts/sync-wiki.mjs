// Копіює числа для вікі з експортованих JSON балансу гри в src/data/wiki.json. Результат комітиться.
// Запуск (проєкт лежить у <репозиторій гри>/website):  npm run sync:wiki
// Статті зброї, моби, боси, таблиці рану й острова беруть числа лише звідси; руками wiki.json не правити.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const balance = (name) => JSON.parse(readFileSync(resolve(repo, `plugin/src/main/resources/balance/${name}.json`), 'utf8'));
// Тексти квестів беремо з мовного файлу гри (там «рейд», а не «ран» з балансу)
const names = YAML.parse(readFileSync(resolve(repo, 'plugin/src/main/resources/lang/uk/names.yml'), 'utf8'));
const quest = (group, q) => ({ ...q, nameUk: names[group][q.id].name, descriptionUk: names[group][q.id].desc });
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));

const releases = readFileSync(resolve(repo, 'docs/releases.md'), 'utf8');
const version = releases.match(/\|\s*Працює зараз\s*\|\s*\*\*(\d+\.\d+\.\d+)\b/)?.[1];
if (!version) throw new Error('sync-wiki: не знайдено версію в docs/releases.md');

// Шкода мобів у рані ще множиться на density^-damage_exponent (Formulas.mobDamage, config.yml combat.density).
const yml = readFileSync(resolve(repo, 'plugin/src/main/resources/config.yml'), 'utf8');
const density = yml.match(/^\s*density:\s*\{[^}]*multiplier:\s*([\d.]+)[^}]*damage_exponent:\s*([\d.]+)/m);
if (!density) throw new Error('sync-wiki: не знайдено combat.density у config.yml');

const config = balance('config');
const weapons = balance('weapons');
const mobs = balance('mobs');
const rooms = balance('rooms');
const boss = balance('boss');
const mines = balance('mines');
const armory = balance('armory');
const level = balance('level');
const cases = balance('cases');
const skins = balance('skins').skins;

const mobFields = ['id', 'nameUk', 'entity', 'kind', 'firstRoom', 'hpBase', 'dmgBase', 'speedBps', 'attack', 'attackRange', 'attackCdS', 'armorPct', 'weights', 'hpRoom', 'dmgRoom', 'splitCount'];
const finalBoss = (id) => {
  const b = boss.apex.find((a) => a.id === id) ?? (boss.id === id ? boss : undefined);
  if (!b) throw new Error(`sync-wiki: немає боса ${id}`);
  return pick(b, ['id', 'hpBase', 'dmgBase', 'speedBps', 'phases', 'params', 'arenaPool']);
};

// 0.12.0: усі ключі боса кімнати (rb*) беруться цілком, щоб таблиці 11 мінібосів не залежали від ручного списку.
const rbKeys = Object.keys(config).filter((k) => /^rb[A-Z]/.test(k));
const data = {
  version,
  sidearm: weapons.sidearm,
  mobDamageScale: Number(density[1]) ** -Number(density[2]),
  weapons: weapons.weapons.map((w) => pick(w, ['id', 'nameUk', 'category', 'rarity', 'damage', 'pellets', 'fireRate', 'magazine', 'reloadS', 'spreadDeg', 'range', 'projectile', 'pierce', 'aoeRadius', 'ammoType', 'reserve', 'price', 'firstRoom', 'fireMode', 'upgradeCosts', 'behavior'])),
  config: pick(config, [
    'playerBaseHp', 'heartsStart', 'heartInvulnS', 'critChanceBase', 'critMultBase', 'startCapital',
    'partyHpK', 'partyBossHpK', 'aliveCapBase', 'aliveCapPerPlayer', 'aliveCapHard',
    'upgradeCost1', 'upgradeCost2', 'upgradeCost3', 'upgradeDmg1', 'upgradeDmg2', 'upgradeDmg3', 'upgradeRate',
    'sellRatio', 'ammoPackAll', 'rerollBase', 'rerollGrowth', 'heartRestoreBase', 'heartRestoreStep',
    'coinsPerKill', 'eliteCoinsSolo', 'eliteCoinsParty', 'assistWindowS', 'assistCoinsDivisor', 'waitingCoinDivisor', 'assistMinHpFrac',
    'rbCoinsSolo', 'rbCoinsParty', 'rbPartyHpK', 'rbSpawnDelayS', 'rbTeleportCdS', 'rbTpMarkS', 'rbTpDamage',
    'rbHeartsPerPlayerR1', 'rbHeartsPerPlayerR2', 'rbHeartsPerPlayerR3', 'rbHeartHealMin', 'rbHeartHealMax',
    'rbPyroVolleyCdS', 'rbPyroVolleyCount', 'rbPyroBallSpeedBps', 'rbPyroBallDamage', 'rbPyroBallBurnS', 'rbPyroRange', 'rbPyroStopDist',
    'rbWeeperBombCdS', 'rbWeeperBombMarkS', 'rbWeeperBombRadius', 'rbWeeperBombDamage', 'rbWeeperFireCdS', 'rbWeeperFireDamage', 'rbWeeperFireRadius',
    'rbWeeperRageHp', 'rbWeeperRageCdMult', 'rbWeeperReflectPct',
    'armorLeather', 'armorGold', 'armorCopper', 'armorChain', 'armorIron', 'armorDiamond', 'armorNetherite',
    'armorShareHelmet', 'armorShareChest', 'armorShareLegs', 'armorShareBoots', 'armorProtLevel', 'armorSpecialLevel',
    'totemHealFraction', 'totemInvulnS',
    'molotovDps', 'molotovFireS', 'molotovRadius', 'molotovAfterburnS', 'molotovAfterburnDps', 'molotovFireImmuneMult', 'fragDamage', 'fragRadius',
    'mobPoisonS', 'mobPoisonHpPerS',
    // 0.10.0: прокачка зброї, дроп з мобів, передача на Q, рейд на 5 рівнів
    'upgDmgPer', 'upgRatePer', 'upgReloadPer', 'upgAmmoPer', 'upgSpreadPer', 'upgRangePer', 'upgLevels', 'refillK', 'refillMin',
    'mobDropBase', 'mobDropAmmoShare', 'mobDropAmmoRounds', 'mobDropCap', 'qpassPickupDelayS', 'qpassLifetimeS',
    'raidHpMult1', 'raidHpMult2', 'raidHpMult3', 'raidHpMult4', 'raidHpMult5',
    'raidDmgMult1', 'raidDmgMult2', 'raidDmgMult3', 'raidDmgMult4', 'raidDmgMult5',
    'raidAliveCapSolo1', 'raidAliveCapSolo2', 'raidAliveCapSolo3', 'raidAliveCapSolo4', 'raidAliveCapSolo5',
    'raidBossHp1', 'raidBossHp2', 'raidBossHp3', 'raidBossHp4', 'raidBossHp5',
    'raidElites1', 'raidElites2', 'raidElites3', 'raidElites4', 'raidElites5',
    // 0.11.3: HP мінібосів за місцем, множник HP еліт, проміжок між елітами
    'rbSlotHpR2', 'rbSlotHpR3', 'rbArenaHp3', 'rbArenaHp4',
    'rbLevelMult1', 'rbLevelMult2', 'rbLevelMult3', 'rbLevelMult4', 'rbLevelMult5',
    'rbPartyK1', 'rbPartyK2', 'rbPartyK3', 'rbPartyK4', 'rbPartyK5',
    'eliteLevelMult1', 'eliteLevelMult2', 'eliteLevelMult3', 'eliteLevelMult4', 'eliteLevelMult5',
    'eliteGapMaxS', 'eliteGapMinS',
    'raidCoinStep', 'raidClearStep', 'raidBossCoins1', 'raidBossCoins2', 'raidBossCoins3', 'raidBossCoins4',
    'raidIslandCoins1', 'raidIslandCoins2', 'raidIslandCoins3', 'raidIslandCoins4', 'raidIslandCoins5',
    'raidPortalTimeoutS', 'raidPortalHoldS',
    // 0.16.0: припаси в рейді (ліміти на гравця й частки дропу з мобів)
    'mobDropGrenadeShare', 'mobDropMolotovShare', 'mobDropMedkitShare', 'runCapMedkit', 'runCapGrenade', 'runCapMolotov',
    // 0.17.0: нові моби за ступенями Скрижалі
    'tierMobShare', 'warlockBurnHpS', 'warlockBurnS',
    ...rbKeys,
  ]),
  upgrades: (({ levels, weapons, characteristics }) => ({ levels, weapons, characteristics }))(balance('upgrades')),
  rooms: rooms.rooms.map((r) => pick(r, ['room', 'timerS', 'baseSpawnRate', 'hpMult', 'dmgMult', 'coinMult', 'clearBonus', 'eliteCount', 'eliteAt'])),
  bossArena: pick(rooms.bossArena, ['hpMult', 'dmgMult', 'baseSpawnRate']),
  mobs: mobs.mobs.map((m) => pick(m, mobFields)),
  elites: balance('elites'),
  finalBosses: Object.fromEntries(boss.apex.map((a) => [a.id, finalBoss(a.id)])),
  boosters: balance('boosters').boosters,
  shop: balance('shop').shops,
  // 0.19.0: незерит на вівтар, форми корпусів і патрони Зброярного столу
  armory: pick(armory, ['altarNetherite', 'knife', 'weapons']),
  quests: balance('quests').quests.sort((a, b) => a.order - b.order).map((q) => pick(quest('quest', q), ['id', 'order', 'nameUk', 'descriptionUk', 'target', 'reward'])),
  // 0.14.0: квести бару й правила роздачі
  barQuests: balance('bar_quests').quests.map((q) => pick(q, ['id', 'npc', 'type', 'mob', 'nameUk', 'goalUk', 'sizes', 'simple'])),
  barRules: balance('bar_quests').rules,
  // 0.16.0: щоденні квести (без службових порогів ринку)
  daily: (({ rules, quests }) => ({
    rules: pick(rules, ['rewardEasy', 'rewardMedium', 'rewardHard', 'resetHour', 'sellHoldMinutes']),
    quests: quests.map((q) => pick(quest('daily', q), ['id', 'tier', 'nameUk', 'descriptionUk', 'noteUk'])),
  }))(balance('daily_quests')),
  // 0.14.2: цукерки й ціни новорічних скінів (зима 2026/27)
  holiday: (({ rules, skins }) => ({ rules, skins }))(balance('holiday')),
  loot: balance('loot').entries,
  // 0.20.0: рівень гравця. Досвід за заняття гра тримає в половинках (незерак: 1 за 2 блоки), тут уже цілий досвід.
  level: {
    ...level.rules,
    xp: Object.fromEntries(
      Object.entries({ ...level.blocks, ...level.crops, ...level.columns, ...level.mobs, ...level.animals, ...level.actions, LOG: level.logs }).map(([k, v]) => [k, v / 2]),
    ),
  },
  // 0.20.0: кейси. На сайт ідуть лише ці рідкості: інших скінів і їхніх шансів тут не має бути взагалі.
  cases: {
    rules: pick(cases.rules, ['purpleStart', 'purpleStep', 'redStart', 'redStep', 'maxUps']),
    calendarFrom: cases.calendarFrom,
    list: cases.cases.map((c) => ({
      id: c.id,
      nameUk: c.nameUk,
      skins: skins.filter((s) => s.set === c.id && ['common', 'rare', 'epic'].includes(s.rarity)).map((s) => ({ id: s.id, weapon: s.weapon, rarity: s.rarity, nameUk: s.name.uk })),
    })),
  },
  mines: {
    ...pick(mines, ['maxLevel', 'buyOverworld', 'buySpecial', 'priceNetherMult', 'priceEndMult', 'upgradePrices', 'overworldIntervalMin', 'overworldIntervalFactor', 'groups', 'special', 'food', 'upgradeMinutes', 'slotLevel', 'slotIntervalMin', 'totemLevel', 'totemIntervalMin', 'eatPointMin', 'upgradeItems']),
  },
};
delete data.elites._meta;

const out = resolve(here, '..', 'src', 'data');
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'wiki.json'), JSON.stringify(data, null, 1) + '\n');
console.log(`wiki.json: v${version}, ${data.weapons.length} стволів, ${data.mobs.length} мобів, ${data.quests.length} квестів`);
