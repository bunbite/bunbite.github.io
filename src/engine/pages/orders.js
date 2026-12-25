/* My Orders: rewards first, then current and past orders. Every card opens to the full order: what was in it, how it was made, the bill, payment,
   where it went, and every step with its time. The status comes from orderState(), the same function the tracking page uses. */
import { icon } from '@/engine/core/icon';
import { textTimeline, scrollText } from '@/engine/core/text';
import { listOrders, orderState, flowOf, isOver, reorder, wallet, currentUser, TYPES } from '@/services/shop';
import { CAT, allergenName } from '@/data/catalog';
import { money } from '@/data/menu';
import { sizeOf } from '@/data/recipe';
import { openBag, off } from '@/engine/shop/bag';
import { tell } from '@/engine/core/diet-view';
import { esc } from '@/engine/shop/allergy';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';

const CHIP = {
  confirmed: 'bg-ink text-paper',
  preparing: 'bg-mustard text-ink',
  out: 'bg-ketchup text-paper',
  ready: 'bg-ketchup text-paper',
  delivered: 'bg-pickle text-paper',
  collected: 'bg-pickle text-paper',
  served: 'bg-pickle text-paper',
  cancelled: 'bg-ink/15 text-ink',
};
export const fmtDate = (ms) =>
  new Date(ms).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const cap = 'font-mono text-[11px] tracking-[.14em] uppercase opacity-65';
const PAY = { paid: 'Paid', unpaid: 'To pay', 'to refund': 'Refund on its way', refunded: 'Refunded' };
export const linkOf = (o) => `/track?order=${encodeURIComponent(o.id)}`;

/** the lines of an order with everything that was chosen (also on the tracking page) */
export const itemsHTML = (o) =>
  o.items
    .map((l) => {
      const c = l.custom,
        bits = [...(c?.notes || []), ...(l.options || []).map((x) => `+ ${x.name}`)];
      return `<li class="flex justify-between gap-4"><span class="min-w-0"><b class="font-semibold tabular-nums">${l.qty}×</b> ${esc(l.name)}${c && !bits.includes(sizeOf(c.size).name) ? ` <span class="opacity-65">${esc(sizeOf(c.size).name)}</span>` : ''}${bits.length ? `<small class="mt-0.5 block text-[13.5px] leading-snug opacity-70">${esc(bits.join(' · '))}</small>` : ''}${l.note ? `<small class="mt-0.5 block text-[13.5px] leading-snug italic opacity-80">“${esc(l.note)}”</small>` : ''}</span><span class="tabular-nums opacity-80">${money(l.amount ?? l.price * l.qty)}</span></li>`;
    })
    .join('');
export const whereOf = (o) =>
  o.type === 'pickup'
    ? ['Pick up at', `${o.pickup.name}, ${o.pickup.address}`]
    : o.type === 'dinein'
      ? ['Dine-in', `Table ${o.table}, ${o.shop.name}`]
      : [
          `Delivered to · ${o.customer.label || 'Home'}`,
          [o.customer.address, o.customer.area].filter(Boolean).join(', '),
        ];
export function billHTML(o) {
  const t = o.totals || {},
    row = (k, v, c = '') =>
      `<div class="flex justify-between gap-4 ${c}"><dt>${k}</dt><dd class="tabular-nums">${v}</dd></div>`;
  return `<dl class="grid gap-1 font-sans text-[15px]">${row('Subtotal', money(t.subtotal ?? o.total))}${t.discount ? row(`Coupon ${esc(t.promo?.code || '')}`, `−${money(t.discount)}`, 'font-semibold text-pickle') : ''}${t.tax ? row(esc(t.taxLabel || 'Sales tax'), money(t.tax)) : ''}${o.type === 'delivery' ? row('Delivery', t.delivery ? money(t.delivery) : 'Free') : ''}${t.tip ? row('Rider tip', money(t.tip)) : ''}${row('Total', money(o.total), 'mt-1 border-t-2 border-current/15 pt-2 font-semibold')}</dl>`;
}
const etaText = (st, o) =>
  st.status === 'cancelled'
    ? ''
    : st.over
      ? `${st.label} ${fmtTime(st.etaTime)}`
      : st.status === 'ready'
        ? 'Waiting for you at the counter'
        : `${o.type === 'delivery' ? 'Arriving' : 'Ready'} by ${fmtTime(st.etaTime)} · ${st.etaMinutes} min`;

function card(o) {
  const st = orderState(o),
    flow = flowOf(o),
    [wl, wt] = whereOf(o),
    n = o.items.reduce((a, l) => a + l.qty, 0),
    short =
      o.items
        .slice(0, 2)
        .map((l) => `${l.qty}× ${l.name}`)
        .join(', ') + (o.items.length > 2 ? ` and ${o.items.length - 2} more` : '');
  return `
  <li class="order-card rounded-[28px] border-2 border-ink/10 bg-paper-2/50 p-[clamp(18px,2.2vw,30px)]" data-id="${esc(o.id)}">
    <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-4">
      <div class="min-w-0">
        <span class="block ${cap}">${TYPES[o.type] || 'Delivery'} · ${fmtDate(o.placedAt)}, ${fmtTime(o.placedAt)}</span>
        <h3 class="mt-1 font-display text-[clamp(40px,3.8vw,56px)] leading-[.88] uppercase">${esc(o.id)}</h3>
        <p class="mt-2 font-sans text-[16px] leading-snug">${esc(short)} <span class="opacity-60">(${n} ${n === 1 ? 'item' : 'items'})</span></p>
      </div>
      <div class="text-right"><span class="block font-display text-[clamp(34px,3.2vw,48px)] leading-[.9]">${money(o.total)}</span><span class="mt-1 block font-sans text-[13.5px] opacity-70">${PAY[o.payment?.status] || 'Paid'} · ${esc(o.payment?.method || o.payment || 'Card')}</span></div>
      <div class="col-span-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-2 border-ink/10 pt-4">
        <div class="min-w-0"><span class="js-chip inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[13.5px] font-semibold ${CHIP[st.status]}" data-status="${st.status}">${st.over ? '' : '<i class="live-dot block size-2 rounded-full bg-current"></i>'}<span class="js-chip-label">${esc(st.label)}</span></span>
          <span class="js-eta ml-2 inline-block font-sans text-[14px] opacity-75 max-sm:mt-2 max-sm:ml-0 max-sm:block">${etaText(st, o)}</span>
          ${st.over ? '' : `<span class="js-steps mt-3 flex w-[min(260px,60vw)] gap-1.5" aria-hidden="true">${flow.map((s, i) => `<i class="block h-1.5 flex-1 rounded-full ${st.steps[i].done || st.steps[i].active ? 'bg-ketchup' : 'bg-ink/15'}"></i>`).join('')}</span>`}</div>
        <div class="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1 max-sm:*:justify-center">
          <button type="button" class="js-reorder btn-line h-11 gap-2 px-4 text-[13px] whitespace-nowrap" aria-label="Order the items of ${esc(o.id)} again">${icon('replay', 'size-[18px]')}Order again</button>
          <a href="${linkOf(o)}" class="${st.over ? 'btn-line' : 'btn-red'} h-11 gap-2 px-4 text-[13px] whitespace-nowrap" aria-label="${st.over ? 'See' : 'Track'} order ${esc(o.id)}">${st.over ? 'See the order' : 'Track order'} ${icon('arrow_forward')}</a>
        </div>
      </div>
    </div>
    <details class="fold mt-4"><summary>Details</summary>
      <div class="grid gap-x-10 gap-y-6 pt-4 md:grid-cols-[1.3fr_1fr]">
        <div><p class="mb-2 ${cap}">What you ordered</p><ul class="grid gap-2 font-sans text-[16px]">${itemsHTML(o)}</ul>
          ${o.note ? `<p class="mt-4 font-sans text-[15px] leading-snug"><b class="font-semibold">Your note:</b> ${esc(o.note)}</p>` : ''}${o.allergies?.length || o.allergyNote ? `<p class="mt-2 font-sans text-[15px] leading-snug"><b class="font-semibold">Allergies:</b> ${esc([...(o.allergies || []).map(allergenName), o.allergyNote].filter(Boolean).join(', '))}</p>` : ''}</div>
        <div class="grid content-start gap-5"><div><p class="mb-2 ${cap}">The bill</p>${billHTML(o)}</div>
          <div><p class="mb-1 ${cap}">${esc(wl)}</p><p class="font-sans text-[15px] leading-snug">${esc(wt)}</p></div>
          <div><p class="mb-1 ${cap}">Progress</p><ol class="js-log grid gap-1 font-sans text-[15px]">${logHTML(st)}</ol></div></div>
      </div></details>
  </li>`;
}
const logHTML = (st) =>
  st.steps
    .map(
      (s) =>
        `<li class="flex justify-between gap-4 ${s.done || s.active ? '' : 'opacity-45'}"><span>${esc(s.label)}</span><span class="tabular-nums">${s.done || s.active ? fmtTime(s.at) : ''}</span></li>`,
    )
    .join('') + (st.status === 'cancelled' ? '<li class="font-semibold">Cancelled</li>' : '');

/* ------------------------------------------------------------------ rewards */
export const couponHTML = (c) => {
  const used = !!c.usedOn,
    late = c.expiresAt && c.expiresAt < Date.now(),
    terms = [
      c.min ? `on orders from ${money(c.min)}` : 'no minimum order',
      c.type === 'percent' && c.maxOff ? `up to ${money(c.maxOff)}` : '',
      c.types?.length && c.types.length < 3 ? `for ${c.types.map((t) => TYPES[t].toLowerCase()).join(' and ')}` : '',
    ]
      .filter(Boolean)
      .join(', ');
  return `<div class="coupon ${used || late ? 'opacity-50' : ''}"><div class="min-w-0 flex-1"><p class="${cap}">${esc(c.title)}</p><p class="mt-1 font-display text-[44px] leading-[.85] uppercase">${off(c)}</p><p class="mt-2 font-sans text-[14px] leading-snug">${esc(terms.charAt(0).toUpperCase() + terms.slice(1))}.<br>${used ? `Used on ${esc(c.usedOn)}` : late ? 'Expired' : c.expiresAt ? `Valid until ${fmtDate(c.expiresAt)}` : 'No end date'}</p></div>
    <div class="flex shrink-0 flex-col items-end justify-between gap-3"><span class="font-mono text-[13px] font-bold tracking-[.04em]">${esc(c.code)}</span>${used || late ? '' : `<button type="button" class="js-copy btn h-10 bg-ink px-4 text-[13px] text-paper hover:bg-ketchup" data-code="${esc(c.code)}">Copy</button>`}</div></div>`;
};
export const copyCode = async (b) => {
  try {
    await navigator.clipboard.writeText(b.dataset.code);
    b.textContent = 'Copied';
  } catch {
    b.textContent = b.dataset.code;
  }
  setTimeout(() => {
    b.textContent = 'Copy';
  }, 1800);
};
function rewardsHTML(list) {
  const L = CAT.loyalty,
    good = L.type === 'amount' ? money(L.value) : `${L.value}%`,
    live = list.filter((c) => !c.usedOn && !(c.expiresAt && c.expiresAt < Date.now())),
    gone = list.filter((c) => !live.includes(c)).slice(0, 2);
  if (live.length)
    try {
      if (live.some((c) => c.kind === 'reward')) localStorage.setItem('bb:rewarded', '1');
    } catch {
      /* ignore */
    }
  const promise =
    L.on && !list.some((c) => c.kind === 'reward')
      ? `<div class="flex items-center gap-4 rounded-[24px] border-2 border-dashed border-ink/25 px-5 py-4 font-sans text-[16px] leading-snug">${icon('redeem', 'size-9 text-ketchup')}<span><b class="font-semibold">${good} off your next order.</b> You get the coupon as soon as your first order has arrived.${L.members && !currentUser() ? ' <a href="/login" class="font-semibold underline decoration-2 underline-offset-4">Log in</a> to collect it.' : ''}</span></div>`
      : '';
  if (!live.length && !gone.length && !promise) return '';
  return `<h2 class="mb-4 font-display text-[clamp(34px,3.4vw,48px)] leading-[.9] uppercase">Rewards</h2><div class="grid grid-cols-2 gap-4 max-md:grid-cols-1">${promise}${[...live, ...gone].map(couponHTML).join('')}</div>`;
}

let els = {},
  timer = null,
  orders = [],
  ctx = null,
  cleanup = [],
  tab = null,
  sig = '';
const filtered = () => {
  const now = orders.filter((o) => !isOver(orderState(o).status)),
    past = orders.filter((o) => isOver(orderState(o).status));
  return { now, past };
};
function paint(animate) {
  const { now, past } = filtered();
  if (!tab) tab = now.length || !past.length ? 'now' : 'past';
  const list = tab === 'now' ? now : past,
    open = new Set([...els.list.querySelectorAll('details[open]')].map((d) => d.closest('.order-card').dataset.id));
  els.list.innerHTML =
    list.map(card).join('') ||
    (orders.length
      ? `<li class="rounded-[28px] border-2 border-dashed border-ink/20 px-6 py-10 text-center font-sans text-[17px] text-ink/75">${tab === 'now' ? 'Nothing on its way right now.' : 'No past orders yet.'}</li>`
      : '');
  els.list.querySelectorAll('.order-card').forEach((el) => {
    if (open.has(el.dataset.id)) el.querySelector('details').open = true;
  });
  document.documentElement.classList.remove('no-orders');
  els.list.hidden = !orders.length;
  els.empty.classList.toggle('hidden', !!orders.length);
  els.empty.classList.toggle('flex', !orders.length);
  els.tabs.hidden = !orders.length;
  els.tabs.querySelectorAll('[data-tab]').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    b.querySelector('span').textContent = b.dataset.tab === 'now' ? now.length : past.length;
  });
  els.summary.textContent = orders.length
    ? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · ${now.length} in progress`
    : '';
  sig = `${now.length}/${past.length}`;
  if (animate && list.length)
    gsap.fromTo(
      els.list.children,
      { y: 30, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' },
    );
}
/** the same words again are left alone, so nothing is painted twice */
function paintRewards(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  if (html && t.content.textContent.trim() === els.rewards.textContent.trim())
    els.rewards.querySelector('.first-look')?.classList.remove('first-look');
  else els.rewards.replaceChildren(t.content);
}
async function load(animate) {
  const [list, coupons] = await Promise.all([listOrders(), wallet()]).catch((e) => {
    els.summary && (els.summary.textContent = e.message);
    return [orders, []];
  });
  if (!els.list) return;
  orders = list;
  paintRewards(rewardsHTML(coupons));
  paint(animate);
  ScrollTrigger?.refresh();
}
/* live: statuses tick forward without re-rendering the cards */
function refresh() {
  let done = false;
  els.list.querySelectorAll('.order-card').forEach((el) => {
    const o = orders.find((x) => x.id === el.dataset.id);
    if (!o) return;
    const st = orderState(o),
      chip = el.querySelector('.js-chip');
    if (chip.dataset.status !== st.status) {
      chip.dataset.status = st.status;
      chip.className = chip.className.replace(/\bbg-\S+\s+text-\S+/, CHIP[st.status]);
      chip.querySelector('.js-chip-label').textContent = st.label;
      gsap.fromTo(chip, { scale: 1.15 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.4)' });
      el.querySelectorAll('.js-steps i').forEach((b, i) => {
        const on = st.steps[i].done || st.steps[i].active;
        b.classList.toggle('bg-ketchup', on);
        b.classList.toggle('bg-ink/15', !on);
      });
      el.querySelector('.js-log').innerHTML = logHTML(st);
      if (st.over) done = true;
    }
    el.querySelector('.js-eta').textContent = etaText(st, o);
  });
  if (done) setTimeout(() => els.list && load(), 1600); // it moves to the past orders, and its reward appears
}

export async function init(container) {
  const q = (s) => container.querySelector(s);
  els = {
    list: q('.js-orders'),
    empty: q('.js-orders-empty'),
    summary: q('.js-summary'),
    tabs: q('.js-order-tabs'),
    rewards: q('.js-rewards'),
  };
  tab = null;
  orders = [];
  // a new visitor has nothing to wait for: the empty plate stands there at once, and the answer of the backend follows
  let fresh = false;
  try {
    fresh = !currentUser() && !localStorage.getItem('bb:hasOrders') && !localStorage.getItem('bb:orders');
  } catch {
    /* wait for the answer */
  }
  if (fresh) {
    paintRewards(rewardsHTML([]));
    paint(false);
    load(false);
  } else await load(false);
  if (!els.list) return {};
  const onClick = (e) => {
    const b = e.target.closest('.js-reorder'),
      t = e.target.closest('[data-tab]'),
      c = e.target.closest('.js-copy');
    if (t) {
      tab = t.dataset.tab;
      paint(true);
    }
    if (c) copyCode(c);
    if (b) {
      const { first, gone } = reorder(orders.find((x) => x.id === b.closest('.order-card').dataset.id));
      if (first) openBag(first);
      if (gone.length) tell(`${gone.join(', ')} ${gone.length === 1 ? 'is' : 'are'} not available right now.`);
    }
  };
  const onChange = () => load(true);
  let ticks = 0;
  container.addEventListener('click', onClick);
  for (const ev of ['orders:change', 'auth:change', 'coupons:change']) document.addEventListener(ev, onChange);
  timer = setInterval(() => {
    refresh();
    if (++ticks % 12 === 0 && !document.hidden && filtered().now.some((o) => !o.old)) load();
  }, 1000);
  void sig;
  cleanup = [
    () => container.removeEventListener('click', onClick),
    () =>
      ['orders:change', 'auth:change', 'coupons:change'].forEach((ev) => document.removeEventListener(ev, onChange)),
    () => clearInterval(timer),
  ];
  let hero;
  ctx = gsap.context(() => {
    hero = textTimeline(q('.orders-hero'));
    scrollText(container, { skip: [q('.orders-hero')] });
  }, container);
  const intro = gsap.timeline({ paused: true }).add(hero.play(), 0);
  if (orders.length)
    intro.fromTo(
      els.list.children,
      { y: 40, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out' },
      0.3,
    );
  return { intro };
}
export function destroy() {
  cleanup.forEach((f) => f());
  cleanup = [];
  ctx?.revert();
  ctx = null;
  els = {};
}
export const debug = {
  get orders() {
    return orders;
  },
  load,
};
