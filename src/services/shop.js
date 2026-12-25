/* Data services: the pages talk to these functions only. Orders, accounts, coupons, chat and tips live in the backend (backend/handle.js through api.js);
   the bag, the chosen address and the allergies stay in this browser until an order is placed.                                               */
import { SHOP } from '../data/config.js';
import { MENU, item } from '../data/menu.js';
import { CAT, optionsOf } from '../data/catalog.js';
import { quote, TYPES } from '../data/price.js';
import { ADDRESSES } from '../data/places.js';
import { orderState, flowOf, isOver } from '../data/order-state.js';
import { GET, POST, setToken, DEMO } from './api.js';

export { ADDRESSES, orderState, flowOf, isOver, TYPES, DEMO };
export const store = {
  get: (k, d = null, s = localStorage) => {
    try {
      return JSON.parse(s.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set: (k, v, s = localStorage) => {
    try {
      s.setItem(k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
  del: (k, s = localStorage) => {
    try {
      s.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};
const tell = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

/* ================================================================== bag (cart)
   A line: { key, id, qty, custom?, opts?: ['season:peri'], note? }. The same item with other choices is another line.                 */
const base = (l) => (l.opts?.length ? `${l.id}|${[...l.opts].sort().join(',')}` : l.id);
const tidy = (l) => {
  const opts = l.custom ? [] : optionsOf(l.id, l.opts).map((o) => o.key),
    x = { ...l, opts };
  if (!opts.length) delete x.opts;
  if (!x.note) delete x.note;
  return x;
};
/** every line gets its own key: the same item twice (with another note) is "fries-m" and "fries-m#2" */
const named = (list) => {
  const seen = new Map();
  return list.map((l) => {
    const b = base(l),
      n = (seen.get(b) || 0) + 1;
    seen.set(b, n);
    return { ...l, key: n > 1 ? `${b}#${n}` : b };
  });
};
export const getCart = () =>
  named(
    store
      .get('bb:cart', [])
      .filter((l) => l.custom || MENU[l.id])
      .map(tidy),
  );
function saveCart(c) {
  // two lines that became the same are one line
  const list = [];
  for (const l of c.map(tidy)) {
    const same = list.find((x) => base(x) === base(l) && (x.note || '') === (l.note || ''));
    same ? (same.qty = Math.min(20, same.qty + l.qty)) : list.push({ ...l });
  }
  const out = named(list);
  store.set('bb:cart', out);
  tell('cart:change', out);
  return out;
}
const keyFor = (out, l) =>
  (out.find((x) => base(x) === base(l) && (x.note || '') === (l.note || '')) || out.find((x) => base(x) === base(l)))
    ?.key || base(l);
/** a menu item by id, or a customised burger: addToCart(line.id, 1, line.custom). Returns the key of its line */
export function addToCart(id, qty = 1, custom = null, { opts = [], note = '' } = {}) {
  const c = getCart(),
    add = tidy({ id: custom ? id : item(id).id, qty, ...(custom && { custom }), opts, note }),
    l = c.find((x) => base(x) === base(add) && (!note || (x.note || '') === note));
  l ? (l.qty = Math.min(20, l.qty + qty)) : c.push(add);
  return keyFor(saveCart(c), l || add);
}
export const setQty = (key, qty) =>
  saveCart(
    getCart()
      .map((l) => (l.key === key ? { ...l, qty: Math.max(0, Math.min(20, qty)) } : l))
      .filter((l) => l.qty > 0),
  );
/** change the note or the choices of a line. Returns its key, which can be a new one */
export function setLine(key, change) {
  const l = getCart().find((x) => x.key === key);
  if (!l) return key;
  const next = tidy({ ...l, ...change });
  return keyFor(saveCart(getCart().map((x) => (x.key === key ? next : x))), next);
}
/** one seasoning or dip on or off. A group with a limit drops the oldest choice */
export function toggleOption(key, opt) {
  const l = getCart().find((x) => x.key === key);
  if (!l) return key;
  const [g] = opt.split(':'),
    max = CAT.groups.find((x) => x.id === g)?.max || 0;
  let opts = l.opts || [];
  if (opts.includes(opt)) opts = opts.filter((o) => o !== opt);
  else {
    const same = opts.filter((o) => o.startsWith(`${g}:`));
    if (max && same.length >= max) opts = opts.filter((o) => o !== same[0]);
    opts = [...opts, opt];
  }
  return setLine(key, { opts });
}
export function clearCart() {
  saveCart([]);
}
export const cartCount = (c = getCart()) => c.reduce((a, l) => a + l.qty, 0);
export const priceLines = (lines, coupon = null, { type = 'delivery', tip = 0 } = {}) =>
  quote({ lines, type, coupon, tip });

/* ================================================================== how the order gets to the customer (kept in this browser) */
const DEF = {
  type: 'delivery',
  address: 'home',
  pickup: { location: null, at: null },
  table: '',
  tip: 0,
  note: '',
  allergyNote: '',
};
export const typesOn = () => Object.keys(TYPES).filter((t) => CAT.ordering[t]?.on);
export function checkout() {
  const c = { ...DEF, ...store.get('bb:checkout', {}) },
    on = typesOn();
  if (!on.includes(c.type)) c.type = on[0] || 'delivery';
  return c;
}
export function setCheckout(change) {
  const c = { ...checkout(), ...change };
  store.set('bb:checkout', c);
  tell('checkout:change', c);
  return c;
}
/** the visitor's own addresses, then the three sample ones */
export const addresses = () => [
  ...store.get('bb:addresses', []).map((a, i) => ({ ...a, key: `own-${i}`, own: true })),
  ...(CAT.ordering.samples === false ? [] : ADDRESSES),
];
export function saveAddress(a) {
  const all = [a, ...store.get('bb:addresses', []).filter((x) => x.address !== a.address)].slice(0, 6);
  store.set('bb:addresses', all);
  return 'own-0';
}
export function dropAddress(i) {
  store.set(
    'bb:addresses',
    store.get('bb:addresses', []).filter((_, k) => k !== i),
  );
}
/** a table's own link, "/menu?table=7" on a card with a QR code: dine-in with that table is chosen */
{
  const t = new URLSearchParams(location.search).get('table');
  if (t && /^[\w-]{1,6}$/.test(t) && CAT.ordering.dinein?.on)
    store.set('bb:checkout', { ...DEF, ...store.get('bb:checkout', {}), type: 'dinein', table: t });
}

export const myAllergies = () =>
  store.get('bb:allergies', []).filter((a) => CAT.allergens.list.some((x) => x.id === a));
export function setAllergies(list) {
  store.set('bb:allergies', list);
  tell('allergies:change', list);
  if (currentUser()) POST('profile', { allergies: list }).catch(() => {});
}

/* ================================================================== orders */
export async function placeOrder({ lines, name, phone, coupon = null, expect }) {
  const c = checkout(),
    a = addresses().find((x) => x.key === c.address) || addresses()[0];
  const o = await POST('order', {
    lines,
    type: c.type,
    name,
    phone,
    coupon: coupon?.code,
    expect,
    tip: c.type === 'delivery' ? c.tip : 0,
    note: c.note,
    allergyNote: c.allergyNote,
    allergies: myAllergies(),
    pickup: c.pickup,
    table: c.table,
    address: a
      ? a.own
        ? { label: a.label, address: a.address, area: a.area, instructions: a.instructions, save: true }
        : { key: a.key }
      : null,
  });
  setCheckout({ tip: 0, note: '', allergyNote: '', pickup: { ...c.pickup, at: null } });
  store.set('bb:hasOrders', 1);
  tell('orders:change');
  return o;
}
let mine = null; // the answer of the last `me`, for a moment
export async function me({ orders = false } = {}) {
  mine = await GET('me', orders ? { orders: 1 } : {});
  return mine;
}
/** orders from before there was a backend: they were only in this browser and stay readable there */
const old = () =>
  Object.values(store.get('bb:orders', {})).map((o) => ({
    type: 'delivery',
    auto: true,
    old: true,
    ...o,
    shop: o.shop || { name: SHOP.name, address: SHOP.street, lat: SHOP.lat, lng: SHOP.lng },
  }));
export async function listOrders() {
  const { orders } = await me({ orders: true });
  return [...orders, ...old()].sort((a, b) => b.placedAt - a.placedAt);
}
/** one order (null when it doesn't exist); without an id: the newest */
export async function getOrder(id, key) {
  const o = id && store.get('bb:orders', {})[id];
  if (o) return old().find((x) => x.id === id);
  try {
    return await GET('order', id ? { id, k: key } : {});
  } catch (e) {
    if (e.status === 404) return id ? null : old()[0] || null;
    throw e;
  }
}

/** a live order: `cb(state, order, chat)` runs a few times a second for the map; the backend is asked every few seconds */
export function watchOrder(order, cb, { every = 5000 } = {}) {
  let alive = true,
    chat = { open: false, messages: [] },
    timer = 0;
  const loop = () => {
    if (!alive) return;
    cb(orderState(order), order, chat);
    setTimeout(loop, 250);
  };
  const ask = async () => {
    clearTimeout(timer);
    if (!alive) return;
    if (!order.old && !document.hidden)
      try {
        const r = await GET('chat', { id: order.id, k: order.k || order.key });
        if (!alive) return;
        const { order: o, ...c } = r;
        chat = c;
        const had = order.reward;
        Object.assign(order, o);
        if (order.reward && !had) {
          const full = await getOrder(order.id, order.k || order.key);
          if (full) Object.assign(order, full);
        }
      } catch (e) {
        if (e.status === 404) return;
      }
    if (
      alive &&
      !(isOver(orderState(order).status) && (order.reward || order.old || Date.now() - order.placedAt > 6e5))
    )
      timer = setTimeout(ask, chat.open ? every : every * 2);
  };
  const back = () => {
    if (!document.hidden) ask();
  };
  document.addEventListener('visibilitychange', back);
  loop();
  ask();
  return {
    stop() {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', back);
    },
    now: ask,
    setChat(c) {
      chat = c;
    },
  };
}
export const sendChat = (order, text) => POST('chat', { id: order.id, k: order.k || order.key, text });
export const addTip = (order, amount) => POST('tip', { id: order.id, k: order.k || order.key, amount });
/** put everything of an order in the bag again. Returns what could not be added */
export function reorder(o) {
  const gone = [];
  let first = null;
  for (const l of o.items) {
    if (!l.custom && (!MENU[l.id] || MENU[l.id].state !== 'on')) {
      gone.push(l.name);
      continue;
    }
    const k = addToCart(l.id, l.qty, l.custom || null, { opts: l.opts || [], note: l.note || '' });
    first ||= k;
  }
  return { first, gone };
}

/* ================================================================== coupons: rewards, game codes and offers */
export const wallet = async () => (await me()).coupons;
export const checkCoupon = async (code, lines, type) => (await POST('coupon', { code, lines, type })).coupon;
export const TIERS = [
  { min: 30, percent: 20 },
  { min: 20, percent: 15 },
  { min: 10, percent: 10 },
  { min: 0, percent: 5 },
];
export const tierFor = (score) => TIERS.find((t) => score >= t.min);
export async function claimPromo(score) {
  const c = await POST('game', { score });
  tell('coupons:change');
  return { ...c, percent: c.value };
}

/* ================================================================== accounts */
export const DEMO_LOGIN = { email: 'demo@bunbite.example', password: 'Bunbite@123' };
function setSession(r, remember) {
  setToken(r?.token, remember);
  store.del('bb:session');
  store.del('bb:session', sessionStorage);
  if (r) {
    store.set(
      'bb:session',
      { name: r.user.name, email: r.user.email, phone: r.user.phone },
      remember ? localStorage : sessionStorage,
    );
    const own = store.get('bb:addresses', []),
      more = (r.user.addresses || []).filter((a) => !own.some((x) => x.address === a.address));
    if (more.length) store.set('bb:addresses', [...own, ...more].slice(0, 6));
    if (!myAllergies().length && r.user.allergies?.length) setAllergies(r.user.allergies);
  }
  tell('auth:change', currentUser());
}
export function currentUser() {
  let t = null;
  try {
    t = sessionStorage.getItem('bb:token') || localStorage.getItem('bb:token');
  } catch {
    /* blocked */
  }
  return t ? store.get('bb:session', null, sessionStorage) || store.get('bb:session') : null;
}
export async function login({ email, password, remember }) {
  const r = await POST('login', { email, password, remember });
  setSession(r, remember);
  return r.user;
}
export async function signup(data) {
  const r = await POST('signup', data);
  setSession(r, true);
  return r.user;
}
export const forgotPassword = (email) => POST('forgot', { email });
export function logout() {
  POST('logout').catch(() => {});
  setSession(null);
}

/* ================================================================== contact */
export const sendMessage = (data) => POST('message', data);
