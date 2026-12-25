/* The bill. One function for the bag, the receipt and the server: quote({ lines, type, coupon, tip }) */
import { cents } from './kit.js';
import { MENU } from './menu.js';
import { TAX } from './config.js';
import { CAT, optionsOf, extrasPrice } from './catalog.js';
import { priceRecipe } from './recipe.js';

export const TYPES = { delivery: 'Delivery', pickup: 'Pickup', dinein: 'Dine-in' };
export const priceCustom = (c) => cents(priceRecipe(c) + extrasPrice(c.extras));
/** one bag line with its price today */
export function priceLine(l) {
  const m = l.custom ? { id: l.id, name: l.custom.name, price: priceCustom(l.custom) } : MENU[l.id];
  if (!m) return null;
  const options = l.custom ? [] : optionsOf(l.id, l.opts),
    price = cents(m.price + options.reduce((a, o) => a + Number(o.price), 0));
  return {
    id: l.id,
    key: l.key || l.id,
    name: m.name,
    price,
    qty: l.qty,
    amount: cents(price * l.qty),
    ...(l.custom && { custom: { ...l.custom, price } }),
    ...(options.length && {
      opts: options.map((o) => o.key),
      options: options.map((o) => ({ name: o.name, price: Number(o.price), group: o.group })),
    }),
    ...(l.note && { note: l.note }),
  };
}
/** what a coupon takes off. coupon: { type: 'percent' | 'amount', value, maxOff, min, types } */
export function couponProblem(c, subtotal, type, money = (n) => n) {
  if (!c) return 'That code isn’t valid.';
  if (c.usedOn) return 'That code was already used.';
  if (c.expiresAt && c.expiresAt < Date.now()) return 'That code has expired.';
  if (c.types?.length && !c.types.includes(type))
    return `That code is for ${c.types.map((t) => TYPES[t].toLowerCase()).join(' or ')} orders.`;
  if (c.min && subtotal < c.min) return `That code needs an order of ${money(c.min)} or more.`;
  return null;
}
export function couponOff(c, subtotal) {
  if (!c) return 0;
  const v = c.type === 'amount' ? Number(c.value) : (subtotal * Number(c.value ?? c.percent)) / 100;
  return cents(Math.min(subtotal, c.maxOff ? Math.min(v, c.maxOff) : v));
}
export function quote({ lines, type = 'delivery', coupon = null, tip = 0 }) {
  const items = lines.map(priceLine).filter(Boolean),
    subtotal = cents(items.reduce((a, l) => a + l.amount, 0));
  const good = coupon && !couponProblem(coupon, subtotal, type) ? coupon : null,
    discount = couponOff(good, subtotal),
    d = CAT.ordering.delivery,
    after = cents(subtotal - discount);
  const delivery = type === 'delivery' && d.fee && !(d.freeOver && after >= d.freeOver) ? Number(d.fee) : 0,
    tax = cents(after * TAX.rate),
    t = type === 'delivery' ? cents(Math.max(0, Number(tip) || 0)) : 0;
  return {
    items,
    subtotal,
    discount,
    promo: good
      ? {
          code: good.code,
          percent: good.type === 'amount' ? null : Number(good.value ?? good.percent),
          title: good.title,
        }
      : null,
    tax,
    taxLabel: TAX.label,
    delivery,
    tip: t,
    total: cents(after + tax + delivery + t),
  };
}
