/* The bag (cart drawer), in two steps: what is in it, then the checkout. Any element with data-order="<menu id>" adds that item and opens it.
   Checkout: delivery, pickup or dine-in, contact, notes and allergies, coupon, tip, the bill.
   Place order -> services.placeOrder() -> the receipt printer prints it -> the order shows on My Orders and can be tracked. */
import { icon } from '@/engine/core/icon';
import {
  getCart,
  addToCart,
  setQty,
  setLine,
  toggleOption,
  clearCart,
  cartCount,
  priceLines,
  placeOrder,
  currentUser,
  checkout,
  setCheckout,
  typesOn,
  addresses,
  saveAddress,
  dropAddress,
  myAllergies,
  wallet,
  checkCoupon,
  store,
  TYPES,
} from '@/services/shop';
import { MENU, item, money } from '@/data/menu';
import { CAT, groupsFor, allergenName, clash } from '@/data/catalog';
import { couponProblem, couponOff } from '@/data/price';
import { dietMark, BASES } from '@/data/kit';
import { sizeOf } from '@/data/recipe';
import { allows, START, getDiet } from '@/state/diet';
import { SHOP } from '@/data/config';
import { meatInBag, tell } from '@/engine/core/diet-view';
import { printReceipt } from '@/engine/shop/receipt';
import { getBuild, asLine } from '@/state/build';
import { requireLogin } from '@/engine/shop/login-modal';
import { esc } from '@/engine/shop/allergy';
import { freshCatalog } from '@/services/api';
import { gsap } from '@/engine/core/gsap';

const $ = (s, r = document) => r.querySelector(s);
let root,
  panel,
  lenisRef,
  openState = false,
  coupon = null,
  coupons = [],
  lastFocus = null,
  step = 'bag',
  asap = true,
  newAddr = false,
  opened = new Set();
const ICON = { delivery: 'two_wheeler', pickup: 'storefront', dinein: 'table_restaurant' };
const fmtTime = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const label = 'mb-2 block font-mono text-[11px] tracking-[.16em] uppercase';

/* ------------------------------------------------------------------ step 1: the lines */
const shot = (l) => {
  const m = MENU[l.id];
  return m?.img
    ? `<img src="${esc(m.img)}" alt="" width="64" height="64" loading="lazy" class="size-16 shrink-0 object-contain">`
    : '';
};
/* seasoning for fries is offered right away; other choices are a short line with a button */
function groupHTML(g, l, raw, m) {
  const id = `${l.key.split('|')[0]}/${g.id}`,
    all = g.options.filter((o) => o.state === 'on' && allows(o)),
    on = all.filter((o) => (raw.opts || []).includes(`${g.id}:${o.id}`)),
    open = opened.has(id) || (g.id === 'season' && m.cat === 'fries');
  if (!open)
    return `<div class="mt-2 flex items-baseline justify-between gap-3 font-sans text-[14px] leading-snug">${on.length ? `<span>${esc(on.map((o) => o.name).join(', '))}</span>` : ''}<button type="button" class="js-group flex min-h-8 shrink-0 items-center gap-1 font-semibold underline decoration-2 underline-offset-4" data-group="${esc(g.id)}">${on.length ? 'Change' : `Add ${esc(g.name.toLowerCase())}`}</button></div>`;
  return `<div class="mt-3"><p class="mb-1.5 font-sans text-[14px] font-semibold">${esc(g.title || g.name)}</p><div class="flex flex-wrap gap-1.5">${all.map((o) => `<button type="button" class="chip chip-s" data-opt="${esc(`${g.id}:${o.id}`)}" aria-pressed="${on.includes(o)}">${esc(o.name)} <small>${Number(o.price) ? `+${money(o.price)}` : 'Free'}</small></button>`).join('')}</div></div>`;
}
function lineHTML(l, raw) {
  const m = raw.custom ? null : item(l.id),
    burger = raw.custom ? raw.custom : m.cat === 'burgers' ? BASES[l.id] : null,
    diet = raw.custom ? raw.custom.diet : m.diet,
    sold = m && m.state !== 'on',
    groups = raw.custom ? [] : groupsFor(l.id),
    mine = clash(raw, myAllergies());
  const details = raw.custom
    ? raw.custom.notes.filter((n) => n !== sizeOf(raw.custom.size).name).join(' · ')
    : m.incl
      ? m.extras.join(' · ')
      : '';
  return `<li class="js-line border-b-2 border-ink/10 py-4" data-key="${esc(l.key)}">
    <div class="flex items-start gap-3">${shot(l)}<div class="min-w-0 flex-1">
      <span class="flex items-start gap-2 font-display text-[28px] leading-[.92] uppercase">${dietMark(diet, 'mt-1 size-[17px]')}<span>${esc(l.name)}</span></span>
      <span class="mt-1 block font-sans text-[13px] leading-snug text-ink/70">${burger ? `<b class="font-semibold text-ink">${esc(sizeOf(raw.custom?.size).name)}</b>${details ? ' · ' : ''}` : ''}${esc(details)}</span>
      <span class="font-mono text-[11px] tracking-[.06em] uppercase opacity-65">${money(l.price)} each</span></div>
      <span class="pt-1 text-right font-sans text-[17px] font-semibold tabular-nums">${money(l.amount)}</span></div>
    ${sold ? '<p class="mt-2 font-sans text-[14px] font-semibold text-ketchup">Sold out right now. Take it out to order.</p>' : ''}
    ${mine.has.length ? `<p class="mt-2 flex gap-1.5 font-sans text-[13.5px] font-semibold text-ketchup">${icon('warning-fill', 'size-[18px]')}Contains ${esc(mine.has.map((x) => x.name.toLowerCase()).join(', '))}</p>` : ''}
    ${groups.map((g) => groupHTML(g, l, raw, m)).join('')}
    ${opened.has(`${l.key}/note`) || raw.note ? `<input class="js-line-note field mt-3 py-2 text-[15px]" maxlength="160" value="${esc(raw.note || '')}" placeholder="For example: extra crispy, please" aria-label="Note for ${esc(l.name)}">` : ''}
    <div class="mt-3 flex items-center justify-between gap-3">
      ${opened.has(`${l.key}/note`) || raw.note ? '<span></span>' : `<button type="button" class="js-add-note flex min-h-9 items-center gap-1.5 font-sans text-[14px] font-semibold text-ink/75 hover:text-ketchup">${icon('edit_note', 'size-5')}Add a note</button>`}
      <div class="flex items-center rounded-full border-2 border-ink/15"><button type="button" class="grid size-9 place-items-center rounded-full hover:bg-ink/10" data-qty="-1" aria-label="One less ${esc(l.name)}">${icon(l.qty > 1 ? 'remove' : 'delete', 'size-5')}</button><span class="w-7 text-center font-sans text-[17px] font-semibold tabular-nums" aria-label="Quantity">${l.qty}</span><button type="button" class="grid size-9 place-items-center rounded-full hover:bg-ink/10" data-qty="1" aria-label="One more ${esc(l.name)}">${icon('add', 'size-5')}</button></div></div></li>`;
}
/* one thing of every category that is not in the bag yet */
const PICK = {
  fries: ['fries-m'],
  drinks: ['cola-m', 'lime-m'],
  desserts: ['brownie', 'cookies-2', 'churros-4'],
  sides: ['onion-m'],
  dips: ['d-house-pot'],
};
function suggestions(cart) {
  const have = new Set(cart.map((l) => (l.custom ? 'burgers' : item(l.id).cat)));
  if (have.has('combos') || have.has('kids')) {
    have.add('fries');
    have.add('drinks');
  }
  const all = Object.values(MENU).filter(
      (m) => m.state === 'on' && allows(m) && CAT.suggest.includes(m.cat) && !have.has(m.cat),
    ),
    out = [];
  for (const c of CAT.suggest) {
    const of = all.filter((m) => m.cat === c);
    const best = (PICK[c] || []).map((id) => of.find((m) => m.id === id)).filter(Boolean);
    out.push(...(best.length ? best : of).slice(0, c === 'desserts' ? 2 : 1));
  }
  return out.slice(0, 4);
}
function paintMore(cart) {
  const el = $('.js-bag-more', root),
    list = cart.length ? suggestions(cart) : [];
  el.hidden = !list.length || step !== 'bag';
  el.innerHTML = list.length
    ? `<p class="${label} mt-6">Goes well with it</p><ul class="grid gap-2">${list.map((m) => `<li><button type="button" data-add="${esc(m.id)}" class="flex w-full items-center gap-3 rounded-2xl border-2 border-ink/12 py-2 pr-3 pl-3 text-left transition-colors hover:border-ink hover:bg-ink/[.04]">${m.img ? `<img src="${esc(m.img)}" alt="" width="48" height="48" loading="lazy" class="size-12 object-contain">` : dietMark(m.diet, 'size-[17px]')}<span class="min-w-0 flex-1 font-display text-[23px] leading-[.95] uppercase">${esc(m.name)}</span><span class="font-sans text-[15px] font-semibold">${money(m.price)}</span><span class="grid size-8 place-items-center rounded-full bg-ketchup text-paper">${icon('add', 'size-5')}</span></button></li>`).join('')}</ul>`
    : '';
}

/* ------------------------------------------------------------------ step 2: the checkout. Built when it opens, then only its parts are painted, so typing is never interrupted */
const box = (name, value, on, inner, extra = '') =>
  `<label class="relative block cursor-pointer"><input type="radio" name="${name}" value="${esc(value)}" class="peer sr-only" ${on ? 'checked' : ''}><span class="flex items-center gap-3 rounded-2xl border-2 border-ink/12 px-4 py-3 transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-4 peer-focus-visible:ring-ink/20">${inner}</span>${extra}</label>`;
const ADDR = { Home: 'home', Office: 'work', Work: 'work' };
function buildCheckout() {
  const c = checkout(),
    on = typesOn(),
    al = CAT.allergens.on,
    u = currentUser();
  $('.js-co', root).innerHTML = `
    <div class="mt-5 grid grid-cols-1 gap-6">
      <fieldset><legend class="${label}">How would you like it?</legend><div class="grid auto-cols-fr grid-flow-col gap-1 rounded-[20px] bg-ink/8 p-1">${on.map((t) => `<label class="cursor-pointer"><input type="radio" name="bag-type" value="${t}" class="peer sr-only" ${c.type === t ? 'checked' : ''}><span class="flex flex-col items-center gap-1 rounded-[16px] px-1 py-2.5 font-sans text-[14px] font-semibold transition-colors peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-4 peer-focus-visible:ring-mustard">${icon(ICON[t], 'size-6')}${TYPES[t]}</span></label>`).join('')}</div></fieldset>
      <div class="js-how"></div>
      <div class="grid grid-cols-2 gap-2 max-[380px]:grid-cols-1"><div><label for="bag-name" class="${label}">Name</label><input id="bag-name" autocomplete="name" placeholder="Your name" class="field" maxlength="60" value="${esc(store.get('bb:name', '') || u?.name || '')}"></div><div><label for="bag-phone" class="${label}">Phone</label><input id="bag-phone" type="tel" autocomplete="tel" placeholder="Optional" class="field" maxlength="24" value="${esc(store.get('bb:phone', '') || u?.phone || '')}"></div></div>
      <div><label for="bag-note" class="${label}">Note for the restaurant</label><textarea id="bag-note" class="field min-h-[64px]" maxlength="300" placeholder="Pack the sauces separately, less spicy…">${esc(c.note)}</textarea></div>
      ${al ? '<div class="js-co-allergy"></div>' : ''}
      <div class="js-co-coupon"><p class="${label}">Coupon</p><div class="js-wallet grid gap-2 empty:hidden"></div><form class="js-promo-form mt-2" novalidate><div class="flex gap-2"><input id="bag-promo" aria-label="Coupon code" placeholder="Have a code?" autocapitalize="characters" autocomplete="off" maxlength="24" class="field min-w-0 flex-1 font-mono text-[15px] uppercase placeholder:normal-case"><button class="btn-ink h-auto rounded-2xl px-4 text-[12px]">Apply</button></div><p class="js-promo-msg mt-1 min-h-[1.2em] font-sans text-[13.5px]" aria-live="polite"></p></form></div>
      <div class="js-tip"></div>
      <div class="js-bag-totals grid gap-1.5 font-sans text-[15px]"></div>
      <p class="-mt-2 font-sans text-[13px] leading-snug text-ink/65">Demo payment: no card is charged.</p>
    </div>`;
  paintHow();
  paintAllergy();
  paintTip();
}
function paintHow() {
  const c = checkout(),
    el = $('.js-how', root);
  if (!el) return;
  if (c.type === 'delivery') {
    const all = addresses(),
      pick = all.some((a) => a.key === c.address) ? c.address : all[0]?.key;
    if (pick !== c.address) setCheckout({ address: pick });
    if (!all.length) newAddr = true;
    el.innerHTML = `<p class="${label}">Deliver to</p><div class="grid grid-cols-1 gap-2">${all.map((a, i) => box('bag-addr', a.key, a.key === pick && !newAddr, `${icon(ADDR[a.label] || (a.own ? 'location_on' : 'group'), 'size-5')}<b class="font-sans text-[14px] font-semibold tracking-[.03em] whitespace-nowrap">${esc(a.label)}</b><span class="truncate font-sans text-[13px] opacity-75 ${a.own ? 'pr-7' : ''}">${esc(a.address)}, ${esc(a.area.split(',')[0])}</span>`, a.own ? `<button type="button" class="js-drop-addr absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink/60 peer-checked:text-paper hover:bg-ketchup hover:text-paper" data-i="${i}" aria-label="Delete the address ${esc(a.address)}">${icon('close', 'size-4')}</button>` : '')).join('')}
      ${newAddr ? `<form class="js-addr-form grid gap-2 rounded-2xl border-2 border-ink p-3" novalidate><div class="grid grid-cols-[1fr_1.6fr] gap-2"><input class="field" name="label" placeholder="Home" aria-label="Name of this address" maxlength="24"><input class="field" name="address" placeholder="Street and number" aria-label="Street and number" autocomplete="street-address" maxlength="120" required></div><input class="field" name="area" placeholder="City and ZIP code" aria-label="City and ZIP code" maxlength="100" required><input class="field" name="instructions" placeholder="Floor, door code (optional)" aria-label="Floor, door code" maxlength="160"><p class="js-addr-err font-sans text-[13px] text-ketchup empty:hidden" aria-live="polite"></p><div class="flex gap-2"><button class="btn-ink h-11 flex-1 justify-center text-[13px]">Save address</button>${all.length ? '<button type="button" class="js-addr-cancel btn h-11 px-4 text-[13px]">Cancel</button>' : ''}</div></form>` : `<button type="button" class="js-new-addr flex items-center gap-3 rounded-2xl border-2 border-dashed border-ink/25 px-4 py-3 text-left font-sans text-[14px] font-semibold hover:border-ink">${icon('add', 'size-5')}Another address</button>`}</div>`;
  } else if (c.type === 'pickup') {
    const ls = CAT.ordering.locations.filter((l) => l.on !== false),
      at = ls.find((l) => l.id === c.pickup.location) || ls[0],
      ts = times();
    if (!asap && !ts.includes(c.pickup.at)) {
      setCheckout({ pickup: { location: at?.id, at: ts[0] || null } });
      if (!ts.length) asap = true;
    }
    el.innerHTML = `<p class="${label}">Pick up at</p><div class="grid grid-cols-1 gap-2">${ls.map((l) => box('bag-loc', l.id, l.id === at?.id, `${icon('storefront', 'size-5')}<span class="min-w-0"><b class="block font-sans text-[14px] font-semibold">${esc(l.name)}</b><span class="block font-sans text-[13px] leading-snug opacity-75">${esc(l.address || `${SHOP.street}, ${SHOP.area}, ${SHOP.city} ${SHOP.pin}`)}</span></span>`)).join('')}</div>
      <p class="${label} mt-4">When</p><div class="grid grid-cols-2 gap-2">${box('bag-when', 'asap', asap, `<span><b class="block font-sans text-[14px] font-semibold">As soon as possible</b><span class="block font-sans text-[13px] opacity-75">About ${SHOP.prepMinutes} min</span></span>`)}${box('bag-when', 'later', !asap, `<span><b class="block font-sans text-[14px] font-semibold">Choose a time</b><span class="block font-sans text-[13px] opacity-75">${asap || !checkout().pickup.at ? 'Today' : fmtTime(checkout().pickup.at)}</span></span>`)}</div>${asap ? '' : `<select class="js-when field mt-2" aria-label="Pickup time">${ts.map((t) => `<option value="${t}" ${t === checkout().pickup.at ? 'selected' : ''}>${fmtTime(t)}</option>`).join('')}</select>`}`;
  } else {
    const n = Number(CAT.ordering.dinein.tables) || 0;
    el.innerHTML = `<label for="bag-table" class="${label}">Your table</label>${n && n <= 60 ? `<select id="bag-table" class="js-table field"><option value="">Choose your table</option>${Array.from({ length: n }, (_, i) => `<option ${String(i + 1) === c.table ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>` : `<input id="bag-table" class="js-table field" maxlength="6" inputmode="numeric" placeholder="Table number" value="${esc(c.table)}">`}<p class="mt-2 font-sans text-[13.5px] leading-snug text-ink/70">The number is on the card on your table. We bring it to you.</p>`;
  }
}
/* the same times as the server works out (pickupTimes in backend/handle.js), without loading the server code */
function times(now = Date.now()) {
  const o = CAT.ordering,
    s = Math.max(5, Number(o.step) || 15) * 60000,
    out = [];
  for (let t = Math.ceil((now + (Number(o.lead) || 0) * 60000) / s) * s, i = 0; i < 96 && out.length < 24; i++, t += s)
    if (o.anytime || isOpen(new Date(t))) out.push(t);
  return out;
}
const isOpen = (d) => {
  const m = d.getHours() * 60 + d.getMinutes(),
    at = (s) => {
      const [h, x] = s.split(':').map(Number);
      return h * 60 + x;
    },
    r = SHOP.hours.find((h) => h.days.includes(d.getDay()));
  if (!r) return false;
  const a = at(r.open),
    b = at(r.close);
  return b > a ? m >= a && m < b : m >= a || m < b;
};
function paintAllergy() {
  const el = $('.js-co-allergy', root);
  if (!el) return;
  const mine = myAllergies(),
    c = checkout(),
    had = $('#bag-allergy', el)?.value ?? c.allergyNote;
  el.innerHTML = `<p class="${label}">Allergies</p><button type="button" class="js-allergies flex w-full items-center gap-3 rounded-2xl border-2 ${mine.length ? 'border-ketchup' : 'border-ink/12'} px-4 py-3 text-left font-sans text-[15px] hover:border-ink">${icon(mine.length ? 'warning-fill' : 'info', `size-5 ${mine.length ? 'text-ketchup' : ''}`)}<span class="flex-1">${mine.length ? `<b class="font-semibold">${esc(mine.map(allergenName).join(', '))}</b>` : 'No allergies chosen'}</span><span class="font-semibold underline decoration-2 underline-offset-4">${mine.length ? 'Change' : 'Add'}</span></button>
    <label class="mt-2 block"><span class="sr-only">Allergy note</span><textarea id="bag-allergy" class="field min-h-[56px]" maxlength="300" placeholder="Anything the kitchen should know about an allergy?">${esc(had)}</textarea></label>
    ${mine.length || had ? `<p class="mt-1.5 font-sans text-[13px] leading-snug text-ink/75">The kitchen sees this first. It is not a guarantee: ${esc(CAT.allergens.note.charAt(0).toLowerCase() + CAT.allergens.note.slice(1))}</p>` : ''}`;
}
function paintTip() {
  const el = $('.js-tip', root),
    c = checkout();
  if (!el) return;
  el.hidden = !(CAT.tips.on && c.type === 'delivery');
  if (el.hidden) {
    el.innerHTML = '';
    return;
  }
  const own = c.tip && !CAT.tips.amounts.includes(c.tip);
  el.innerHTML = `<p class="${label}">Tip your rider <span class="tracking-normal normal-case opacity-70">optional</span></p><div class="flex flex-wrap gap-1.5" role="group" aria-label="Tip">${CAT.tips.amounts.map((a) => `<button type="button" class="chip" data-tip="${a}" aria-pressed="${c.tip === a}">${money(a).replace(/\.00$/, '')}</button>`).join('')}<button type="button" class="js-tip-own chip" aria-pressed="${!!own}">Custom</button></div>${own || el.dataset.own ? `<div class="mt-2 flex items-center gap-2"><input class="js-tip-in field w-32" type="number" inputmode="decimal" min="0" max="${CAT.tips.max}" step="0.5" value="${own ? c.tip : ''}" placeholder="0.00" aria-label="Your tip"><span class="font-sans text-[13px] text-ink/65">up to ${money(CAT.tips.max)}</span></div>` : ''}<p class="mt-1.5 font-sans text-[13px] text-ink/65">${esc(CAT.tips.note)}</p>`;
}
function paintWallet(sub, type) {
  const el = $('.js-wallet', root);
  if (!el) return;
  const list = coupons.filter((c) => !c.usedOn && !(c.expiresAt && c.expiresAt < Date.now())).slice(0, 4);
  el.innerHTML = list
    .map((c) => {
      const bad = couponProblem(c, sub, type, money),
        on = coupon?.code === c.code;
      return `<button type="button" class="js-coupon flex w-full items-center gap-3 rounded-2xl border-2 border-dashed ${on ? 'border-pickle bg-pickle text-paper' : 'border-ink/25 hover:border-ink'} px-4 py-2.5 text-left disabled:opacity-60" data-code="${esc(c.code)}" ${bad && !on ? 'disabled' : ''} aria-pressed="${on}">${icon(on ? 'check' : 'sell', 'size-5')}<span class="min-w-0 flex-1"><b class="block font-sans text-[15px] font-semibold">${esc(off(c))} · ${esc(c.title)}</b><span class="block font-sans text-[13px] leading-snug opacity-80">${esc(bad && !on ? bad : c.code)}</span></span></button>`;
    })
    .join('');
}
export const off = (c) => (c.type === 'amount' ? `${money(c.value)} off` : `${c.value}% off`);

/* ------------------------------------------------------------------ paint */
const where = (c) =>
  c.type === 'delivery'
    ? `Delivery · ${addresses().find((a) => a.key === c.address)?.label || 'choose an address'}`
    : c.type === 'pickup'
      ? `Pickup · ${asap || !c.pickup.at ? 'as soon as possible' : fmtTime(c.pickup.at)}`
      : `Dine-in · ${c.table ? `table ${c.table}` : 'choose your table'}`;
function render(highlight) {
  const cart = getCart(),
    n = cartCount(cart);
  // nav + mobile counters
  document.querySelectorAll('.js-bag-count').forEach((el) => {
    el.textContent = n;
    el.hidden = !n;
  });
  document.querySelectorAll('.js-bag-label').forEach((el) => {
    el.textContent = n ? 'Your bag' : 'Order now';
  });
  if (!root) return;
  if (!n) step = 'bag';
  const co = step === 'checkout',
    c = checkout();
  $('#bag-title', root).textContent = co ? 'Checkout' : 'Your bag';
  $('.js-bag-back', root).hidden = !co;
  $('.js-bag-n', root).textContent = co ? where(c) : n ? `${n} ${n === 1 ? 'item' : 'items'}` : 'Empty';
  const lines = $('.js-bag-lines', root);
  $('.js-bag-empty', root).hidden = !!n;
  lines.hidden = !n || co;
  $('.js-co', root).hidden = !co;
  root.querySelectorAll('.js-bag-checkout').forEach((el) => (el.hidden = !n));
  let p = priceLines(cart, coupon, { type: c.type, tip: co ? c.tip : 0 });
  if (coupon && couponProblem(coupon, p.subtotal, c.type)) {
    say(couponProblem(coupon, p.subtotal, c.type, money), true);
    coupon = null;
    p = priceLines(cart, null, { type: c.type, tip: co ? c.tip : 0 });
  }
  const meat = meatInBag().length;
  let note = $('.js-bag-meat', root);
  if (!note) {
    note = document.createElement('p');
    note.className = 'js-bag-meat mt-4 rounded-2xl bg-mustard/30 px-4 py-3 font-sans text-[14px] leading-snug';
    lines.before(note);
  }
  note.hidden = !meat || co;
  note.innerHTML = meat
    ? `Veg is on, but ${meat === 1 ? 'one item here is' : `${meat} items here are`} non-veg. <button type="button" class="js-bag-veg font-semibold underline decoration-2 underline-offset-4">Take ${meat === 1 ? 'it' : 'them'} out</button>`
    : '';
  if (!co) {
    const a = document.activeElement,
      k = a?.closest?.('.js-line')?.dataset.key,
      f = a?.dataset?.opt
        ? `[data-opt="${CSS.escape(a.dataset.opt)}"]`
        : a?.dataset?.qty
          ? `[data-qty="${a.dataset.qty}"]`
          : null;
    lines.innerHTML = p.items.map((l, i) => lineHTML({ ...l, key: cart[i].key }, cart[i])).join('');
    if (k && f)
      (lines.querySelector(`[data-key="${CSS.escape(k)}"] ${f}`) || lines.querySelector(f))?.focus({
        preventScroll: true,
      });
  }
  paintMore(cart);
  if (co) paintWallet(p.subtotal, c.type);
  const row = (k, v, cls = '') =>
      `<div class="flex justify-between gap-4 ${cls}"><span>${k}</span><span class="tabular-nums">${v}</span></div>`,
    t = $('.js-bag-totals', root);
  if (t)
    t.innerHTML = `<p class="mb-1 flex items-center gap-2 border-b-2 border-ink/10 pb-2 font-semibold">${icon(ICON[c.type], 'size-5')}${esc(where(c))}</p>${row('Subtotal', money(p.subtotal))}${p.discount ? row(`Coupon ${esc(p.promo.code)}`, `−${money(p.discount)}`, 'text-pickle font-semibold') : ''}${row(p.taxLabel, money(p.tax))}${c.type === 'delivery' ? row('Delivery', p.delivery ? money(p.delivery) : 'Free') : ''}${p.tip ? row('Rider tip', money(p.tip)) : ''}${row('Total', money(p.total), 'mt-2 border-t-2 border-ink/15 pt-3 font-display text-[34px] leading-none uppercase')}`;
  $('.js-checkout', root).hidden = co;
  $('.js-checkout span', root).textContent = `Checkout · ${money(p.subtotal)}`;
  const b = $('.js-place', root);
  b.hidden = !co;
  if (!b.disabled) b.querySelector('span').textContent = `Place order · ${money(p.total)}`;
  root.dataset.total = p.total;
  if (highlight) {
    const li = lines.querySelector(`[data-key="${CSS.escape(highlight)}"]`);
    li &&
      gsap.fromTo(
        li,
        { backgroundColor: 'rgba(242,179,42,.45)' },
        { backgroundColor: 'rgba(242,179,42,0)', duration: 1.2, ease: 'power2.out', clearProps: 'backgroundColor' },
      );
  }
}
const say = (t, bad) => {
  const el = $('.js-promo-msg', root);
  if (el) {
    el.textContent = t;
    el.classList.toggle('text-ketchup', !!bad);
    el.classList.toggle('text-pickle', !bad);
  }
};
const oops = (t) => {
  $('.js-bag-err', root).textContent = t;
};
async function goTo(s) {
  step = s;
  oops('');
  if (s === 'checkout') {
    newAddr = false;
    buildCheckout();
  }
  render();
  $('.js-bag-scroll', root).scrollTop = 0;
  if (s === 'checkout') {
    gsap.fromTo(
      $('.js-co', root),
      { x: 30, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', clearProps: 'transform' },
    );
    try {
      coupons = await wallet();
      if (step === 'checkout') render();
    } catch {
      /* the code field still works */
    }
  }
}

/* ------------------------------------------------------------------ open / close */
export function openBag(highlight) {
  step = 'bag';
  oops('');
  render(highlight);
  if (openState) return;
  openState = true;
  lastFocus = document.activeElement;
  root.classList.remove('hidden');
  root.inert = false;
  lenisRef?.stop();
  document.documentElement.style.overflow = 'hidden';
  gsap
    .timeline()
    .fromTo($('.bag-backdrop', root), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 })
    .fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.6, ease: 'expo.out' }, 0)
    .fromTo(
      panel.querySelectorAll('.js-in'),
      { x: 40, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.04, ease: 'expo.out' },
      0.12,
    );
  $('.js-bag-close', root).focus({ preventScroll: true });
}
export function closeBag() {
  if (!openState) return;
  openState = false;
  gsap
    .timeline({
      onComplete: () => {
        root.classList.add('hidden');
        root.inert = true;
      },
    })
    .to(panel, { xPercent: 100, duration: 0.4, ease: 'power3.in' })
    .to($('.bag-backdrop', root), { autoAlpha: 0, duration: 0.3 }, 0.1);
  document.documentElement.style.overflow = '';
  lenisRef?.start();
  lastFocus?.focus?.({ preventScroll: true });
}
export const pop = () =>
  document
    .querySelectorAll('.js-bag-count')
    .forEach((el) => gsap.fromTo(el, { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' }));

/* ------------------------------------------------------------------ ordering the customised burger
   Signed in: straight into the bag, then the normal checkout. Not signed in: the login modal opens first;
   after logging in (or signing up) the same burger goes into the bag. The build itself is never touched. */
export async function orderBuild() {
  const line = asLine(getBuild()),
    note = document.querySelector('.js-build-note')?.value.trim() || ''; // taken now: exactly what is on screen
  if (line.custom && !currentUser()) {
    const user = await requireLogin({ line });
    if (!user) return false;
  } // closed: the burger stays as it was
  const key = addToCart(line.id, 1, line.custom, { note });
  pop();
  openBag(key);
  return true;
}

/* ------------------------------------------------------------------ setup (once, persistent shell) */
export function setupBag(lenis) {
  lenisRef = lenis;
  root = $('#bag');
  panel = $('.bag-panel', root);
  root.inert = true;
  // add-to-bag buttons anywhere on any page
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target.closest('[data-order]');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      if (t.disabled || t.getAttribute('aria-disabled') === 'true') return;
      if (t.dataset.order === 'build') {
        orderBuild();
        return;
      } // the customised burger
      const want = item(t.dataset.order),
        id = allows(want) && want.state === 'on' ? want.id : START[getDiet()]; // in Veg a general "Order now" button orders the Garden Stack
      if (MENU[id]?.state !== 'on') {
        tell('That is sold out right now.');
        return;
      }
      const key = addToCart(id);
      pop();
      openBag(key);
    },
    true,
  );
  document.addEventListener('click', (e) => {
    if (e.target.closest('.js-bag-open')) {
      e.preventDefault();
      openBag();
    }
  });
  // inside the drawer
  root.addEventListener('click', async (e) => {
    const t = e.target,
      li = t.closest('.js-line'),
      key = li?.dataset.key,
      q = t.closest('[data-qty]'),
      add = t.closest('[data-add]'),
      opt = t.closest('[data-opt]'),
      tip = t.closest('[data-tip]'),
      cp = t.closest('.js-coupon');
    if (q) {
      setQty(key, (getCart().find((x) => x.key === key)?.qty || 0) + Number(q.dataset.qty));
      return;
    }
    if (opt) {
      toggleOption(key, opt.dataset.opt);
      return;
    }
    if (t.closest('.js-group')) {
      opened.add(`${key.split('|')[0]}/${t.closest('.js-group').dataset.group}`);
      render();
      return;
    }
    if (t.closest('.js-add-note')) {
      opened.add(`${key}/note`);
      render();
      root.querySelector(`[data-key="${CSS.escape(key)}"] .js-line-note`)?.focus();
      return;
    }
    if (add) {
      render(addToCart(add.dataset.add));
      return;
    }
    if (t.closest('.js-bag-veg')) {
      const ids = new Set(meatInBag().map((l) => l.key));
      ids.forEach(() => {
        const l = meatInBag()[0];
        if (l) setQty(l.key, 0);
      });
      return;
    }
    if (t.closest('.js-bag-close, .bag-backdrop')) return closeBag();
    if (t.closest('.js-bag-back')) return goTo('bag');
    if (t.closest('.js-checkout')) return goTo('checkout');
    if (t.closest('.js-new-addr')) {
      newAddr = true;
      paintHow();
      $('.js-addr-form [name=label]', root)?.focus();
      return;
    }
    if (t.closest('.js-addr-cancel')) {
      newAddr = false;
      paintHow();
      return;
    }
    if (t.closest('.js-drop-addr')) {
      e.preventDefault();
      dropAddress(Number(t.closest('.js-drop-addr').dataset.i));
      setCheckout({ address: addresses()[0]?.key });
      paintHow();
      return;
    }
    if (t.closest('.js-allergies')) {
      const { openAllergies } = await import('@/engine/shop/sheet');
      openAllergies();
      return;
    }
    if (tip) {
      const a = Number(tip.dataset.tip);
      delete $('.js-tip', root).dataset.own;
      setCheckout({ tip: checkout().tip === a ? 0 : a });
      paintTip();
      return;
    }
    if (t.closest('.js-tip-own')) {
      const el = $('.js-tip', root),
        was = el.dataset.own || (checkout().tip && !CAT.tips.amounts.includes(checkout().tip));
      setCheckout({ tip: 0 });
      was ? delete el.dataset.own : (el.dataset.own = '1');
      paintTip();
      $('.js-tip-in', el)?.focus();
      return;
    }
    if (cp) {
      const c = coupons.find((x) => x.code === cp.dataset.code);
      coupon = coupon?.code === c.code ? null : c;
      say(coupon ? `${off(c)}: you save ${money(couponOff(c, priceLines(getCart()).subtotal))}.` : '');
      render();
      return;
    }
    if (t.closest('a[href]')) closeBag(); // links (My orders, menu) navigate with the drawer closed
  });
  root.addEventListener('change', (e) => {
    const t = e.target,
      c = checkout();
    if (t.name === 'bag-type') {
      setCheckout({ type: t.value, ...(t.value !== 'delivery' && { tip: 0 }) });
      paintHow();
      paintTip();
    } else if (t.name === 'bag-addr') {
      newAddr = false;
      setCheckout({ address: t.value });
      if ($('.js-addr-form', root)) paintHow();
    } else if (t.name === 'bag-loc') setCheckout({ pickup: { ...c.pickup, location: t.value } });
    else if (t.name === 'bag-when') {
      asap = t.value === 'asap';
      setCheckout({ pickup: { ...c.pickup, at: asap ? null : times()[0] || null } });
      paintHow();
      $(`[name=bag-when][value=${t.value}]`, root)?.focus();
    } else if (t.matches('.js-when')) {
      setCheckout({ pickup: { ...c.pickup, at: Number(t.value) } });
      paintHow();
    } else if (t.matches('.js-table')) setCheckout({ table: t.value.trim() });
    else if (t.matches('.js-line-note')) setLine(t.closest('.js-line').dataset.key, { note: t.value.trim() });
    oops('');
  });
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'bag-note') store.set('bb:checkout', { ...checkout(), note: t.value });
    if (t.id === 'bag-allergy') store.set('bb:checkout', { ...checkout(), allergyNote: t.value });
    if (t.id === 'bag-name') store.set('bb:name', t.value.trim());
    if (t.id === 'bag-phone') store.set('bb:phone', t.value.trim());
    if (t.matches('.js-tip-in')) {
      store.set('bb:checkout', {
        ...checkout(),
        tip: Math.max(0, Math.min(Number(CAT.tips.max), Math.round((Number(t.value) || 0) * 100) / 100)),
      });
      render();
    }
  });
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.matches('.js-addr-form')) {
      const d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]));
      if (d.address.length < 4 || d.area.length < 2) {
        $('.js-addr-err', f).textContent = 'We need the street and the city.';
        return;
      }
      setCheckout({ address: saveAddress({ ...d, label: d.label || 'Home' }) });
      newAddr = false;
      paintHow();
      render();
      return;
    }
    if (f.matches('.js-promo-form')) {
      const code = $('#bag-promo', root).value.trim();
      if (!code) return;
      say('Checking…');
      try {
        coupon = await checkCoupon(code, getCart(), checkout().type);
        if (!coupons.some((c) => c.code === coupon.code)) coupons = [coupon, ...coupons];
        $('#bag-promo', root).value = '';
        say(`${off(coupon)}: you save ${money(couponOff(coupon, priceLines(getCart()).subtotal))}.`);
      } catch (x) {
        coupon = null;
        say(x.message, true);
      }
      render();
    }
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openState && !document.querySelector('.modal')) closeBag();
  });
  document.addEventListener('auth:change', (e) => {
    const n = $('#bag-name', root);
    if (e.detail && n && !n.value) n.value = e.detail.name;
    const p = $('#bag-phone', root);
    if (e.detail?.phone && p && !p.value) p.value = e.detail.phone;
  });
  // place the order
  $('.js-place', root).addEventListener('click', async (e) => {
    const btn = e.currentTarget,
      c = checkout();
    if (newAddr && c.type === 'delivery') {
      oops('Save the new address first.');
      $('.js-addr-form [name=address]', root).focus();
      return;
    }
    if (c.type === 'dinein' && !c.table) {
      oops('Which table are you at?');
      $('.js-table', root).focus();
      return;
    }
    // a customised burger is ordered by a signed-in customer (they may have logged out since adding it)
    const mine = getCart().find((l) => l.custom);
    if (mine && !currentUser() && !(await requireLogin({ line: mine }))) return;
    oops('');
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Placing your order…';
    try {
      if (asap && c.type === 'pickup') setCheckout({ pickup: { ...c.pickup, at: null } });
      const order = await placeOrder({
        lines: getCart(),
        name: $('#bag-name', root).value.trim() || currentUser()?.name || '',
        phone: $('#bag-phone', root).value.trim(),
        coupon,
        expect: Number(root.dataset.total),
      });
      clearCart();
      coupon = null;
      opened = new Set();
      closeBag();
      setTimeout(() => printReceipt(order), 250); // the receipt printer takes over
    } catch (ex) {
      oops(ex.message || 'Could not place the order. Please try again.');
      if (ex.coupon) coupon = null;
      if (ex.changed || ex.sold || ex.gone) await freshCatalog();
      if (ex.field === 'phone') $('#bag-phone', root).focus();
    } finally {
      btn.disabled = false;
      render();
    }
  });
  for (const ev of ['cart:change', 'diet:change', 'checkout:change', 'catalog:change'])
    document.addEventListener(ev, () => render());
  document.addEventListener('allergies:change', () => {
    paintAllergy();
    render();
  });
  render();
}
