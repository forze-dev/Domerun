// Тести функції поповнення з підробленим Tebex: npm test. У мережу не ходить.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/shop.js';
import { isTebexUrl, toPacks, parseAmount } from '../api/_shop-rules.js';

const ENV = { TEBEX_PUBLIC_TOKEN: 'abcd-public', TEBEX_PRIVATE_KEY: 'secret-private', TEBEX_PACKAGE_ID: '123456' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });

/** Підроблений Tebex: запам'ятовує виклики; відповіді можна підмінити. */
function fakeTebex({ basket, add, item } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init, body: init.body && JSON.parse(init.body) });
    if (url.endsWith('/baskets')) return basket ? basket() : json({ data: { ident: 'tbx-abc123', username_id: 'uid-1' } });
    if (url.includes('/packages/')) return item ? item() : json({ data: { id: 123456, total_price: 0.21, currency: 'EUR' } });
    const quantity = calls.at(-1).body.quantity;
    return add ? add(quantity) : json({ data: { packages: [{ id: 123456, in_basket: { quantity } }], links: { checkout: 'https://pay.tebex.io/tbx-abc123' } } });
  };
  return { calls, fetchImpl };
}

function handler(fake, env = ENV) {
  const lines = [];
  return { lines, handle: createHandler({ env, fetchImpl: fake.fetchImpl, log: (line) => lines.push(line) }) };
}

const post = (body, headers = {}) =>
  new Request('https://domerun.com/api/shop', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.7', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const get = () => new Request('https://domerun.com/api/shop');
const good = { nick: 'forze', amount: 49, lang: 'uk' };

test('пачки: вгору, не менше мінімуму й не більше максимуму', () => {
  assert.deepEqual(toPacks(49), { packs: 5, rubies: 50 });
  assert.deepEqual(toPacks(10), { packs: 1, rubies: 10 });
  assert.deepEqual(toPacks(1), { packs: 1, rubies: 10 });
  assert.deepEqual(toPacks(9999), { packs: 500, rubies: 5000 });
  assert.equal(parseAmount('12a'), null);
  assert.equal(parseAmount('-5'), null);
  assert.equal(parseAmount(1.5), null);
});

test('адреса оплати: лише https і домени Tebex', () => {
  assert.ok(isTebexUrl('https://pay.tebex.io/tbx-1'));
  assert.ok(isTebexUrl('https://checkout.tebex.io/checkout/tbx-1'));
  for (const bad of ['http://pay.tebex.io/x', 'https://tebex.io.evil.com/x', 'https://eviltebex.io/x', 'https://a:b@pay.tebex.io/x', 'javascript:alert(1)', '', undefined])
    assert.equal(isTebexUrl(bad), false, String(bad));
});

test('добрий запит: кошик з IP покупця, 5 пачок, адреса Tebex', async () => {
  const fake = fakeTebex();
  const { handle, lines } = handler(fake);
  const response = await handle(post(good));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { url: 'https://pay.tebex.io/tbx-abc123' });
  const [basket, add] = fake.calls;
  assert.equal(basket.url, 'https://headless.tebex.io/api/accounts/abcd-public/baskets');
  assert.equal(basket.headers.Authorization, `Basic ${Buffer.from('abcd-public:secret-private').toString('base64')}`);
  assert.deepEqual(basket.body, {
    username: 'forze',
    complete_url: 'https://domerun.com/shop?status=done&nick=forze',
    cancel_url: 'https://domerun.com/shop?status=cancel&nick=forze&amount=50',
    complete_auto_redirect: true,
    ip_address: '203.0.113.7',
  });
  assert.equal(add.url, 'https://headless.tebex.io/api/baskets/tbx-abc123/packages');
  assert.deepEqual(add.body, { package_id: '123456', quantity: 5, variable_data: { username_id: 'uid-1' } });
  assert.equal(add.headers.Authorization, undefined);
  assert.deepEqual(lines, []);
});

test('повернення мовою сторінки, на preview і з іншим розміром пачки', async () => {
  const fake = fakeTebex();
  const { handle } = handler(fake, { ...ENV, VERCEL_ENV: 'preview', VERCEL_URL: 'x.vercel.app', TEBEX_PACK_SIZE: '100' });
  await handle(post({ nick: 'a_1', amount: '150', lang: 'en' }));
  assert.equal(fake.calls[0].body.complete_url, 'https://x.vercel.app/en/shop?status=done&nick=a_1');
  assert.equal(fake.calls[1].body.quantity, 2);
});

test('без IP приватний ключ не відправляється', async () => {
  const fake = fakeTebex();
  const { handle } = handler(fake);
  await handle(post(good, { 'x-real-ip': 'not-an-ip' }));
  assert.equal(fake.calls[0].headers.Authorization, undefined);
  assert.equal(fake.calls[0].body.ip_address, undefined);
});

test('нема налаштувань: чесне «не працює», Tebex не чіпаємо', async () => {
  for (const env of [{}, { ...ENV, TEBEX_PRIVATE_KEY: '' }, { ...ENV, TEBEX_PACKAGE_ID: '../x' }, { ...ENV, TEBEX_PACK_SIZE: '0' }]) {
    const fake = fakeTebex();
    const { handle } = handler(fake, env);
    assert.deepEqual(await (await handle(get())).json(), { ready: false });
    const response = await handle(post(good));
    assert.equal(response.status, 503);
    assert.equal(fake.calls.length, 0);
  }
});

test('GET віддає ціну пачки з Tebex і не віддає ключів', async () => {
  const fake = fakeTebex();
  const { handle } = handler(fake);
  const text = await (await handle(get())).text();
  assert.deepEqual(JSON.parse(text), { ready: true, pack: 10, min: 10, max: 5000, price: { amount: 0.21, currency: 'EUR' } });
  assert.ok(!text.includes('secret-private'));
});

test('GET: нема такого товару = не працює; збій Tebex = без ціни', async () => {
  const missing = handler(fakeTebex({ item: () => json({}, 404) }));
  assert.deepEqual(await (await missing.handle(get())).json(), { ready: false });
  const down = handler(fakeTebex({ item: () => json({}, 500) }));
  assert.deepEqual(await (await down.handle(get())).json(), { ready: true, pack: 10, min: 10, max: 5000 });
});

test('погані дані відхиляються до звернення в Tebex', async () => {
  const fake = fakeTebex();
  const { handle } = handler(fake);
  const cases = [
    [post({ ...good, nick: 'ab' }), 400],
    [post({ ...good, nick: 'a'.repeat(17) }), 400],
    [post({ ...good, nick: '<script>' }), 400],
    [post({ ...good, nick: 'forze\n' }), 400],
    [post({ ...good, nick: ['forze'] }), 400],
    [post({ ...good, amount: 0 }), 400],
    [post({ ...good, amount: -10 }), 400],
    [post({ ...good, amount: 5001 }), 400],
    [post({ ...good, amount: '1e3' }), 400],
    [post('{'), 400],
    [post('null'), 400],
    [post('x'.repeat(2000)), 413],
    [post(good, { 'Content-Type': 'text/plain' }), 415],
    [new Request('https://domerun.com/api/shop', { method: 'PUT' }), 405],
  ];
  for (const [request, status] of cases) assert.equal((await handle(request)).status, status);
  assert.equal(fake.calls.length, 0);
});

test('помилки Tebex: 502 без подробиць гравцю, у лозі без ніка й ключів', async () => {
  const bad = {
    'кошик 422': { basket: () => json({ detail: 'private stuff' }, 422) },
    'нема username_id': { basket: () => json({ data: { ident: 'tbx-1' } }) },
    'дивний ident': { basket: () => json({ data: { ident: '../x', username_id: 1 } }) },
    'товар 400': { add: () => json({}, 400) },
    'не та кількість': { add: () => json({ data: { packages: [{ id: 123456, in_basket: { quantity: 1 } }] } }) },
    'чужа адреса': { add: () => json({ data: { links: { checkout: 'https://evil.example/pay' } } }) },
    'не JSON': { add: () => new Response('<html>') },
    'нема мережі': { basket: () => Promise.reject(new TypeError('fetch failed')) },
  };
  for (const [name, fake] of Object.entries(bad)) {
    const { handle, lines } = handler(fakeTebex(fake));
    const response = await handle(post(good));
    assert.equal(response.status, 502, name);
    assert.deepEqual(await response.json(), { error: 'tebex' }, name);
    assert.equal(lines.length, 1, name);
    assert.doesNotMatch(lines[0], /forze|secret|private|203\.0/, name);
  }
});

test('Tebex мовчить: 504', async () => {
  const slow = createHandler({
    env: ENV,
    timeoutMs: 20,
    log: () => {},
    fetchImpl: (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  });
  // таймер AbortSignal.timeout не тримає процес живим, тому тримаємо його самі
  const keep = setTimeout(() => {}, 1000);
  assert.equal((await slow(post(good))).status, 504);
  clearTimeout(keep);
});
