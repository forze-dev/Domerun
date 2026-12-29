// Сторінка /shop. Усе з адреси (?nick=&amount=&status=) недовірене: перевіряється і йде на сторінку
// лише як текст (value / textContent), ніколи як HTML.
import { isTebexUrl, NICK_RE, parseAmount, toPacks } from '../../api/_shop-rules.js';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (id: string) => JSON.parse($(id).textContent!);

const config = json('shop-config') as { pack: number; min: number; max: number; fallback: number };
const text = json('shop-text') as Record<string, string>;
const fill = (key: string, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce((s, [name, value]) => s.replace(`%${name}%`, String(value)), text[key]);

const lang = document.documentElement.lang;
const form = $<HTMLFormElement>('buy');
const nick = $<HTMLInputElement>('nick');
const amount = $<HTMLInputElement>('amount');
const pay = $<HTMLButtonElement>('pay');
const payLabel = pay.querySelector('span')!;
const state = $('state');
const quick = [...form.querySelectorAll<HTMLButtonElement>('button[data-amount]')];

let price: { amount: number; currency: string } | null = null;
let ready = false;
let busy = false;

const params = new URLSearchParams(location.search);
nick.value = (params.get('nick') ?? '').slice(0, 32);
const asked = parseAmount(params.get('amount'));
if (asked) amount.value = String(asked);

function fieldError(input: HTMLInputElement, id: string, message: string) {
  $(id).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

/** Підсумок під полями; повертає кількість рубінів до нарахування або null. */
function update(): number | null {
  const value = parseAmount(amount.value.trim());
  for (const b of quick) b.setAttribute('aria-pressed', String(Number(b.dataset.amount) === value));
  const total = value === null || value === 0 ? null : toPacks(value, config.pack, config.min, config.max);
  fieldError(amount, 'amount-error', total ? '' : text.badAmount);
  $('total').textContent = total ? String(total.rubies) : '0';
  let note = '';
  if (value && total) {
    if (value > config.max) note = fill('aboveMax', { max: total.rubies });
    else if (value < config.min) note = fill('belowMin', { min: total.rubies });
    else if (total.rubies !== value) note = fill('rounded', { pack: config.pack, total: total.rubies });
  }
  $('amount-note').textContent = note;
  const line = $('price');
  line.hidden = !(price && total);
  if (price && total) {
    const sum = new Intl.NumberFormat(lang, { style: 'currency', currency: price.currency }).format(price.amount * total.packs);
    line.textContent = fill('price', { price: sum });
  }
  return total?.rubies ?? null;
}

function nickOk(show: boolean) {
  const ok = NICK_RE.test(nick.value.trim());
  fieldError(nick, 'nick-error', ok || !show ? '' : text.badNick);
  return ok;
}

function showState(message: string) {
  state.textContent = message;
  state.hidden = !message;
}

amount.addEventListener('input', update);
for (const b of quick)
  b.addEventListener('click', () => {
    amount.value = b.dataset.amount!;
    update();
  });
nick.addEventListener('input', () => nickOk(false));
nick.addEventListener('blur', () => nickOk(nick.value !== ''));

/** Адреса цієї сторінки з тим, що вписано: щоб зміна мови не губила нік і суму. */
function keepParams() {
  const next = new URLSearchParams();
  if (NICK_RE.test(nick.value.trim())) next.set('nick', nick.value.trim());
  const value = parseAmount(amount.value.trim());
  if (value) next.set('amount', String(value));
  return next;
}
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('.langs a[hreflang], .hint a[hreflang]');
  if (link) link.search = keepParams().toString();
});

// Стани повернення з Tebex: ?status=done і ?status=cancel.
const status = params.get('status');
if (status === 'done') {
  $('grid').hidden = true;
  $('done').hidden = false;
  if (NICK_RE.test(nick.value)) {
    const who = $('done').querySelector<HTMLElement>('[data-show="nick"]')!;
    who.querySelector('[data-nick]')!.textContent = nick.value;
    who.hidden = false;
  }
  $('done').focus({ preventScroll: true });
}
if (status === 'cancel') $('cancelled').hidden = false;
$('more').addEventListener('click', () => {
  $('done').hidden = true;
  $('grid').hidden = false;
  history.replaceState(null, '', `${location.pathname}?${keepParams()}`);
  amount.focus();
});

if (nick.value) nickOk(true);
update();

/** Чи підключена оплата: питаємо функцію. Нема відповіді = ще не працює. */
async function check() {
  try {
    const response = await fetch('/api/shop', { headers: { Accept: 'application/json' } });
    const info = await response.json();
    if (!response.ok || info.ready !== true) throw new Error('off');
    if (Number.isInteger(info.pack) && info.pack > 0) config.pack = info.pack;
    if (Number.isInteger(info.min) && info.min > 0) config.min = info.min;
    if (Number.isInteger(info.max) && info.max > 0) config.max = info.max;
    if (typeof info.price?.amount === 'number' && /^[A-Z]{3}$/.test(info.price.currency)) price = info.price;
    ready = true;
  } catch {
    ready = false;
  }
  pay.disabled = !ready;
  showState(ready ? '' : text.unavailable);
  update();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!ready || busy) return;
  const okNick = nickOk(true);
  const rubies = update();
  if (!okNick) return nick.focus();
  if (rubies === null) return amount.focus();
  busy = true;
  pay.disabled = true;
  payLabel.textContent = text.opening;
  showState('');
  try {
    const response = await fetch('/api/shop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nick: nick.value.trim(), amount: rubies, lang }),
    });
    const data = await response.json();
    if (!response.ok || !isTebexUrl(data.url)) throw new Error('bad');
    location.assign(data.url);
    return;
  } catch {
    showState(text.failed);
    reset();
  }
});

function reset() {
  busy = false;
  pay.disabled = !ready;
  payLabel.textContent = text.pay;
}
// Повернення кнопкою «назад» із Tebex відновлює сторінку з пам'яті: кнопка не має лишитись заблокованою.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset();
});

check();
