// Сторінка /shop. Усе з адреси (?nick=&amount=) недовірене: перевіряється і йде на сторінку лише як текст
// (value / textContent), ніколи як HTML.

const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const text = JSON.parse($('shop-text').textContent!) as Record<string, string>;

const form = $<HTMLFormElement>('buy');
const nick = $<HTMLInputElement>('nick');
const amount = $<HTMLInputElement>('amount');
const pay = $<HTMLAnchorElement>('pay');
const copy = $<HTMLButtonElement>('copy');
const comment = $('comment');
const quick = [...form.querySelectorAll<HTMLButtonElement>('button[data-amount]')];

// Межі платежу в Банку.
const min = Number(form.dataset.min);
const max = Number(form.dataset.max);

/** Ціле невід’ємне число з рядка; null, якщо це не воно. */
const parseInteger = (value: string | null) => (value && /^\d+$/.test(value.trim()) ? Number(value) : null);

/** Сума, яку прийме Банка; null, якщо в полі не вона. */
const parseAmount = (value: string) => {
  const n = parseInteger(value);
  return n !== null && n >= min && n <= max ? n : null;
};

function amountProblem() {
  const n = parseInteger(amount.value);
  if (n === null) return text.badAmount;
  return n < min ? text.tooSmall : n > max ? text.tooBig : '';
}

/** Посилання з налаштувань: лише https на send.monobank.ua/jar/…, інакше оплати нема. */
function jarUrl() {
  try {
    const url = new URL(form.dataset.jar ?? '');
    return url.protocol === 'https:' && url.hostname === 'send.monobank.ua' && url.pathname.startsWith('/jar/') ? url : null;
  } catch {
    return null;
  }
}
const jar = jarUrl();
pay.hidden = !jar;
$('pay-off').hidden = Boolean(jar);

const params = new URLSearchParams(location.search);
nick.value = (params.get('nick') ?? '').slice(0, 32);
// Гра передає, скільки бракує: це може бути менше за мінімум Банки, тоді підставляємо мінімум (і так само з максимумом).
const asked = parseInteger(params.get('amount'));
if (asked !== null) amount.value = String(Math.min(max, Math.max(min, asked)));

function fieldError(input: HTMLInputElement, id: string, message: string) {
  $(id).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

const validNick = () => (NICK_RE.test(nick.value.trim()) ? nick.value.trim() : '');

function update() {
  const value = parseAmount(amount.value);
  const name = validNick();
  for (const b of quick) b.setAttribute('aria-pressed', String(Number(b.dataset.amount) === value));
  fieldError(amount, 'amount-error', amountProblem());
  $('total').textContent = value ? String(value) : '0';
  comment.textContent = name || text.noNick;
  comment.dataset.empty = String(!name);
  if (jar) {
    // ?a= (сума) і ?t= (коментар): Банка підставляє їх у форму (перевірено вручну), але офіційно не описує.
    // Тому на сторінці лишається «перевір нік» і запасна кнопка копіювання.
    const url = new URL(jar);
    if (value) url.searchParams.set('a', String(value));
    if (name) url.searchParams.set('t', name);
    pay.href = url.href;
  }
}

function nickOk(show: boolean) {
  const ok = Boolean(validNick());
  fieldError(nick, 'nick-error', ok || !show ? '' : text.badNick);
  return ok;
}

amount.addEventListener('input', update);
for (const b of quick)
  b.addEventListener('click', () => {
    amount.value = b.dataset.amount!;
    update();
  });
nick.addEventListener('input', () => {
  nickOk(false);
  update();
});
nick.addEventListener('blur', () => nickOk(nick.value !== ''));
form.addEventListener('submit', (e) => e.preventDefault());

// Без правильного ніка й суми Банку не відкриваємо.
const guard = (e: Event) => {
  if (!nickOk(true)) {
    e.preventDefault();
    nick.focus();
  } else if (!parseAmount(amount.value)) {
    e.preventDefault();
    amount.focus();
  }
};
pay.addEventListener('click', guard);
pay.addEventListener('auxclick', guard);

let timer = 0;
copy.addEventListener('click', async () => {
  if (!nickOk(true)) return nick.focus();
  let message = text.copied;
  try {
    await navigator.clipboard.writeText(validNick());
  } catch {
    message = text.copyFail;
    getSelection()?.selectAllChildren(comment);
  }
  copy.textContent = message;
  $('copy-status').textContent = message;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    copy.textContent = text.copy;
    $('copy-status').textContent = '';
  }, 1800);
});

/** Зміна мови не має губити нік і суму. */
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('.langs a[hreflang], .hint a[hreflang]');
  if (!link) return;
  const next = new URLSearchParams();
  const value = parseAmount(amount.value);
  if (validNick()) next.set('nick', validNick());
  if (value) next.set('amount', String(value));
  link.search = next.toString();
});

if (nick.value) nickOk(true);
update();
