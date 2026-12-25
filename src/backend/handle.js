/* The rules of the shop: orders, prices, accounts, coupons, chat, tips, the restaurant panel. No server code and no database in here.
   The same file is used in two places:
   - demo (now): inside the browser, with localStorage as the store (src/services/api.js)
   - live: on the server, through src/app/api/shop/[...path]/route.server.js, with the store in src/backend/store.js

   handle(ctx, { method, path, query, body, headers }) -> { status, body }
   ctx = { store, adminKey, local, ip, shopTime }        store: see src/backend/store.js

   What the browser sends is never trusted: prices, coupons, tax and tips are worked out again here from the catalogue.          */
import {
  CAT,
  SECTIONS,
  DEFAULTS,
  applyCatalog,
  allergensOf,
  allergenName,
  EXTRAS,
  optionsOf,
} from '../data/catalog.js';
import { MENU, money } from '../data/menu.js';
import { KIT, BASES, cents } from '../data/kit.js';
import { SHOP, openState } from '../data/config.js';
import { clean, fromBase, diff } from '../data/recipe.js';
import { extraChanges } from '../data/catalog.js';
import { quote, couponProblem, priceCustom, TYPES } from '../data/price.js';
import { ADDRESSES, placeOf, shopNow } from '../data/places.js';
import { orderState, flowOf, isOver, DONE } from '../data/order-state.js';

const J = (status, body) => ({ status, body });
class Oops extends Error {
  constructor(status, message, more = {}) {
    super(message);
    Object.assign(this, { status, more });
  }
}
const no = (status, message, more) => {
  throw new Oops(status, message, more);
};

/* ------------------------------------------------------------------ small tools */
const text = (v, n) =>
  typeof v === 'string' || typeof v === 'number'
    ? String(v)
        .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
        .trim()
        .slice(0, n)
    : '';
const num = (v, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rnd = (n, abc = ABC) => {
  const out = [];
  while (out.length < n)
    for (const x of crypto.getRandomValues(new Uint8Array(n * 2)))
      if (x < 256 - (256 % abc.length) && out.length < n) out.push(abc[x % abc.length]);
  return out.join('');
};
const secret = () => rnd(32, 'abcdefghijklmnopqrstuvwxyz0123456789');
const enc = new TextEncoder(),
  hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const pass = async (p, salt) => {
  const k = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 },
      k,
      256,
    ),
  );
};
/** both are hashed first, so they are equally long, and every character is compared */
const same = async (a, b) => {
  const [x, y] = await Promise.all([sha(`k${a}`), sha(`k${b}`)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
};
const EMAIL = /^[^\s@/]+@[^\s@/]+\.[^\s@/]{2,}$/,
  PHONE = /^[+(\d][\d\s().-]{6,17}$/,
  ID = /^BB-\d{4,7}$/;

const val = async (s, k, d = null) => (await s.get(k))?.value ?? d;
/** read, change, write; again when somebody else wrote in between. f returns the new value, or undefined to leave it */
async function mutate(s, key, f, make = null) {
  for (let i = 0; i < 12; i++) {
    const was = await s.get(key);
    if (!was && make === null) return null;
    const next = await f(was ? was.value : typeof make === 'function' ? make() : JSON.parse(JSON.stringify(make)));
    if (next === undefined) return was?.value ?? null;
    if (await s.set(key, next, was ? { etag: was.etag } : { fresh: true })) return next;
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 60 * (i + 1)));
  }
  no(503, 'Busy just now. Please try again.');
}
/** at most n of something in so many minutes */
async function limit(s, what, n, minutes) {
  const now = Date.now(),
    key = `limit/${what.replace(/[^\w@.:-]/g, '_').slice(0, 120)}`;
  let full = false;
  await mutate(
    s,
    key,
    (v) => {
      const x = v.until > now ? v : { until: now + minutes * 60000, n: 0 };
      full = x.n >= n;
      if (full) return undefined;
      return { ...x, n: x.n + 1 };
    },
    { until: 0, n: 0 },
  );
  if (full) no(429, 'That was a lot of tries. Wait a few minutes and try again.');
}
const inBatches = async (list, f, size = 20) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(...(await Promise.all(list.slice(i, i + size).map(f))));
  return out;
};

/* ------------------------------------------------------------------ who is asking
   guest: a random id that this browser made up and keeps. token: somebody who logged in.                                       */
async function whoIs(ctx, req) {
  const g = text(req.headers['x-guest'], 64),
    guest = /^[a-z0-9]{20,64}$/.test(g) ? `g-${(await sha(g)).slice(0, 32)}` : null,
    token = text(req.headers['x-token'], 64);
  let user = null;
  if (token) {
    const s = await val(ctx.store, `session/${await sha(token)}`);
    if (s && s.until > Date.now()) user = await val(ctx.store, `user/${s.user}`);
  }
  return { guest, user, owner: user ? `u-${user.id}` : guest, owners: [user && `u-${user.id}`, guest].filter(Boolean) };
}
const publicUser = (u) =>
  u
    ? { name: u.name, email: u.email, phone: u.phone || '', addresses: u.addresses || [], allergies: u.allergies || [] }
    : null;
async function isAdmin(ctx, req) {
  if (ctx.local) return true;
  if (!ctx.adminKey)
    no(
      503,
      'The admin panel has no key yet. Set the environment variable ADMIN_KEY on the server, then start or deploy the site again.',
    );
  if (await same(req.headers['x-admin-key'] || '', ctx.adminKey)) return true;
  await limit(ctx.store, `admin-${ctx.ip}`, 12, 15);
  no(401, 'Wrong key.');
}
const riders = (s) => val(s, 'riders', RIDERS);
const RIDERS = [
  { id: 'arjun', name: 'Arjun', vehicle: 'NY BB 2026', rating: 4.9, phone: '+1 (212) 555-0143', on: true },
  { id: 'meera', name: 'Meera', vehicle: 'NY BB 7731', rating: 4.8, phone: '+1 (212) 555-0144', on: true },
  { id: 'kabir', name: 'Kabir', vehicle: 'NY BB 4410', rating: 5, phone: '+1 (212) 555-0145', on: true },
];
async function isRider(ctx, req) {
  const [id, key] = text(req.headers['x-rider'], 120).split('.'),
    r = (await riders(ctx.store)).find((x) => x.id === id && x.on && x.key);
  if (!r || !(await same(key || '', r.key))) {
    await limit(ctx.store, `rider-${ctx.ip}`, 20, 15);
    no(401, 'This rider link does not work any more. Ask the restaurant for a new one.');
  }
  return r;
}

/* ------------------------------------------------------------------ coupons
   coupon/<CODE>: { code, kind: 'reward' | 'game' | 'offer', owner, type, value, maxOff, min, types, expiresAt, usedOn, ... }
   An offer is for everybody: used = { owner: times }, perCustomer, limit                                                       */
const showCoupon = (c) => ({
  code: c.code,
  kind: c.kind,
  title: c.title,
  type: c.type,
  value: c.value,
  percent: c.type === 'percent' ? c.value : null,
  maxOff: c.maxOff || 0,
  min: c.min || 0,
  types: c.types || [],
  expiresAt: c.expiresAt || null,
  usedOn: c.kind === 'offer' ? null : c.usedOn || null,
});
const times = (c, who) => who.owners.reduce((a, o) => a + (c.used?.[o] || 0), 0);
function offerProblem(c, who) {
  if (c.kind === 'offer') {
    if (!c.on) return 'That code isn’t valid.';
    if (c.startsAt && c.startsAt > Date.now()) return 'That code doesn’t work yet.';
    if (c.limit && Object.values(c.used || {}).reduce((a, b) => a + b, 0) >= c.limit)
      return 'That code is all used up.';
    if (c.perCustomer && times(c, who) >= c.perCustomer) return 'You already used that code.';
    return null;
  }
  return who.owners.includes(c.owner) ? null : 'That code belongs to somebody else.';
}
async function findCoupon(ctx, who, code, subtotal, type) {
  const c = await val(
      ctx.store,
      `coupon/${text(code, 24)
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '')}`,
    ),
    bad = !c ? 'That code isn’t valid.' : offerProblem(c, who) || couponProblem(c, subtotal, type, money);
  return { coupon: c, bad };
}
/** hand out the reward once a customer's order has arrived. reward/<owner> makes sure that it happens once */
async function reward(ctx, order) {
  const r = CAT.loyalty;
  if (!r.on || (r.members && !order.owner.startsWith('u-'))) return null;
  let give = false,
    count = 0;
  await mutate(
    ctx.store,
    `reward/${order.owner}`,
    (v) => {
      if (v.orders.includes(order.id)) return undefined;
      count = v.orders.length + 1;
      give = count === 1 || (r.every > 0 && count % r.every === 0);
      return { orders: [...v.orders, order.id].slice(-400) };
    },
    { orders: [] },
  );
  if (!give) return null;
  const c = {
    code: `THANKS-${rnd(5)}`,
    kind: 'reward',
    owner: order.owner,
    title: count === 1 ? r.title : `Thanks for order number ${count}`,
    type: r.type,
    value: Number(r.value),
    maxOff: Number(r.maxOff) || 0,
    min: Number(r.min) || 0,
    types: r.types,
    expiresAt: Date.now() + num(r.days, 1, 730) * 864e5,
    from: order.id,
    createdAt: Date.now(),
  };
  await ctx.store.set(`coupon/${c.code}`, c, { fresh: true });
  await ctx.store.set(`wallet/${order.owner}/${c.code}`, 1, {});
  return c.code;
}

/* ------------------------------------------------------------------ orders
   order/<id> is the order, own/<owner>/<id> and feed/<newest first>-<id> are the lists                                          */
const feedKey = (o) => `feed/${String(9999999999999 - o.placedAt)}-${o.id}`;
/** brings a stored order up to date: a demo order that arrived by itself gets its status and its reward */
async function settle(ctx, o) {
  if (!o || (isOver(o.status) && o.settled)) return o;
  const st = orderState(o);
  if (!DONE.includes(st.status)) return o;
  let first = false;
  const next = await mutate(ctx.store, `order/${o.id}`, (v) => {
    if (v.settled) return undefined;
    first = true;
    return { ...v, status: st.status, settled: true, log: { ...v.log, [st.status]: v.log?.[st.status] || Date.now() } };
  });
  if (!first) return next;
  const code = await reward(ctx, next);
  return code ? mutate(ctx.store, `order/${o.id}`, (v) => ({ ...v, reward: code })) : next;
}
/** what a customer may see of an order */
function forCustomer(o, coupon) {
  const { owner, staffNote, ip, ...rest } = o;
  void owner;
  void staffNote;
  void ip;
  return { ...rest, demo: o.auto, ...(coupon && { rewardCoupon: showCoupon(coupon) }) };
}
const withReward = async (ctx, o) => forCustomer(o, o.reward ? await val(ctx.store, `coupon/${o.reward}`) : null);
async function ownOrder(ctx, who, id, key) {
  if (!ID.test(id || '')) no(404, 'No such order.');
  const o = await val(ctx.store, `order/${id}`);
  if (!o || !(who.owners.includes(o.owner) || (key && (await same(key, o.key)))))
    no(404, 'We couldn’t find that order.');
  return settle(ctx, o);
}
async function ordersOf(ctx, who) {
  const ids = new Set();
  for (const w of who.owners) for (const k of await ctx.store.list(`own/${w}/`)) ids.add(k.split('/').pop());
  const all = await inBatches([...ids].slice(-60), async (id) => {
    const o = await val(ctx.store, `order/${id}`);
    return o && withReward(ctx, await settle(ctx, o));
  });
  return all.filter(Boolean).sort((a, b) => b.placedAt - a.placedAt);
}
async function walletOf(ctx, who) {
  const codes = new Set();
  for (const w of who.owners) for (const k of await ctx.store.list(`wallet/${w}/`)) codes.add(k.split('/').pop());
  const mine = (await inBatches([...codes], (c) => val(ctx.store, `coupon/${c}`))).filter(Boolean);
  const open = (await inBatches(await ctx.store.list('offer/'), (k) => val(ctx.store, `coupon/${k.slice(6)}`))).filter(
    (c) => c && c.show && !offerProblem(c, who) && !(c.expiresAt && c.expiresAt < Date.now()),
  );
  return [...mine, ...open]
    .map(showCoupon)
    .sort(
      (a, b) =>
        !!a.usedOn - !!b.usedOn ||
        (b.kind === 'reward') - (a.kind === 'reward') ||
        (a.expiresAt || 9e15) - (b.expiresAt || 9e15),
    );
}

/** the lines of a bag as the browser sent them -> only what exists, is for sale and belongs together */
function readLines(sent) {
  if (!Array.isArray(sent) || !sent.length) no(400, 'Your bag is empty.');
  if (sent.length > 40) no(400, 'That is more than one order can hold. Please call us.');
  const sold = (n) => no(409, `${n} is sold out right now. Take it out of your bag to go on.`, { sold: n });
  return sent.map((l) => {
    const qty = Math.round(num(l?.qty, 1, 20)),
      note = text(l?.note, 160),
      key = text(l?.key, 120);
    if (l?.custom) {
      const base = BASES[l.custom.base];
      if (!base) no(400, 'We don’t know that burger.');
      if (KIT[l.custom.main]?.state !== 'on') sold(KIT[l.custom.main]?.name || 'That protein');
      for (const id of [l.custom.bun, l.custom.cheese, ...(l.custom.veggies || []), ...(l.custom.sauces || [])])
        if (id && KIT[id]?.state !== 'on') sold(KIT[id]?.name || 'One of the ingredients');
      const X = EXTRAS(),
        b = clean({ ...l.custom, extras: (l.custom.extras || []).filter((x) => X[x]) }, 'nonveg', 'classic'),
        start = fromBase(base.id, 'nonveg', 'classic'),
        sign = { swap: '', add: '+ ', remove: '− ' };
      const diet =
          [b.bun, b.main, b.cheese, ...b.veggies, ...b.sauces].every((x) => !x || KIT[x].diet === 'veg') &&
          !b.extras.some((x) => X[x].diet === 'nonveg')
            ? 'veg'
            : 'nonveg',
        { base: from, bun, main, cheese, veggies, sauces, bed, size, extras } = b;
      const custom = {
        base: from,
        diet,
        bun,
        main,
        qty: b.qty,
        cheese,
        veggies,
        sauces,
        bed,
        size,
        extras,
        name: `Your ${base.short}`,
        notes: [...diff(b, start), ...extraChanges(b.extras)].map((c) => sign[c.kind] + c.label),
      };
      custom.price = priceCustom(custom);
      return { id: /^c-[a-z0-9]{1,12}$/.test(l.id) ? l.id : `c-${rnd(6).toLowerCase()}`, key, qty, note, custom };
    }
    const m = MENU[l?.id];
    if (!m || m.state === 'off')
      no(409, 'Something in your bag is no longer on the menu. Take it out to go on.', { gone: l?.id });
    if (m.state === 'out') sold(m.name);
    return { id: m.id, key, qty, note, opts: optionsOf(m.id, Array.isArray(l.opts) ? l.opts : []).map((o) => o.key) };
  });
}
/** the times somebody can pick up today: every `step` minutes while the shop is open */
export function pickupTimes(now = Date.now()) {
  const o = CAT.ordering,
    step = num(o.step, 5, 60) * 60000,
    out = [];
  let t = Math.ceil((now + num(o.lead, 0, 240) * 60000) / step) * step;
  for (let i = 0; i < 96 && out.length < 24; i++, t += step) if (o.anytime || openState(new Date(t)).open) out.push(t);
  return out;
}
const locationOf = (id) => {
  const l = CAT.ordering.locations.filter((x) => x.on !== false),
    x = l.find((y) => y.id === id) || l[0];
  return (
    x && { id: x.id, name: x.name, address: x.address || `${SHOP.street}, ${SHOP.area}, ${SHOP.city} ${SHOP.pin}` }
  );
};

async function placeOrder(ctx, who, b) {
  if (!who.owner)
    no(400, 'Your browser blocks storage, so we can’t keep your order. Allow it for this site and try again.');
  await limit(ctx.store, `order-${who.owner}`, 25, 60);
  await limit(ctx.store, `order-ip-${ctx.ip}`, 80, 60);
  const type = TYPES[b.type] && CAT.ordering[b.type]?.on ? b.type : no(400, 'Choose delivery, pickup or dine-in.');
  if (!CAT.ordering.anytime && !ctx.openNow()) no(409, 'We are closed right now.');
  const lines = readLines(b.lines);
  if (lines.some((l) => l.custom) && !who.user) no(401, 'Log in to order a customized burger.', { login: true });
  const customer = {
    name: text(b.name, 60) || who.user?.name || 'Guest',
    phone: text(b.phone, 24),
    account: who.user?.email || null,
  };
  if (customer.phone && !PHONE.test(customer.phone)) no(400, 'Check the phone number.', { field: 'phone' });
  const order = { type };
  if (type === 'delivery') {
    const a = b.address || {},
      known = ADDRESSES.find((x) => x.key === a.key),
      addr = known
        ? { key: known.key, label: known.label, address: known.address, area: known.area }
        : { label: text(a.label, 24) || 'Home', address: text(a.address, 120), area: text(a.area, 100) };
    if (addr.address.length < 4 || addr.area.length < 2)
      no(400, 'Tell us where to bring it: street and city.', { field: 'address' });
    const { lat, lng, route, distanceM } = placeOf(addr);
    Object.assign(customer, {
      label: addr.label,
      address: addr.address,
      area: addr.area,
      instructions: text(a.instructions, 160),
      lat,
      lng,
    });
    Object.assign(order, { route, distanceM });
  } else if (type === 'pickup') {
    const at = Number(b.pickup?.at) || 0,
      l = locationOf(b.pickup?.location);
    if (!l) no(409, 'Pickup is not possible right now.');
    if (at && !pickupTimes().some((t) => Math.abs(t - at) < 6e4) && at < Date.now())
      no(400, 'That pickup time has passed. Choose another one.', { field: 'pickup' });
    if (at > Date.now() + 2 * 864e5) no(400, 'Choose a pickup time for today.', { field: 'pickup' });
    order.pickup = { ...l, at: at || null };
  } else {
    const t = text(b.table, 6).replace(/[^\w-]/g, ''),
      n = Number(CAT.ordering.dinein.tables) || 0;
    if (!t || (n && !(Number(t) >= 1 && Number(t) <= n)))
      no(400, n ? `Which table are you at? 1 to ${n}.` : 'Which table are you at?', { field: 'table' });
    order.table = t;
  }
  // the bill
  const before = quote({ lines, type });
  let coupon = null;
  if (type === 'delivery' && CAT.ordering.delivery.min && before.subtotal < CAT.ordering.delivery.min)
    no(400, `Delivery starts at ${money(CAT.ordering.delivery.min)}.`);
  if (b.coupon) {
    const f = await findCoupon(ctx, who, b.coupon, before.subtotal, type);
    if (f.bad) no(409, f.bad, { coupon: true });
    coupon = f.coupon;
  }
  const tip = type === 'delivery' && CAT.tips.on ? num(b.tip, 0, Number(CAT.tips.max) || 0) : 0,
    totals = quote({ lines, type, coupon, tip });
  if (b.expect !== undefined && Math.abs(Number(b.expect) - totals.total) > 0.005)
    no(409, 'A price changed while you were choosing. Look at the new total, then order again.', { changed: true });
  // the coupon is taken first: two orders at the same moment can never both use it
  const now = Date.now();
  let id,
    taken = false;
  for (let i = 0; i < 30 && !id; i++) {
    const x = `BB-${rnd(i < 12 ? 4 : 6, '0123456789').replace(/^0/, '7')}`;
    if (!(await ctx.store.get(`order/${x}`))) id = x;
  }
  if (!id) no(503, 'Busy just now. Please try again.');
  if (coupon)
    await mutate(ctx.store, `coupon/${coupon.code}`, (c) => {
      const bad = offerProblem(c, who) || (c.usedOn && 'That code was already used.');
      if (bad) no(409, bad, { coupon: true });
      taken = true;
      return c.kind === 'offer'
        ? { ...c, used: { ...c.used, [who.owner]: (c.used?.[who.owner] || 0) + 1 } }
        : { ...c, usedOn: id };
    });
  const team = (await riders(ctx.store)).filter((r) => r.on),
    allergies = (Array.isArray(b.allergies) ? b.allergies : []).filter((a) =>
      CAT.allergens.list.some((x) => x.id === a),
    );
  Object.assign(order, {
    id,
    key: secret().slice(0, 20),
    owner: who.owner,
    placedAt: now,
    auto: !!CAT.ordering.auto,
    status: 'confirmed',
    log: { confirmed: now },
    prep: Number(SHOP.prepMinutes) || 12,
    payment: { method: 'Card', status: 'paid', demo: true },
    items: totals.items,
    totals,
    total: totals.total,
    tips: totals.tip ? [{ amount: totals.tip, at: now, when: 'checkout' }] : [],
    note: text(b.note, 300),
    allergies,
    allergyNote: text(b.allergyNote, 300),
    shop: shopNow(),
    customer,
  });
  if (type === 'delivery') {
    const r = team[now % Math.max(1, team.length)];
    if (r) {
      order.rider = showRider(r);
      order.tips.forEach((t) => {
        t.rider = r.id;
      });
    }
  }
  if (allergies.length)
    order.clashes = order.items
      .map((l) => {
        const a = allergensOf(l),
          hit = allergies.filter((x) => a.contains.has(x)),
          may = allergies.filter((x) => a.may.has(x)),
          say = [
            hit.length && `contains ${hit.map(allergenName).join(', ')}`,
            may.length && `may contain ${may.map(allergenName).join(', ')}`,
          ]
            .filter(Boolean)
            .join('; ');
        return say && `${l.name}: ${say}`;
      })
      .filter(Boolean);
  if (!(await ctx.store.set(`order/${id}`, order, { fresh: true }))) {
    if (taken) await giveBack(ctx, coupon.code, id, who.owner);
    no(503, 'Busy just now. Please try again.');
  }
  await Promise.all([ctx.store.set(`own/${who.owner}/${id}`, 1, {}), ctx.store.set(feedKey(order), 1, {})]);
  if (who.user && type === 'delivery' && b.address && !b.address.key && b.address.save)
    await mutate(ctx.store, `user/${who.user.id}`, (u) => ({
      ...u,
      addresses: [
        { label: customer.label, address: customer.address, area: customer.area, instructions: customer.instructions },
        ...(u.addresses || []).filter((x) => x.address !== customer.address),
      ].slice(0, 6),
    }));
  return forCustomer(order);
}
const giveBack = (ctx, code, id, owner) =>
  mutate(ctx.store, `coupon/${code}`, (c) =>
    c.kind === 'offer'
      ? { ...c, used: { ...c.used, [owner]: Math.max(0, (c.used?.[owner] || 1) - 1) } }
      : c.usedOn === id
        ? { ...c, usedOn: null }
        : undefined,
  );
const showRider = (r) => ({ id: r.id, name: r.name, vehicle: r.vehicle, rating: r.rating, phone: r.phone });

/** staff or the rider moves an order on. From then on it no longer moves by itself */
async function setStatus(ctx, id, status, by) {
  const now = Date.now(),
    before = await val(ctx.store, `order/${id}`);
  if (!before) no(404, 'No such order.');
  const flow = flowOf(before).map((s) => s.key);
  if (status !== 'cancelled' && !flow.includes(status)) no(400, 'That step does not belong to this kind of order.');
  const o = await mutate(ctx.store, `order/${id}`, (v) => {
    const st = orderState(v, now);
    if (v.status === 'cancelled') no(409, 'This order was cancelled.');
    if (status === 'cancelled' && v.settled) no(409, 'This order is already finished.');
    const log = { ...v.log };
    if (v.auto !== false)
      flow.slice(0, flow.indexOf(st.status) + 1).forEach((k, i) => {
        log[k] = Math.min(now, st.steps[i].at.getTime());
      }); // the steps it already made by itself
    if (status !== 'cancelled')
      flow.slice(0, flow.indexOf(status)).forEach((k) => {
        log[k] ||= now;
      });
    flow.slice(flow.indexOf(status) + 1).forEach((k) => {
      if (status !== 'cancelled') delete log[k];
    });
    log[status] = now;
    return {
      ...v,
      auto: false,
      status,
      log,
      changedBy: by,
      near: status === 'out' ? v.near : false,
      ...(status === 'cancelled' && {
        payment: { ...v.payment, status: v.payment?.status === 'paid' ? 'to refund' : v.payment?.status },
      }),
    };
  });
  if (status === 'cancelled' && o.totals.promo) await giveBack(ctx, o.totals.promo.code, id, o.owner);
  return settle(ctx, o);
}

/* ------------------------------------------------------------------ chat between the customer and the rider: only while the order is under way */
const chatOpen = (o) =>
  CAT.chat.on && o.type === 'delivery' && !!o.rider && ['preparing', 'out'].includes(orderState(o).status);
const showChat = (o, c) => ({ open: chatOpen(o), messages: c?.messages || [], rider: o.rider?.name || '' });
/** nobody is on the bike in demo mode: the answer comes from the order's own status, and says that it is automatic */
function autoReply(o, q) {
  const s = orderState(o),
    out = s.status === 'out',
    m = s.etaMinutes,
    t = q.toLowerCase();
  if (/pick/.test(t)) return out ? 'Yes, it is on the bike with me.' : 'Not yet. The kitchen is still stacking it.';
  if (/near|close|here/.test(t))
    return out && s.progress > 0.7
      ? `Nearly there, ${m} min.`
      : out
        ? `Not quite. About ${m} min.`
        : 'Not yet, I leave as soon as it is packed.';
  if (/long|time|when|minut|arrive/.test(t)) return `About ${m} min.`;
  if (/where/.test(t))
    return out ? `On the road, about ${m} min away.` : 'Still in the kitchen. I pick it up as soon as it is packed.';
  return `Got it. Your order arrives in about ${m} min.`;
}
async function say(ctx, o, from, raw) {
  const t = text(raw, 300);
  if (!t) no(400, 'Write something first.');
  if (!chatOpen(o)) no(409, 'The chat is only open while the order is on its way.');
  await limit(ctx.store, `chat-${from}-${o.id}`, 30, 10);
  const now = Date.now(),
    add = [{ id: rnd(8), from, text: t, at: now }];
  if (from === 'customer' && o.auto) add.push({ id: rnd(8), from: 'auto', text: autoReply(o, t), at: now + 1500 });
  return showChat(
    o,
    await mutate(ctx.store, `chat/${o.id}`, (c) => ({ ...c, messages: [...c.messages, ...add].slice(-200) }), {
      messages: [],
    }),
  );
}

/* ------------------------------------------------------------------ accounts */
const DEMO = { name: 'Demo Diner', email: 'demo@bunbite.example', phone: '+1 (212) 555-0100', password: 'Bunbite@123' };
async function startSession(ctx, u, remember) {
  const token = secret();
  await ctx.store.set(
    `session/${await sha(token)}`,
    { user: u.id, until: Date.now() + (remember ? 60 : 1) * 864e5 },
    {},
  );
  return { token, user: publicUser(u) };
}
async function login(ctx, who, b) {
  const email = text(b.email, 120).toLowerCase(),
    bad = () => no(401, 'That email and password don’t match.', { field: 'password' });
  await limit(ctx.store, `login-${email}`, 12, 15);
  await limit(ctx.store, `login-ip-${ctx.ip}`, 60, 15);
  if (email === DEMO.email) {
    // the demo account is a different one in every browser, so nobody sees somebody else's orders
    if (String(b.password) !== DEMO.password) bad();
    if (!who.guest) no(400, 'Your browser blocks storage. Allow it for this site and try again.');
    const id = `demo-${who.guest.slice(2, 18)}`,
      u = await mutate(ctx.store, `user/${id}`, (v) => v, {
        id,
        name: DEMO.name,
        email: DEMO.email,
        phone: DEMO.phone,
        demo: true,
        createdAt: Date.now(),
      });
    return startSession(ctx, u, b.remember);
  }
  if (!EMAIL.test(email)) bad();
  const id = (await sha(email)).slice(0, 24),
    u = await val(ctx.store, `user/${id}`),
    h = await pass(String(b.password || '').slice(0, 200), u?.salt || 'nobody');
  if (!u || !(await same(h, u.hash))) bad();
  return startSession(ctx, u, b.remember);
}
async function signup(ctx, who, b) {
  const email = text(b.email, 120).toLowerCase(),
    name = text(b.name, 60),
    phone = text(b.phone, 24),
    p = String(b.password || '').slice(0, 200);
  await limit(ctx.store, `signup-ip-${ctx.ip}`, 20, 60);
  if (name.length < 2) no(400, 'Tell us your name.', { field: 'name' });
  if (!EMAIL.test(email)) no(400, 'Enter a valid email address.', { field: 'email' });
  if (!PHONE.test(phone)) no(400, 'Check the phone number.', { field: 'phone' });
  if (!(p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p)))
    no(400, 'At least 8 characters with upper & lower case and a number.', { field: 'password' });
  const id = (await sha(email)).slice(0, 24),
    salt = secret(),
    u = {
      id,
      name,
      email,
      phone,
      salt,
      hash: await pass(p, salt),
      createdAt: Date.now(),
      addresses: [],
      allergies: [],
    };
  if (email === DEMO.email || !(await ctx.store.set(`user/${id}`, u, { fresh: true })))
    no(409, 'An account with this email already exists.', { field: 'email' });
  void who;
  return startSession(ctx, u, true);
}

/* ------------------------------------------------------------------ the restaurant: catalogue */
const STATE = (s) => (['on', 'out', 'off'].includes(s) ? s : 'on'),
  slug = (s) =>
    text(s, 40)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
const deep = (v, d = 0) =>
  d > 7
    ? null
    : typeof v === 'string'
      ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, 1500)
      : typeof v === 'number'
        ? Number.isFinite(v)
          ? v
          : 0
        : typeof v === 'boolean' || v === null
          ? v
          : Array.isArray(v)
            ? v.slice(0, 200).map((x) => deep(x, d + 1))
            : typeof v === 'object'
              ? Object.fromEntries(
                  Object.entries(v)
                    .slice(0, 400)
                    .filter(
                      ([k]) => /^[\w.:-]{1,60}$/.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k),
                    )
                    .map(([k, x]) => [k, deep(x, d + 1)]),
                )
              : null;
const price = (v, what) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 9999) no(400, `Check the price of ${what}.`);
  return cents(n);
};
const algs = (l) => (Array.isArray(l) ? l.filter((a) => typeof a === 'string').slice(0, 40) : []);
/** one thing from the admin panel, checked before it is stored */
function checkEntry(section, id, v) {
  const name = text(v.name, 80) || no(400, 'It needs a name.'),
    out = { ...v, name, state: STATE(v.state), contains: algs(v.contains), may: algs(v.may) };
  delete out.id;
  if (
    v.img &&
    !/^((\/[\w-]+)*\/?assets\/img\/[\w./-]+(\?v=\w+)?|\/api\/shop\/img\/[\w-]+|data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+)$/.test(
      v.img,
    )
  )
    no(400, 'That picture can’t be used. Upload it again.');
  if (section === 'ingredients') {
    if (!['bun', 'veg', 'sauce', 'main', 'cheese'].includes(v.cat)) no(400, 'Choose what kind of ingredient it is.');
    out.price = price(v.price, name);
    out.kcal = Math.round(num(v.kcal, 0, 5000));
    out.diet = v.diet === 'nonveg' ? 'nonveg' : 'veg';
    if (!DEFAULTS.ingredients[id] && KIT[v.look]?.cat !== v.cat) no(400, 'Choose which 3D ingredient it looks like.');
    return out;
  }
  const old = DEFAULTS.products[id];
  out.kind = old?.kind || (v.kind === 'burger' ? 'burger' : 'simple');
  if (old && old.kind !== 'simple') out.cat = old.cat;
  if (!CAT.categories.some((c) => c.id === out.cat)) no(400, 'Choose a category.');
  if (Array.isArray(v.variants) && v.variants.length) {
    const seen = new Set();
    out.variants = v.variants.slice(0, 12).map((x, i) => {
      let k = slug(x.id || x.name) || String(i + 1);
      while (seen.has(k)) k += 'x';
      seen.add(k);
      return {
        id: k,
        name: text(x.name, 40) || no(400, `Every size of ${name} needs a name.`),
        price: price(x.price, `${name}, ${x.name}`),
      };
    });
    delete out.price;
  } else {
    out.price = price(v.price, name);
    out.variants = null;
  }
  if (out.kind === 'burger') {
    const r = v.recipe || {};
    if (KIT[r.bun]?.cat !== 'bun' || KIT[r.main]?.cat !== 'main') no(400, 'A burger needs a bun and a protein.');
    out.recipe = {
      bun: r.bun,
      main: r.main,
      qty: r.qty === 2 ? 2 : 1,
      cheese: KIT[r.cheese]?.cat === 'cheese' ? r.cheese : null,
      veggies: (r.veggies || []).filter((x) => KIT[x]?.cat === 'veg').slice(0, 6),
      sauces: (r.sauces || []).filter((x) => KIT[x]?.cat === 'sauce').slice(0, 2),
      bed: !!r.bed,
    };
    out.kcal = Math.round(num(v.kcal, 0, 9000));
  } else out.diet = v.diet === 'nonveg' ? 'nonveg' : 'veg';
  return out;
}
async function saveCatalog(ctx, b) {
  const s = b.section;
  if (!SECTIONS.includes(s)) no(400, 'Unknown part of the menu.');
  let id = b.id ? slug(b.id) || no(400, 'That name can’t be used.') : null,
    v = deep(b.value);
  if (typeof b.value?.img === 'string' && b.value.img.startsWith('data:')) {
    if (!ctx.local) no(400, 'Upload the picture first.');
    v.img = b.value.img;
  } // only the preview on a computer keeps a picture inside the menu
  const patch = await mutate(
    ctx.store,
    'catalog',
    (p) => {
      const next = { ...p, v: (p.v || 0) + 1, at: Date.now() };
      if (b.reset) {
        if (id) {
          next[s] = { ...next[s] };
          delete next[s][id];
        } else delete next[s];
        return next;
      }
      if (s === 'products' || s === 'ingredients') {
        if (!id) {
          const base = slug(v?.name) || no(400, 'It needs a name.');
          id = base;
          for (let i = 2; CAT[s][id] || MENU[id] || KIT[id] || DEFAULTS[s][id]; i++) id = `${base}-${i}`;
        }
        next[s] = { ...(next[s] || {}) };
        if (b.remove) {
          if (DEFAULTS[s][id]) next[s][id] = { gone: true };
          else delete next[s][id];
        } else next[s][id] = checkEntry(s, id, { ...(CAT[s][id] || {}), ...v });
      } else if (s === 'categories') {
        if (!Array.isArray(v)) no(400, 'Nothing to save.');
        const seen = new Set();
        next[s] = v.map((c) => {
          let k = slug(c.id || c.name);
          while (!k || seen.has(k)) k = `${k || 'category'}-2`;
          seen.add(k);
          return {
            ...c,
            id: k,
            name: text(c.name, 40) || no(400, 'Every category needs a name.'),
            on: c.on !== false,
            fixed: !!DEFAULTS.categories.find((x) => x.id === k)?.fixed,
          };
        });
        for (const d of DEFAULTS.categories)
          if (d.fixed && !seen.has(d.id)) no(400, `${d.name} has its own 3D section and can only be hidden.`);
        const used = Object.values(CAT.products).find((x) => !seen.has(x.cat));
        if (used) no(409, `Move or delete “${used.name}” first: it is still in that category.`);
        if (next[s].some((c) => c.parent && (c.parent === c.id || !seen.has(c.parent))))
          no(400, 'Choose another main category.');
      } else if (s === 'sizes') {
        if (!Array.isArray(v) || !v.some((x) => x.on !== false)) no(400, 'Keep at least one size on.');
        next[s] = v.map((x) => ({
          ...x,
          id: slug(x.id || x.name),
          name: text(x.name, 30) || no(400, 'Every size needs a name.'),
          price: price(x.price, x.name),
          kcal: num(x.kcal, 0.3, 5),
          scale: num(x.scale, 0.7, 1.25),
          on: x.on !== false,
        }));
      } else if (s === 'groups') {
        if (!Array.isArray(v)) no(400, 'Nothing to save.');
        next[s] = v.map((g) => {
          const seen = new Set();
          return {
            ...g,
            id: slug(g.id || g.name),
            name: text(g.name, 40) || no(400, 'Every group needs a name.'),
            max: Math.round(num(g.max, 0, 20)),
            on: g.on !== false,
            for: Array.isArray(g.for) ? g.for : [],
            options: (g.options || []).map((o) => {
              let k = slug(o.id || o.name);
              while (seen.has(k)) k += 'x';
              seen.add(k);
              return {
                ...o,
                id: k,
                name: text(o.name, 40) || no(400, `Every option in ${g.name} needs a name.`),
                price: price(o.price, o.name),
                diet: o.diet === 'nonveg' ? 'nonveg' : 'veg',
                state: STATE(o.state),
                contains: algs(o.contains),
                may: algs(o.may),
              };
            }),
          };
        });
      } else if (s === 'suggest') next[s] = Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 6) : [];
      else next[s] = { ...(next[s] || {}), ...v };
      if (s === 'shop') {
        const t = { ...DEFAULTS.shop, ...next.shop };
        if (!text(t.brand, 40)) no(400, 'The restaurant needs a name.');
        next.shop.tax = num(t.tax, 0, 40);
        next.shop.currency = text(t.currency, 4) || '$';
        next.shop.prepMinutes = Math.round(num(t.prepMinutes, 1, 180));
        next.shop.lat = num(t.lat, -85, 85);
        next.shop.lng = num(t.lng, -180, 180);
        if (
          !Array.isArray(t.hours) ||
          !t.hours.length ||
          t.hours.some((h) => !/^\d\d:\d\d$/.test(h.open) || !/^\d\d:\d\d$/.test(h.close))
        )
          no(400, 'Check the opening hours.');
      }
      if (s === 'loyalty') {
        const l = next.loyalty;
        if (l.type && !['percent', 'amount'].includes(l.type)) no(400, 'Choose percent or amount.');
        if (l.value !== undefined)
          l.value = num(l.value, 0, (l.type || DEFAULTS.loyalty.type) === 'percent' ? 100 : 999);
      }
      return next;
    },
    {},
  );
  applyCatalog(patch);
  return { id, patch };
}

/* ------------------------------------------------------------------ the routes */
async function route(ctx, req) {
  const { method, path } = req,
    b = req.body && typeof req.body === 'object' ? req.body : {},
    q = req.query || {},
    s = ctx.store,
    is = (m, p) => method === m && path === p,
    patch = await val(s, 'catalog', {});
  applyCatalog(patch);
  ctx.openNow = () => openState(ctx.shopTime?.() || new Date()).open;
  if (is('GET', 'catalog')) return J(200, { patch });
  if (method === 'GET' && path.startsWith('img/')) {
    const v = await val(s, path);
    return v ? { status: 200, image: v } : J(404, { message: 'No such picture.' });
  }

  if (path.startsWith('admin/')) {
    await isAdmin(ctx, req);
    return admin(ctx, req, b, q, is, patch);
  }
  if (path.startsWith('rider/')) return rider(ctx, req, b, is);

  const who = await whoIs(ctx, req);
  if (is('GET', 'me')) {
    const orders = q.orders ? await ordersOf(ctx, who) : undefined;
    return J(200, { user: publicUser(who.user), orders, coupons: await walletOf(ctx, who) });
  }
  if (is('POST', 'login')) return J(200, await login(ctx, who, b));
  if (is('POST', 'signup')) return J(201, await signup(ctx, who, b));
  if (is('POST', 'logout')) {
    const t = text(req.headers['x-token'], 64);
    if (t) await s.del(`session/${await sha(t)}`);
    return J(200, { ok: true });
  }
  if (is('POST', 'profile')) {
    if (!who.user) no(401, 'Log in first.');
    const u = await mutate(s, `user/${who.user.id}`, (v) => ({
      ...v,
      name: text(b.name ?? v.name, 60) || v.name,
      phone: b.phone !== undefined && PHONE.test(text(b.phone, 24)) ? text(b.phone, 24) : v.phone,
      allergies: Array.isArray(b.allergies) ? algs(b.allergies) : v.allergies,
      addresses: Array.isArray(b.addresses)
        ? b.addresses.slice(0, 6).map((a) => ({
            label: text(a.label, 24),
            address: text(a.address, 120),
            area: text(a.area, 100),
            instructions: text(a.instructions, 160),
          }))
        : v.addresses,
    }));
    return J(200, { user: publicUser(u) });
  }
  if (is('POST', 'coupon')) {
    await limit(s, `code-${who.owner || ctx.ip}`, 40, 15);
    const lines = readLines(b.lines),
      f = await findCoupon(ctx, who, b.code, quote({ lines }).subtotal, TYPES[b.type] ? b.type : 'delivery');
    if (f.bad) no(409, f.bad);
    return J(200, { coupon: showCoupon(f.coupon) });
  }
  if (is('POST', 'game')) {
    if (!who.owner) no(400, 'Your browser blocks storage. Allow it for this site and try again.');
    await limit(s, `game-${who.owner}`, 12, 60);
    const score = num(b.score, 0, 400),
      percent = score >= 30 ? 20 : score >= 20 ? 15 : score >= 10 ? 10 : 5;
    // one unused game code per visitor: a better score replaces it
    for (const k of await s.list(`wallet/${who.owner}/BITE`)) {
      const c = await val(s, `coupon/${k.split('/').pop()}`);
      if (c && !c.usedOn) {
        await s.del(`coupon/${c.code}`);
        await s.del(k);
      }
    }
    const c = {
      code: `BITE${percent}-${rnd(4)}`,
      kind: 'game',
      owner: who.owner,
      title: 'Play & Save',
      type: 'percent',
      value: percent,
      score,
      expiresAt: Date.now() + 7 * 864e5,
      createdAt: Date.now(),
    };
    await s.set(`coupon/${c.code}`, c, {});
    await s.set(`wallet/${who.owner}/${c.code}`, 1, {});
    return J(201, { ...showCoupon(c), score });
  }
  if (is('POST', 'order')) return J(201, await placeOrder(ctx, who, b));
  if (is('GET', 'order')) {
    let id = q.id;
    if (!id) {
      const all = await ordersOf(ctx, who);
      return all[0] ? J(200, all[0]) : no(404, 'No orders yet.');
    }
    return J(200, await withReward(ctx, await ownOrder(ctx, who, id, q.k)));
  }
  if (is('GET', 'chat')) {
    const o = await ownOrder(ctx, who, q.id, q.k);
    return J(200, {
      ...showChat(o, await val(s, `chat/${o.id}`)),
      order: { status: o.status, auto: o.auto, log: o.log, near: o.near, rider: o.rider, reward: o.reward },
    });
  }
  if (is('POST', 'chat')) return J(200, await say(ctx, await ownOrder(ctx, who, b.id, b.k), 'customer', b.text));
  if (is('POST', 'tip')) {
    const o = await ownOrder(ctx, who, b.id, b.k),
      amount = cents(num(b.amount, 0, Number(CAT.tips.max) || 0));
    if (!CAT.tips.on || o.type !== 'delivery' || o.status === 'cancelled' || !o.rider)
      no(409, 'This order has no rider to tip.');
    if (amount <= 0) no(400, 'Choose an amount.');
    if (Date.now() - o.placedAt > 2 * 864e5) no(409, 'This order is too old to add a tip.');
    if ((o.tips || []).length >= 5) no(409, 'You already tipped a few times. Thank you!');
    return J(
      200,
      await withReward(
        ctx,
        await mutate(s, `order/${o.id}`, (v) => {
          const tip = cents((v.totals.tip || 0) + amount),
            total = cents(v.total + amount);
          return {
            ...v,
            tips: [...(v.tips || []), { amount, at: Date.now(), when: 'after', rider: v.rider.id }],
            totals: { ...v.totals, tip, total },
            total,
          };
        }),
      ),
    );
  }
  if (is('POST', 'message')) {
    await limit(s, `message-${ctx.ip}`, 12, 60);
    const m = {
      ticket: `BB-T${rnd(5, '0123456789')}`,
      at: Date.now(),
      name: text(b.name, 80),
      email: text(b.email, 120),
      phone: text(b.phone, 24),
      topic: text(b.topic, 60),
      text: text(b.message, 2000),
    };
    if (!m.name || !EMAIL.test(m.email) || !m.text) no(400, 'Fill in your name, email and message.');
    await s.set(`message/${9999999999999 - m.at}-${m.ticket}`, m, {});
    return J(201, { ticket: m.ticket });
  }
  if (is('POST', 'forgot')) return J(200, { ok: true });
  no(404, 'Not found.');
}

async function rider(ctx, req, b, is) {
  const r = await isRider(ctx, req),
    s = ctx.store,
    mine = async (id) => {
      const o = ID.test(id || '') ? await val(s, `order/${id}`) : null;
      if (!o || o.rider?.id !== r.id) no(404, 'That is not one of your orders.');
      return settle(ctx, o);
    };
  const show = (o, c) => ({
    id: o.id,
    placedAt: o.placedAt,
    status: orderState(o).status,
    auto: o.auto,
    near: !!o.near,
    customer: {
      name: o.customer.name,
      phone: o.customer.phone,
      address: o.customer.address,
      area: o.customer.area,
      instructions: o.customer.instructions,
    },
    items: o.items.map((l) => ({ name: l.name, qty: l.qty })),
    total: o.total,
    tip: o.totals.tip || 0,
    note: o.note,
    allergies: (o.allergies || []).map(allergenName),
    chat: showChat(o, c),
  });
  if (is('GET', 'rider/orders')) {
    const keys = (await s.list('feed/')).slice(0, 80),
      all = (await inBatches(keys, async (k) => settle(ctx, await val(s, `order/${k.slice(k.indexOf('-') + 1)}`))))
        .filter((o) => o && o.type === 'delivery' && o.rider?.id === r.id && o.status !== 'cancelled')
        .slice(0, 25);
    return J(200, {
      rider: showRider(r),
      orders: await inBatches(all, async (o) => show(o, await val(s, `chat/${o.id}`))),
      tips: cents(all.filter((o) => Date.now() - o.placedAt < 864e5).reduce((a, o) => a + (o.totals.tip || 0), 0)),
    });
  }
  if (is('POST', 'rider/status')) {
    const o = await mine(b.id);
    if (b.status === 'near') {
      if (orderState(o).status !== 'out') no(409, 'Pick it up first.');
      if (o.auto) await setStatus(ctx, o.id, 'out', r.name);
      return J(
        200,
        show(await mutate(s, `order/${o.id}`, (v) => ({ ...v, near: true })), await val(s, `chat/${o.id}`)),
      );
    }
    if (!['out', 'delivered'].includes(b.status)) no(400, 'A rider can set “picked up” and “delivered”.');
    return J(200, show(await setStatus(ctx, o.id, b.status, r.name), await val(s, `chat/${o.id}`)));
  }
  if (is('POST', 'rider/chat')) return J(200, await say(ctx, await mine(b.id), 'rider', b.text));
  no(404, 'Not found.');
}

async function admin(ctx, req, b, q, is, patch) {
  const s = ctx.store;
  if (is('GET', 'admin/catalog')) return J(200, { patch, local: !!ctx.local });
  if (is('POST', 'admin/catalog')) return J(200, await saveCatalog(ctx, b));
  if (is('POST', 'admin/image')) {
    const m = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(b.data || '');
    if (!m || m[2].length > 900000) no(400, 'Use a JPG, PNG or WebP picture.');
    if (ctx.local) return J(201, { url: b.data });
    const id = rnd(14).toLowerCase();
    await s.set(`img/${id}`, { type: m[1], data: m[2] }, { fresh: true });
    return J(201, { url: `/api/shop/img/${id}` });
  }
  if (is('GET', 'admin/orders')) {
    const keys = await s.list('feed/'),
      since = q.days === 'all' ? 0 : Date.now() - num(q.days || 2, 1, 400) * 864e5,
      now = keys.filter((k) => 9999999999999 - Number(k.slice(5, 18)) >= since).slice(0, 400);
    const all = (
      await inBatches(now, async (k) => settle(ctx, await val(s, `order/${k.slice(k.indexOf('-') + 1)}`)))
    ).filter(Boolean);
    return J(200, {
      orders: all.map(({ key, ip, ...o }) => {
        void key;
        void ip;
        return { ...o, now: orderState(o).status };
      }),
      more: keys.length > now.length,
    });
  }
  if (is('POST', 'admin/order')) {
    if (!ID.test(b.id || '')) no(404, 'No such order.');
    if (b.status) return J(200, { order: await setStatus(ctx, b.id, b.status, 'staff') });
    if (b.rider) {
      const r = (await riders(s)).find((x) => x.id === b.rider && x.on) || no(404, 'No such rider.');
      return J(200, {
        order: await mutate(s, `order/${b.id}`, (o) =>
          o.type !== 'delivery'
            ? no(409, 'Only deliveries have a rider.')
            : {
                ...o,
                rider: showRider(r),
                tips: (o.tips || []).map((t) => (t.when === 'checkout' ? { ...t, rider: r.id } : t)),
              },
        ),
      });
    }
    if (b.payment)
      return J(200, {
        order: await mutate(s, `order/${b.id}`, (o) => ({
          ...o,
          payment: {
            ...o.payment,
            status: ['paid', 'unpaid', 'to refund', 'refunded'].includes(b.payment) ? b.payment : o.payment.status,
          },
        })),
      });
    if (b.staffNote !== undefined)
      return J(200, { order: await mutate(s, `order/${b.id}`, (o) => ({ ...o, staffNote: text(b.staffNote, 300) })) });
    no(400, 'Nothing to change.');
  }
  if (is('GET', 'admin/chat')) {
    const o = (await val(s, `order/${q.id}`)) || no(404, 'No such order.');
    return J(200, showChat(o, await val(s, `chat/${o.id}`)));
  }
  if (is('GET', 'admin/riders')) return J(200, { riders: await riders(s) });
  if (is('POST', 'admin/riders')) {
    const list = await mutate(
      s,
      'riders',
      (all) => {
        if (b.remove) return all.filter((r) => r.id !== b.remove);
        if (b.link) return all.map((r) => (r.id === b.link ? { ...r, key: secret() } : r));
        if (b.unlink) return all.map((r) => (r.id === b.unlink ? { ...r, key: null } : r));
        const v = b.rider || {},
          name = text(v.name, 40) || no(400, 'The rider needs a name.'),
          next = {
            name,
            vehicle: text(v.vehicle, 30),
            phone: text(v.phone, 24),
            rating: v.rating ? num(v.rating, 1, 5) : null,
            on: v.on !== false,
          };
        if (next.phone && !PHONE.test(next.phone)) no(400, 'Check the phone number.');
        if (all.some((r) => r.id === v.id)) return all.map((r) => (r.id === v.id ? { ...r, ...next } : r));
        let id = slug(name) || 'rider';
        while (all.some((r) => r.id === id)) id += '-2';
        return [...all, { id, ...next }];
      },
      () => RIDERS,
    );
    return J(200, { riders: list });
  }
  if (is('GET', 'admin/coupons')) {
    const all = (await inBatches((await s.list('coupon/')).slice(0, 1000), (k) => val(s, k))).filter(Boolean);
    return J(200, {
      coupons: all
        .sort((a, c) => (c.kind === 'offer') - (a.kind === 'offer') || (c.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 300)
        .map((c) => ({
          ...c,
          owner: undefined,
          used: c.kind === 'offer' ? Object.values(c.used || {}).reduce((x, y) => x + y, 0) : c.usedOn ? 1 : 0,
        })),
    });
  }
  if (is('POST', 'admin/coupon')) {
    const code = text(b.code, 24)
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    if (code.length < 3) no(400, 'A code needs at least 3 letters or numbers.');
    const key = `coupon/${code}`;
    if (b.remove) {
      await s.del(key);
      await s.del(`offer/${code}`);
      return J(200, { ok: true });
    }
    const type = b.type === 'amount' ? 'amount' : 'percent',
      value = num(b.value, 0, type === 'percent' ? 100 : 999);
    if (!value) no(400, 'How much does it take off?');
    const c = await mutate(
      s,
      key,
      (v) => {
        if (v.kind && v.kind !== 'offer') no(409, 'That code is already in use.');
        if (b.fresh && v.kind) no(409, 'That code already exists.');
        return {
          ...v,
          code,
          kind: 'offer',
          title: text(b.title, 80) || 'Special offer',
          type,
          value,
          maxOff: num(b.maxOff, 0, 999),
          min: num(b.min, 0, 9999),
          types: (Array.isArray(b.types) ? b.types : []).filter((t) => TYPES[t]),
          limit: Math.round(num(b.limit, 0, 1e6)),
          perCustomer: Math.round(num(b.perCustomer, 0, 1000)),
          expiresAt: Number(b.expiresAt) || null,
          show: !!b.show,
          on: b.on !== false,
          createdAt: v.createdAt || Date.now(),
          used: v.used || {},
        };
      },
      {},
    );
    await s.set(`offer/${code}`, 1, {});
    return J(200, { coupon: c });
  }
  if (is('GET', 'admin/customers')) {
    const users = (await inBatches((await s.list('user/')).slice(0, 1000), (k) => val(s, k))).filter(Boolean),
      orders = (
        await inBatches((await s.list('feed/')).slice(0, 1000), (k) => val(s, `order/${k.slice(k.indexOf('-') + 1)}`))
      ).filter(Boolean),
      by = new Map();
    for (const o of orders) {
      const x = by.get(o.owner) || {
        orders: 0,
        spent: 0,
        last: 0,
        name: o.customer.name,
        phone: o.customer.phone,
        address: '',
      };
      if (o.status !== 'cancelled') {
        x.orders++;
        x.spent = cents(x.spent + o.total);
      }
      if (o.placedAt > x.last) x.last = o.placedAt;
      if (!x.address && o.customer.address) x.address = `${o.customer.address}, ${o.customer.area}`;
      x.phone ||= o.customer.phone;
      by.set(o.owner, x);
    }
    const out = users.map((u) => {
      const x = by.get(`u-${u.id}`) || {};
      by.delete(`u-${u.id}`);
      return {
        name: u.name,
        email: u.demo ? 'demo account' : u.email,
        phone: u.phone,
        member: true,
        since: u.createdAt,
        orders: x.orders || 0,
        spent: x.spent || 0,
        last: x.last || 0,
        address: x.address || '',
        allergies: u.allergies || [],
      };
    });
    for (const x of by.values()) out.push({ ...x, email: '', member: false, allergies: [] });
    return J(200, { customers: out.sort((a, c) => c.last - a.last) });
  }
  if (is('GET', 'admin/messages'))
    return J(200, {
      messages: await inBatches((await s.list('message/')).slice(0, 200), async (k) => ({
        key: k,
        ...(await val(s, k)),
      })),
    });
  if (is('POST', 'admin/message')) {
    if (/^message\/[\w-]+$/.test(b.remove || '')) await s.del(b.remove);
    return J(200, { ok: true });
  }
  no(404, 'Not found.');
}

export async function handle(ctx, req) {
  try {
    return await route(ctx, req);
  } catch (e) {
    if (e instanceof Oops) return J(e.status, { message: e.message, ...e.more });
    console.error('shop', req.path, e);
    return J(500, { message: 'Something went wrong on our side. Please try again.' });
  }
}
