// Vercel Function поповнення рубінів. GET /api/shop: чи працює оплата й ціна пачки.
// POST /api/shop {nick, amount, lang}: створює кошик Tebex (Headless API) і віддає адресу сторінки оплати.
// Рубіни нараховує не сайт, а плагін Tebex на сервері гри командою товару.
//
// Змінні середовища Vercel (у коді й git ключів нема):
//   TEBEX_PUBLIC_TOKEN  Public Token магазину
//   TEBEX_PRIVATE_KEY   Private Key: без нього Tebex не приймає IP покупця від нашого сервера
//   TEBEX_PACKAGE_ID    номер товару «10 рубінів»
//   TEBEX_PACK_SIZE     не обов'язково: скільки рубінів у товарі (типово 10)
// Документація: https://docs.tebex.io/developers/headless-api
import { isIP } from 'node:net';
import { isTebexUrl, MAX_AMOUNT, MIN_AMOUNT, NICK_RE, PACK, parseAmount, toPacks } from './_shop-rules.js';

const API = 'https://headless.tebex.io/api';
const SITE = 'https://domerun.com';
const LANG_PREFIX = { uk: '', en: '/en', ru: '/ru' };
const MAX_BODY = 1024;
const TIMEOUT_MS = 8000;
/** Відповіді Tebex, які означають «налаштовано не так», а не тимчасовий збій. */
const MISCONFIGURED = new Set([400, 401, 403, 404, 422]);

const reply = (status, data) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
const fail = (status, error) => reply(status, { error });

/** Налаштування зі змінних середовища; null = оплату ще не підключено. */
function settings(env) {
  const token = env.TEBEX_PUBLIC_TOKEN?.trim();
  const key = env.TEBEX_PRIVATE_KEY?.trim();
  const id = env.TEBEX_PACKAGE_ID?.trim();
  const pack = parseAmount(env.TEBEX_PACK_SIZE?.trim() || String(PACK));
  if (!token || !/^[A-Za-z0-9-]+$/.test(token) || !key || !id || !/^[A-Za-z0-9_-]+$/.test(id) || !pack || pack > MAX_AMOUNT) return null;
  // Куди Tebex повертає гравця. Адресу з запиту не беремо: її можна підробити.
  const preview = env.VERCEL_ENV === 'preview' && env.VERCEL_URL ? `https://${env.VERCEL_URL}` : '';
  return { token, key, id, pack, site: (env.SITE_URL || preview || SITE).replace(/\/+$/, '') };
}

/** Vercel сам ставить ці заголовки з адресою того, хто прийшов, і затирає надіслані клієнтом. */
function clientIp(request) {
  const ip = (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || '').trim();
  return isIP(ip) ? ip : '';
}

/** Читає не більше `limit` байтів; null = більше. */
async function readCapped(stream, limit) {
  if (!stream) return '';
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

class TebexError extends Error {
  constructor(step, status) {
    super(`tebex ${step}: ${status}`);
    this.status = status;
  }
}

export function createHandler({ env = process.env, fetchImpl = (...args) => fetch(...args), timeoutMs = TIMEOUT_MS, log = console.error } = {}) {
  async function tebex(step, url, { body, auth } = {}) {
    const headers = { Accept: 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = `Basic ${Buffer.from(auth).toString('base64')}`;
    const response = await fetchImpl(url, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body && JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new TebexError(step, response.status);
    const data = (await response.json())?.data;
    if (!data || typeof data !== 'object') throw new TebexError(step, 'no data');
    return data;
  }

  async function info(config) {
    const open = { ready: true, pack: config.pack, min: MIN_AMOUNT, max: MAX_AMOUNT };
    try {
      const item = await tebex('package', `${API}/accounts/${config.token}/packages/${config.id}`);
      const amount = Number(item.total_price ?? item.base_price);
      if (amount > 0 && /^[A-Z]{3}$/.test(item.currency)) open.price = { amount, currency: item.currency };
    } catch (e) {
      log(e.message);
      if (MISCONFIGURED.has(e.status)) return { ready: false };
    }
    return open;
  }

  async function checkout(config, { nick, rubies, packs, lang, ip }) {
    const back = (status, extra = {}) =>
      `${config.site}${LANG_PREFIX[lang]}/shop?${new URLSearchParams({ status, nick, ...extra })}`;
    const basket = await tebex('basket', `${API}/accounts/${config.token}/baskets`, {
      auth: ip ? `${config.token}:${config.key}` : undefined,
      body: {
        username: nick,
        complete_url: back('done'),
        cancel_url: back('cancel', { amount: String(rubies) }),
        complete_auto_redirect: true,
        ...(ip && { ip_address: ip }),
      },
    });
    // Без username_id команда не знала б, кому нараховувати: краще не брати грошей.
    if (!/^[A-Za-z0-9-]+$/.test(basket.ident ?? '') || !basket.username_id) throw new TebexError('basket', 'incomplete');
    const filled = await tebex('add', `${API}/baskets/${basket.ident}/packages`, {
      body: { package_id: config.id, quantity: packs, variable_data: { username_id: String(basket.username_id) } },
    });
    // Якщо Tebex поклав іншу кількість (напр. увімкнено Quantity Lock), гравець заплатив би не за те, що бачив.
    const added = filled.packages?.find((p) => String(p.id) === config.id)?.in_basket?.quantity;
    if (added !== undefined && Number(added) !== packs) throw new TebexError('add', `quantity ${added} instead of ${packs}`);
    const url = filled.links?.checkout ?? `https://pay.tebex.io/${basket.ident}`;
    if (!isTebexUrl(url)) throw new TebexError('add', 'foreign checkout url');
    return url;
  }

  return async function handle(request) {
    const config = settings(env);
    if (request.method === 'GET') return reply(200, config ? await info(config) : { ready: false });
    if (request.method !== 'POST') return fail(405, 'method');
    // JSON з чужого сайту браузер без дозволу CORS не надішле, а дозволу ми не даємо.
    if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415, 'type');
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return fail(413, 'too_big');
    const raw = await readCapped(request.body, MAX_BODY);
    if (raw === null) return fail(413, 'too_big');
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(400, 'json');
    }
    const nick = typeof body?.nick === 'string' ? body.nick : '';
    if (!NICK_RE.test(nick)) return fail(400, 'nick');
    const amount = parseAmount(body.amount);
    if (amount === null || amount < 1 || amount > MAX_AMOUNT) return fail(400, 'amount');
    const lang = Object.hasOwn(LANG_PREFIX, body.lang) ? body.lang : 'uk';
    if (!config) return fail(503, 'not_configured');

    const { packs, rubies } = toPacks(amount, config.pack);
    try {
      return reply(200, { url: await checkout(config, { nick, rubies, packs, lang, ip: clientIp(request) }) });
    } catch (e) {
      // У лог лише крок і код: без ніка, IP і ключів.
      log(e instanceof TebexError ? e.message : `tebex request: ${e?.name}`);
      return fail(e?.name === 'TimeoutError' ? 504 : 502, 'tebex');
    }
  };
}

export default { fetch: createHandler() };
