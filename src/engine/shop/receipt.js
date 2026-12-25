/* Receipt printer: once an order is placed (see bag.js), a thermal printer prints its receipt —
   every item and quantity, the game code discount, taxes, total, and a QR code to track it. */
import { icon } from '@/engine/core/icon';
import qrcode from '@/engine/vendor/qrcode';
import { item } from '@/data/menu';
import { SHOP } from '@/data/config';
import { CAT, allergenName } from '@/data/catalog';
import { gsap } from '@/engine/core/gsap';

const $ = (s, r = document) => r.querySelector(s);
const money = (n) => n.toFixed(2);
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;');
const pad = (n, l = 2) => String(n).padStart(l, '0');

/* ---------- printable parts ---------- */
const rule = () => '<div class="my-3 border-t-2 border-dashed border-[#2b2724]/45"></div>';
const line = (q, label, amount, cls = '') =>
  `<div class="flex items-baseline gap-2 ${cls}"><span class="w-7 shrink-0">${q}</span><span class="uppercase">${label}</span><span class="mx-1 flex-1 translate-y-[-3px] border-b-2 border-dotted border-[#2b2724]/35"></span><span class="tabular-nums">${amount}</span></div>`;
const kv = (k, v, cls = '') =>
  `<div class="flex justify-between gap-3 ${cls}"><span>${k}</span><span class="tabular-nums">${v}</span></div>`;

function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" class="size-[112px]" shape-rendering="crispEdges" role="img" aria-label="QR code to track order"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fbf8f1"/><path d="${d}" fill="#211e1b"/></svg>`;
}

function barcodeSvg(seed) {
  // decorative Code-128-style bars, deterministic from the order number
  let x = 0,
    bars = '',
    s = [...seed].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  while (x < 300) {
    const w = 1 + Math.floor(rnd() * 3.2),
      gap = 1 + Math.floor(rnd() * 2.4);
    bars += `<rect x="${x}" width="${w}" height="54" />`;
    x += w + gap;
  }
  return `<svg viewBox="0 0 ${x} 54" preserveAspectRatio="none" class="h-[54px] w-full" fill="#211e1b" aria-hidden="true">${bars}</svg>`;
}

const STAMP = `
<svg class="stamp pointer-events-none absolute right-2 z-[2] w-[150px] opacity-0" viewBox="0 0 180 84" role="img" aria-label="Paid">
  <defs>
    <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9" result="g"/>
      <feComponentTransfer in="g" result="holes"><feFuncA type="discrete" tableValues="1 1 1 0 1 1 0 1"/></feComponentTransfer>
      <feComposite in="d" in2="holes" operator="in"/>
    </filter>
  </defs>
  <g filter="url(#ink)" fill="none" stroke="#c8231b">
    <rect x="5" y="5" width="170" height="74" rx="12" stroke-width="5"/>
    <rect x="13" y="13" width="154" height="58" rx="7" stroke-width="2"/>
    <text x="90" y="61" text-anchor="middle" font-family="Bowlby One SC, Impact, sans-serif" font-size="46" fill="#c8231b" stroke="none" letter-spacing="3">PAID</text>
  </g>
</svg>`;

function receiptHTML(o) {
  const now = new Date(o.placedAt);
  const order = o.id,
    T = o.totals;
  const token = pad(1 + (parseInt(order.replace(/\D/g, ''), 10) % 60));
  const date = `${pad(now.getMonth() + 1)}/${pad(now.getDate())}/${now.getFullYear()}`;
  let h = now.getHours();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const time = `${pad(h)}:${pad(now.getMinutes())} ${ap}`;
  const ref = Array.from({ length: 3 }, () => pad(Math.floor(Math.random() * 10000), 4)).join(' ');
  const track = new URL(`/track?order=${order}${o.key ? `&k=${o.key}` : ''}`, location.origin).href; // the key opens the order on another phone too
  const how =
    o.type === 'pickup'
      ? `PICKUP · ${o.pickup.at ? new Date(o.pickup.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'ASAP'}`
      : o.type === 'dinein'
        ? `DINE-IN · TABLE ${o.table}`
        : `DELIVERY · ${(o.customer.area || '').split(',')[0].toUpperCase()}`;
  return `
    <div class="text-center">
      <div class="font-logo text-[34px] leading-none text-[#211e1b]">${esc(CAT.shop.brand)}</div>
      <div class="mt-2 tracking-[.12em] uppercase">Smash burgers · built in layers</div>
      <div class="uppercase">${SHOP.street} · ${SHOP.city} ${SHOP.pin}</div>
    </div>
    ${rule()}
    ${kv(date, time)}
    ${kv(`ORDER #${order}`, `TOKEN ${token}`)}
    ${kv(esc(how), `FOR: ${esc(o.customer.name.split(' ')[0].toUpperCase())}`)}
    ${rule()}
    ${o.items.map((l) => line(`${l.qty}x`, esc(l.name), money(l.amount), 'font-bold') + [...(l.custom ? l.custom.notes.map((n) => line('', esc(n), 'INCL.', 'text-[11.5px] opacity-80')) : item(l.id).extras.map((n) => line('', item(l.id).incl ? n : `+ ${n}`, item(l.id).incl ? 'INCL.' : 'FREE', 'text-[11.5px] opacity-80'))), ...(l.options || []).map((x) => line('', `+ ${esc(x.name)}`, x.price ? 'INCL.' : 'FREE', 'text-[11.5px] opacity-80')), l.note ? `<div class="pl-9 text-[11.5px] leading-snug opacity-80">“${esc(l.note)}”</div>` : ''].join('')).join('')}
    ${line('1x', 'Good mood', icon('check', 'size-4'))}
    <div class="strike relative">${line('0x', 'Shortcuts', '—', 'text-[#c8231b]')}<i class="strike-line absolute top-[52%] left-0 h-[2px] w-[78%] origin-left bg-[#c8231b]"></i></div>
    ${rule()}
    <div class="relative">
      ${kv('SUBTOTAL', money(T.subtotal))}
      ${T.discount ? kv(`CODE ${T.promo.code}`, '-' + money(T.discount)) : ''}
      ${kv((T.taxLabel || 'Sales tax').toUpperCase(), money(T.tax))}
      ${o.type === 'delivery' ? kv('DELIVERY', T.delivery ? money(T.delivery) : 'FREE') : ''}
      ${T.tip ? kv('RIDER TIP', money(T.tip)) : ''}
      ${STAMP.replace('absolute right-2', 'absolute right-0 top-[-6px]')}
    </div>
    <div class="my-3 border-t-[3px] border-double border-[#2b2724]/70 pt-0"></div>
    <div class="flex items-end justify-between"><span class="text-[15px] font-bold">TOTAL</span><span class="text-[22px] leading-none font-bold tabular-nums">${esc(CAT.shop.currency)}${money(T.total)}</span></div>
    <div class="mt-2 flex justify-between text-[11.5px] uppercase opacity-85"><span>Paid · Card</span><span>Ref ${ref}</span></div>
    ${o.note || o.allergies?.length || o.allergyNote ? `${rule()}${o.allergies?.length || o.allergyNote ? `<div class="font-bold uppercase">Allergy: ${esc([...(o.allergies || []).map(allergenName), o.allergyNote].filter(Boolean).join(', '))}</div>` : ''}${o.note ? `<div>Note: ${esc(o.note)}</div>` : ''}` : ''}
    ${rule()}
    <div class="flex flex-col items-center gap-2 text-center">
      ${qrSvg(track)}
      <div class="tracking-[.12em] uppercase">Scan to track your order</div>
      <div class="text-[11px] opacity-70">${location.host || 'bunbite'}/track · ${order}</div>
    </div>
    ${rule()}
    ${barcodeSvg(order)}
    <div class="mt-1 text-center text-[11px] tracking-[.3em]">${order.replace('-', '')}${token}</div>
    <div class="mt-5 text-center tracking-[.14em] uppercase">Thank you · come hungry</div>
    <div class="mt-1 text-center text-[11px] opacity-70">Have a brighter day.</div>`;
}

/* ---------- fit: printer + full receipt always inside the viewport ---------- */
function fit() {
  const r = root();
  const stage = r.querySelector('.printer-stage');
  stage.style.transform = '';
  stage.style.marginBottom = '';
  const top = parseFloat(getComputedStyle(stage.parentElement).paddingTop) || 16;
  const hint = r.querySelector('.js-reward-hint'),
    actions = r.querySelector('.order-actions').offsetHeight + 24 + (hint && !hint.hidden ? hint.offsetHeight + 12 : 0);
  const h = stage.offsetHeight;
  const avail = innerHeight - top - actions - 8;
  const s = Math.min(1, avail / h);
  stage.style.transform = s < 1 ? `scale(${s})` : '';
  stage.style.marginBottom = s < 1 ? `${-(h * (1 - s))}px` : '';
}
addEventListener('resize', () => {
  if (!root().classList.contains('hidden')) fit();
});

/* ---------- popup ---------- */
let tl = null,
  lenisRef = null,
  lastFocus = null;
const root = () => $('#order');

export function setupReceipt(lenis) {
  lenisRef = lenis;
  const r = root();
  r.querySelector('.order-backdrop').addEventListener('click', close);
  r.querySelector('.order-close').addEventListener('click', close);
  r.querySelector('.order-done').addEventListener('click', close);
  r.querySelector('.order-more').addEventListener('click', () => close());
  r.querySelector('.order-list').addEventListener('click', () => close());
  r.querySelector('.order-track').addEventListener('click', () => close()); // the link itself opens the tracking page
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !r.classList.contains('hidden')) close();
  });
}

/** print the receipt for a placed order */
export function printReceipt(order) {
  const r = root();
  lastFocus = document.activeElement;
  r.querySelector('.receipt-body').innerHTML = receiptHTML(order);
  {
    const reward = CAT.loyalty.on && r.querySelector('.js-reward-hint');
    if (reward)
      reward.textContent = `Your first order earns a reward: ${CAT.loyalty.type === 'amount' ? `${CAT.shop.currency}${CAT.loyalty.value}` : `${CAT.loyalty.value}%`} off the next one, as soon as this one ${order.type === 'delivery' ? 'arrives' : 'is with you'}.`;
    if (reward) reward.hidden = !!localStorage.getItem('bb:rewarded');
  }
  r.querySelector('.order-track').setAttribute('href', `/track?order=${encodeURIComponent(order.id)}`);
  r.classList.remove('hidden');
  r.querySelector('.order-scroll').scrollTop = 0;
  fit();
  lenisRef?.stop();
  document.documentElement.style.overflow = 'hidden';
  r.querySelector('.order-close').focus({ preventScroll: true });

  const receipt = r.querySelector('.receipt-swing');
  const led = r.querySelector('.printer-led');
  const stamp = r.querySelector('.stamp');
  const strike = r.querySelector('.strike-line');
  const actions = r.querySelector('.order-actions');
  const h = receipt.offsetHeight;
  const printTime = gsap.utils.clamp(2.2, 3.4, h / 280);
  const STEPS = 28;

  tl?.kill();
  tl = gsap.timeline();
  tl.set(receipt, { yPercent: -101, x: 0, rotation: 0 })
    .set([stamp], { autoAlpha: 0 })
    .set(strike, { scaleX: 0 })
    .set(actions, { autoAlpha: 0, y: 14 })
    .fromTo(r.querySelector('.order-backdrop'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' })
    .fromTo(
      r.querySelector('.printer'),
      { y: -90, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' },
      0.05,
    )
    .fromTo(
      r.querySelector('.order-close'),
      { autoAlpha: 0, scale: 0.6 },
      { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' },
      0.2,
    )
    .add('print', 0.55)
    .to(led, { opacity: 0.2, duration: 0.12, repeat: Math.round(printTime / 0.24), yoyo: true, ease: 'none' }, 'print');
  // the feed: short pulls with a hint of stutter, like a thermal head stepping line by line
  for (let k = 1; k <= STEPS; k++) {
    tl.to(
      receipt,
      { yPercent: -101 + (101 * k) / STEPS, duration: printTime / STEPS, ease: 'power1.out' },
      k === 1 ? 'print' : '>',
    );
  }
  tl.fromTo(
    receipt,
    { x: -0.6 },
    { x: 0.6, duration: 0.05, repeat: Math.round(printTime / 0.05), yoyo: true, ease: 'none', immediateRender: false },
    'print',
  )
    // paper settles with a little swing
    .fromTo(receipt, { rotation: 1.6 }, { rotation: 0, x: 0, duration: 1.4, ease: 'elastic.out(1, 0.35)' })
    // shortcuts get struck out, then the PAID stamp slams down
    .to(strike, { scaleX: 1, duration: 0.45, ease: 'power3.inOut' }, '<0.05')
    .fromTo(
      stamp,
      { autoAlpha: 0, scale: 2.4, rotation: -32 },
      { autoAlpha: 0.95, scale: 1, rotation: -12, duration: 0.32, ease: 'power4.in' },
      '<0.2',
    )
    .to(receipt, { y: 4, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.inOut' })
    .to(actions, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '<0.1');
}

export function close() {
  const r = root();
  if (r.classList.contains('hidden')) return;
  tl?.kill();
  gsap
    .timeline({
      onComplete: () => {
        r.classList.add('hidden');
        document.documentElement.style.overflow = '';
        lenisRef?.start();
        lastFocus?.focus?.({ preventScroll: true });
      },
    })
    .to(r.querySelector('.receipt-swing'), { y: 60, autoAlpha: 0, duration: 0.35, ease: 'power2.in' })
    .to(
      [r.querySelector('.printer'), r.querySelector('.order-actions'), r.querySelector('.order-close')],
      { y: -40, autoAlpha: 0, duration: 0.3, ease: 'power2.in' },
      0.05,
    )
    .to(r.querySelector('.order-backdrop'), { autoAlpha: 0, duration: 0.3 }, 0.15)
    .set(r.querySelector('.receipt-swing'), { y: 0, autoAlpha: 1 });
}
