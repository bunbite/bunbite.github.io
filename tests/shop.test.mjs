/* npm test: the rules of the shop (src/backend/handle.js) with a store in memory. When the real database is connected in src/backend/store.js,
   run the same tests with it: add it to `kinds` below. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/backend/handle.js';

const memory = () => {
  const m = new Map();
  let n = 0;
  return {
    m,
    async get(k) {
      const v = m.get(k);
      return v ? { value: JSON.parse(v.s), etag: v.e } : null;
    },
    async set(k, v, { etag, fresh } = {}) {
      const w = m.get(k);
      if (fresh && w) return false;
      if (etag && w?.e !== etag) return false;
      m.set(k, { s: JSON.stringify(v), e: `e${++n}` });
      return true;
    },
    async del(k) {
      m.delete(k);
    },
    async list(p) {
      return [...m.keys()].filter((k) => k.startsWith(p)).sort();
    },
  };
};
const G = (c) => c.repeat(24);
const kinds = {
  memory: () => {
    const store = memory();
    return async (method, path, body, h = {}, query = {}) =>
      handle(
        { store, adminKey: 'boss-key', ip: '1.1.1.1' },
        { method, path, body: body && JSON.parse(JSON.stringify(body)), query, headers: h },
      );
  },
};
const boss = { 'x-admin-key': 'boss-key' };
const at = { key: 'home' };

for (const [kind, make] of Object.entries(kinds))
  test(kind, async (t) => {
    const call = make(),
      a = { 'x-guest': G('a') },
      b = { 'x-guest': G('b') };
    const ok = async (...x) => {
        const r = await call(...x);
        assert.ok(r.status < 300, `${x[0]} ${x[1]}: ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`);
        return r.body;
      },
      bad = async (status, ...x) => {
        const r = await call(...x);
        assert.equal(r.status, status, `${x[1]}: ${JSON.stringify(r.body).slice(0, 200)}`);
        return r.body;
      };
    const order = (h, more = {}) =>
      ok('POST', 'order', { type: 'delivery', address: at, lines: [{ id: 'classic', qty: 2 }], ...more }, h);
    let first;

    await t.test('prices come from the server', async () => {
      first = await order(a, {
        lines: [
          { id: 'classic', qty: 2, price: 0.01 },
          { id: 'fries-m', qty: 1, opts: ['season:peri', 'season:nope'] },
        ],
        total: 1,
        tip: 2,
        note: 'Extra crispy <b>please</b>',
        allergies: ['milk', 'junk'],
        allergyNote: 'No dairy',
      });
      assert.equal(first.totals.subtotal, 29.72);
      assert.equal(first.totals.tax, 2.38);
      assert.equal(first.total, 34.1);
      assert.equal(first.tips[0].rider, first.rider.id);
      assert.deepEqual(first.allergies, ['milk']);
      assert.match(first.clashes[0], /BUNBITE Classic: contains Milk/);
      assert.equal(first.owner, undefined);
      const e = await bad(
        409,
        'POST',
        'order',
        { type: 'delivery', address: at, lines: [{ id: 'classic', qty: 1 }], expect: 1 },
        a,
      );
      assert.ok(e.changed);
    });
    await t.test('nobody sees somebody else’s order', async () => {
      await bad(404, 'GET', 'order', null, b, { id: first.id });
      assert.equal((await ok('GET', 'order', null, b, { id: first.id, k: first.key })).id, first.id);
      await bad(404, 'GET', 'order', null, b, { id: first.id, k: 'x' });
      assert.equal((await ok('GET', 'me', null, b, { orders: 1 })).orders.length, 0);
    });
    await t.test('order types and checks', async () => {
      await bad(400, 'POST', 'order', { type: 'dinein', lines: [{ id: 'classic', qty: 1 }], table: '99' }, b);
      const d = await order(b, { type: 'dinein', table: '7', address: null, tip: 5 });
      assert.equal(d.table, '7');
      assert.equal(d.totals.tip, 0);
      assert.equal(d.rider, undefined);
      const p = await order(b, { type: 'pickup', pickup: { location: 'main' } });
      assert.match(p.pickup.address, /Layer Lane/);
      await bad(
        400,
        'POST',
        'order',
        { type: 'delivery', address: { address: '', area: '' }, lines: [{ id: 'classic', qty: 1 }] },
        b,
      );
      await bad(400, 'POST', 'order', { type: 'delivery', address: at, lines: [] }, b);
      await bad(400, 'POST', 'order', { type: 'boat', lines: [{ id: 'classic', qty: 1 }] }, b);
    });
    await t.test('admin needs the key', async () => {
      await bad(401, 'GET', 'admin/orders');
      await bad(401, 'GET', 'admin/orders', null, { 'x-admin-key': 'boss' });
      assert.equal((await ok('GET', 'admin/orders', null, boss)).orders.length, 3);
    });
    let coupon;
    await t.test('delivered -> coupon -> next order', async () => {
      const o = await order(a);
      assert.equal((await ok('GET', 'me', null, a)).coupons.length, 0);
      for (const s of ['preparing', 'out', 'delivered']) await ok('POST', 'admin/order', { id: o.id, status: s }, boss);
      await ok('POST', 'admin/order', { id: o.id, status: 'delivered' }, boss);
      const w = await ok('GET', 'me', null, a, { orders: 1 });
      assert.equal(w.coupons.length, 1);
      coupon = w.coupons[0];
      assert.equal(coupon.value, 15);
      assert.equal(w.orders.find((x) => x.id === o.id).rewardCoupon.code, coupon.code);
      await bad(
        409,
        'POST',
        'order',
        { type: 'delivery', address: at, lines: [{ id: 'classic', qty: 2 }], coupon: coupon.code },
        b,
      );
      await bad(409, 'POST', 'coupon', { code: coupon.code, lines: [{ id: 'fries-s', qty: 1 }], type: 'delivery' }, a);
      const both = await Promise.all(
        [1, 2].map(() =>
          call(
            'POST',
            'order',
            { type: 'delivery', address: at, lines: [{ id: 'classic', qty: 2 }], coupon: coupon.code },
            a,
          ),
        ),
      );
      assert.deepEqual(both.map((x) => x.status).sort(), [201, 409], 'a coupon can only be used once');
      const used = both.find((x) => x.status === 201).body;
      assert.equal(used.totals.discount, 3.6);
      await ok('POST', 'admin/order', { id: used.id, status: 'cancelled' }, boss);
      assert.equal((await ok('GET', 'me', null, a)).coupons[0].usedOn, null, 'a cancelled order gives the coupon back');
    });
    await t.test('chat and tip belong to one delivery', async () => {
      const o = await order(b);
      await bad(409, 'POST', 'chat', { id: o.id, text: 'hi' }, b);
      await ok('POST', 'admin/order', { id: o.id, status: 'out' }, boss);
      const c = await ok('POST', 'chat', { id: o.id, text: 'Where is my order?' }, b);
      assert.equal(c.messages.length, 1, 'no automatic answer once staff runs the order');
      await bad(404, 'POST', 'chat', { id: o.id, text: 'x' }, a);
      const rs = await ok('POST', 'admin/riders', { link: o.rider.id }, boss),
        r = rs.riders.find((x) => x.id === o.rider.id),
        rh = { 'x-rider': `${r.id}.${r.key}` };
      await bad(401, 'GET', 'rider/orders', null, { 'x-rider': `${r.id}.nope` });
      const mine = await ok('GET', 'rider/orders', null, rh);
      assert.ok(mine.orders.some((x) => x.id === o.id));
      await ok('POST', 'rider/chat', { id: o.id, text: 'Two minutes' }, rh);
      assert.equal((await ok('GET', 'chat', null, b, { id: o.id })).messages.at(-1).from, 'rider');
      const t2 = await ok('POST', 'tip', { id: o.id, amount: 3 }, b);
      assert.equal(t2.totals.tip, 3);
      assert.equal(t2.total, Math.round((o.total + 3) * 100) / 100);
      assert.equal(t2.tips[0].rider, o.rider.id);
      await bad(400, 'POST', 'tip', { id: o.id, amount: -3 }, b);
      await ok('POST', 'rider/status', { id: o.id, status: 'delivered' }, rh);
      await bad(409, 'POST', 'chat', { id: o.id, text: 'thanks' }, b);
      const other = rs.riders.find((x) => x.id !== o.rider.id),
        rs2 = await ok('POST', 'admin/riders', { link: other.id }, boss),
        r2 = rs2.riders.find((x) => x.id === other.id);
      await bad(404, 'POST', 'rider/status', { id: o.id, status: 'delivered' }, { 'x-rider': `${r2.id}.${r2.key}` });
    });
    await t.test('the menu can be changed', async () => {
      const save = (section, id, value, more) => ok('POST', 'admin/catalog', { section, id, value, ...more }, boss);
      await save('products', 'classic', { price: 12.5 });
      assert.equal((await order(b, { lines: [{ id: 'classic', qty: 1 }] })).totals.subtotal, 12.5);
      const n = await save('products', null, {
        name: 'Lemon tart',
        cat: 'desserts',
        price: 4,
        contains: ['egg'],
        state: 'on',
      });
      assert.equal(n.id, 'lemon-tart');
      assert.equal((await order(b, { lines: [{ id: 'lemon-tart', qty: 2 }] })).totals.subtotal, 8);
      await save('products', 'lemon-tart', { state: 'out' });
      await bad(409, 'POST', 'order', { type: 'delivery', address: at, lines: [{ id: 'lemon-tart', qty: 1 }] }, b);
      await save('products', 'lemon-tart', null, { remove: true });
      await bad(409, 'POST', 'order', { type: 'delivery', address: at, lines: [{ id: 'lemon-tart', qty: 1 }] }, b);
      await bad(
        400,
        'POST',
        'admin/catalog',
        { section: 'products', value: { name: 'Bad', cat: 'desserts', price: -2 } },
        boss,
      );
      await bad(400, 'POST', 'admin/catalog', { section: 'nope', value: {} }, boss);
      await bad(
        400,
        'POST',
        'admin/catalog',
        { section: 'products', value: { name: 'X', cat: 'desserts', price: 1, img: 'javascript:alert(1)' } },
        boss,
      );
      const g = await save('ingredients', null, {
        name: 'Truffle mayo',
        cat: 'sauce',
        look: 'garlic',
        price: 1.5,
        diet: 'veg',
        contains: ['egg'],
        state: 'on',
      });
      assert.equal(g.id, 'truffle-mayo');
      await save('products', 'classic', null, { reset: true });
      await save('ingredients', 'beef', { state: 'out' });
      await bad(409, 'POST', 'order', { type: 'delivery', address: at, lines: [{ id: 'classic', qty: 1 }] }, b);
      await save('ingredients', 'beef', { state: 'on' });
      assert.equal((await order(b, { lines: [{ id: 'classic', qty: 1 }] })).totals.subtotal, 11.99);
      await save('ordering', null, { delivery: { on: true, fee: 3, freeOver: 30, min: 5 } });
      assert.equal((await order(b, { lines: [{ id: 'classic', qty: 1 }] })).totals.delivery, 3);
      assert.equal((await order(b, { lines: [{ id: 'classic', qty: 3 }] })).totals.delivery, 0);
    });
    await t.test('accounts and customized burgers', async () => {
      const line = {
        id: 'c-abc',
        qty: 1,
        custom: {
          base: 'classic',
          bun: 'pretzel',
          main: 'beef',
          qty: 2,
          cheese: 'cheddar',
          veggies: ['lettuce', 'tomato', 'onion'],
          sauces: ['smoke'],
          size: 'large',
          extras: ['xsauce'],
          price: 1,
          name: '<img>',
        },
      };
      await bad(401, 'POST', 'order', { type: 'delivery', address: at, lines: [line] }, a);
      await bad(400, 'POST', 'signup', { name: 'Al', email: 'a@b.co', phone: '+1 212 555 0100', password: 'weak' }, a);
      const s = await ok(
        'POST',
        'signup',
        { name: 'Ann Lee', email: 'Ann@Example.com', phone: '+1 212 555 0100', password: 'Strong123' },
        a,
      );
      assert.equal(s.user.hash, undefined);
      await bad(
        409,
        'POST',
        'signup',
        { name: 'Ann Lee', email: 'ann@example.com', phone: '+1 212 555 0100', password: 'Strong123' },
        a,
      );
      await bad(401, 'POST', 'login', { email: 'ann@example.com', password: 'Strong124' }, a);
      const l = await ok('POST', 'login', { email: 'ann@example.com', password: 'Strong123', remember: true }, a),
        h = { ...a, 'x-token': l.token };
      const o = await order(h, {
          lines: [line],
          address: { label: 'Home', address: '5 Test Street', area: 'Queens, NY', save: true },
        }),
        c = o.items[0];
      assert.equal(c.name, 'Your Classic');
      assert.equal(c.price, 21.99);
      assert.deepEqual(c.custom.notes, ['Large', 'Pretzel', '+ Double stack', '+ Extra sauce on the side']);
      assert.equal((await ok('GET', 'me', null, h)).user.addresses[0].address, '5 Test Street');
      await ok('POST', 'logout', {}, h);
      assert.equal((await ok('GET', 'me', null, h)).user, null);
      const d1 = await ok('POST', 'login', { email: 'demo@bunbite.example', password: 'Bunbite@123' }, a),
        d2 = await ok('POST', 'login', { email: 'demo@bunbite.example', password: 'Bunbite@123' }, b);
      await order({ ...a, 'x-token': d1.token });
      assert.ok(
        !(await ok('GET', 'me', null, { 'x-guest': G('c'), 'x-token': d2.token }, { orders: 1 })).orders.length,
        'the demo account is private to each browser',
      );
    });
    await t.test('offers', async () => {
      await ok(
        'POST',
        'admin/coupon',
        {
          code: 'half',
          type: 'percent',
          value: 50,
          limit: 1,
          perCustomer: 1,
          types: ['pickup'],
          show: true,
          fresh: true,
        },
        boss,
      );
      await bad(409, 'POST', 'coupon', { code: 'HALF', lines: [{ id: 'classic', qty: 1 }], type: 'delivery' }, b);
      assert.ok((await ok('GET', 'me', null, b)).coupons.some((c) => c.code === 'HALF'));
      const o = await order(b, { type: 'pickup', lines: [{ id: 'classic', qty: 1 }], coupon: 'half' });
      assert.equal(o.totals.discount, 6);
      await bad(
        409,
        'POST',
        'order',
        { type: 'pickup', lines: [{ id: 'classic', qty: 1 }], coupon: 'HALF' },
        { 'x-guest': G('d') },
      );
    });
    await t.test('wrong keys are slowed down', async () => {
      let r;
      for (let i = 0; i < 14; i++) r = await call('GET', 'admin/orders', null, { 'x-admin-key': `x${i}` });
      assert.equal(r.status, 429);
      assert.equal((await call('GET', 'admin/orders', null, boss)).status, 200);
    });
  });
