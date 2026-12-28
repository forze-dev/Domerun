// Копіює числа гри з репозиторію в src/data/game.json. Результат комітиться: збірка сайту від гри не залежить.
// Запуск (проєкт лежить у <репозиторій гри>/website):  npm run sync
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const read = (p) => readFileSync(resolve(repo, p), 'utf8');
const balance = (name) => JSON.parse(read(`plugin/src/main/resources/balance/${name}.json`));
const must = (value, what) => {
  if (value === null || value === undefined) throw new Error(`sync: не знайдено ${what}`);
  return value;
};

const releases = read('docs/releases.md');
const version = must(releases.match(/\|\s*Працює зараз\s*\|\s*\*\*(\d+\.\d+\.\d+)\b/)?.[1], 'версію в docs/releases.md');

const yml = read('plugin/src/main/resources/config.yml');
const marketBlock = must(yml.match(/^market:\r?\n((?:[ ].*\r?\n)+)/m)?.[1], 'секцію market у config.yml');
const num = (key) => Number(must(marketBlock.match(new RegExp(`^\\s+${key}:\\s*(\\d+)`, 'm'))?.[1], `market.${key}`));

const config = balance('config');
const data = {
  version,
  sidearm: balance('weapons').sidearm,
  hearts: config.heartsStart,
  rooms: balance('rooms').rooms.map((r) => ({ room: r.room, timerS: r.timerS })),
  weapons: balance('weapons').weapons.map((w) => ({
    id: w.id,
    nameUk: w.nameUk,
    category: w.category,
    damage: w.damage,
    pellets: w.pellets,
    fireRate: w.fireRate,
    magazine: w.magazine,
    reloadS: w.reloadS,
    price: w.price,
  })),
  quests: balance('quests').quests.length,
  questNames: balance('quests')
    .quests.sort((a, b) => a.order - b.order)
    .map((q) => q.nameUk),
  minerMaxLevel: balance('mines').maxLevel,
  market: { feePercent: num('fee_percent'), lotDays: num('ttl_hours') / 24 },
};

const out = resolve(here, '..', 'src', 'data');
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'game.json'), JSON.stringify(data, null, 2) + '\n');
console.log(`game.json: v${version}, ${data.weapons.length} стволів, ${data.quests} квестів`);
