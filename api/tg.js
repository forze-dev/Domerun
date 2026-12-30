// Vercel Function міні-апки Domerun: POST /api/tg/<метод> -> POST <TG_API_BASE>/tg/api/<метод>.
// Лише пересилає: секретів тут немає, підпис Telegram перевіряє сервер гри (плагін DomerunTelegram).
// Джерело: telegram/miniapp/proxy/tg.js у репозиторії гри; у репозиторій сайту копіює tools/publish.mjs (api/tg.js).
// Маршрут: rewrite у vercel.json  /api/tg/(.*)  ->  /api/tg?path=$1  (":path*" у destination Vercel не приймає).

const DEFAULT_BASE = 'http://149.50.101.237:25717';
const METHODS = new Set([
  'me', 'link/code', 'online', 'records', 'market', 'cases', 'gifts',
  'tiktok/set', 'tiktok/clear', 'tiktok/claim', 'live/start', 'live/stop',
  // Лише для адміна (перевіряє сервер гри при кожному виклику).
  'admin/requests', 'admin/approve', 'admin/reject', 'admin/revoke',
  'admin/events', 'admin/event', 'admin/event-votes', 'admin/players', 'admin/accounts',
  'admin/payments', 'admin/payment-credit', 'admin/payment-reject', 'admin/payment-reopen', 'admin/rubies', 'admin/player', 'admin/reward',
  // Голосування (v1.3).
  'event/current', 'event/vote',
]);
const MAX_BODY = 4096;
const MAX_INIT_DATA = 8192;
const MAX_REPLY = 512 * 1024;
const TIMEOUT_MS = 8000;

function reply(status, text) {
  return new Response(text, {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

const fail = (status, code, message) => reply(status, JSON.stringify({ error: { code, message } }));
const offline = (status) => fail(status, 'server_offline', 'Сервер гри зараз не відповідає. Спробуйте за хвилину.');
const tooBig = () => fail(413, 'bad_request', 'Запит завеликий.');

/** Метод із шляху /api/tg/<метод> або з ?path=, який додає rewrite. */
function methodOf(url) {
  const fromQuery = url.searchParams.getAll('path').join('/');
  const found = fromQuery || (/\/api\/tg\/(.+)$/.exec(url.pathname)?.[1] ?? '');
  return found.replace(/\/+$/, '');
}

/** Читає не більше `limit` байтів; null = більше. */
async function readCapped(stream, limit) {
  if (!stream) return new Uint8Array(0);
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const isObject = (text) => {
  try {
    const v = JSON.parse(text);
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  } catch {
    return false;
  }
};

export function createHandler({ base = process.env.TG_API_BASE || DEFAULT_BASE, timeoutMs = TIMEOUT_MS } = {}) {
  const root = base.replace(/\/+$/, '');
  return async function handle(request) {
    const method = methodOf(new URL(request.url));
    if (!METHODS.has(method)) return fail(404, 'method', 'Невідомий запит.');
    if (request.method !== 'POST') return fail(405, 'method', 'Невідомий запит.');

    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return tooBig();
    const raw = await readCapped(request.body, MAX_BODY);
    if (raw === null) return tooBig();
    const body = raw.length ? Buffer.from(raw).toString('utf8') : '{}';
    if (!isObject(body)) return fail(400, 'bad_request', 'Незрозумілий запит.');

    // Далі йде лише цей заголовок клієнта: ні cookie, ні адреси, ні User-Agent.
    const headers = { 'Content-Type': 'application/json' };
    const initData = request.headers.get('x-tg-init-data');
    if (initData) {
      if (initData.length > MAX_INIT_DATA) return tooBig();
      headers['X-Tg-Init-Data'] = initData;
    }

    try {
      const upstream = await fetch(`${root}/tg/api/${method}`, {
        method: 'POST',
        headers,
        body,
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const bytes = await readCapped(upstream.body, MAX_REPLY);
      const text = bytes === null ? '' : Buffer.from(bytes).toString('utf8');
      // Не наш JSON (стара версія плагіна, чужа сторінка) = API гри недоступний.
      return isObject(text) ? reply(upstream.status, text) : offline(502);
    } catch (e) {
      return offline(e?.name === 'TimeoutError' ? 504 : 502);
    }
  };
}

export default { fetch: createHandler() };
