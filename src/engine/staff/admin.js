/* The restaurant panel (/admin): orders, menu, options, offers, riders, customers, website and settings.
   Every request carries the key; the server checks it (src/backend/handle.js). In demo mode no key is needed and everything stays in this browser. */
import { $, $$, esc, icon, toast, clock, day, ago, ding } from '@/engine/staff/panel';
import { GET, POST, DEMO, freshCatalog, takeCatalog } from '@/services/api';
import { CAT, DEFAULTS, allergenName } from '@/data/catalog';
import { money, CURRENCY } from '@/data/menu';
import { flowOf, orderState, isOver, nextOf } from '@/data/order-state';
import { TYPES } from '@/data/price';
import { SIZES_B } from '@/data/kit';
import TEXTS from '@/data/texts.json';

const app = $('#app'),
  KEY = 'bb:admin';
let key = sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || '',
  view = location.hash.slice(1) || 'orders',
  orders = [],
  riders = [],
  messages = 0,
  timer = 0,
  known = null,
  days = '2',
  find = '';
const h = () => ({ 'x-admin-key': key }),
  get = (p, q) => GET(`admin/${p}`, q, h()),
  post = (p, b) => POST(`admin/${p}`, b, h());
const NAV = [
  ['orders', 'Orders', 'receipt_long'],
  ['history', 'Order history', 'history'],
  ['products', 'Menu items', 'restaurant'],
  ['categories', 'Categories', 'category'],
  ['ingredients', 'Burger ingredients', 'lunch_dining'],
  ['options', 'Sizes & add-ons', 'tune'],
  ['allergens', 'Allergens', 'warning'],
  ['offers', 'Offers & rewards', 'sell'],
  ['riders', 'Riders', 'two_wheeler'],
  ['customers', 'Customers', 'group'],
  ['messages', 'Messages', 'mail'],
  ['website', 'Website texts', 'edit_note'],
  ['settings', 'Settings', 'settings'],
];
const cats = () => {
  const top = CAT.categories.filter((c) => !c.parent);
  return top.flatMap((c) => [c, ...CAT.categories.filter((x) => x.parent === c.id)]);
};
const STATES = [
  ['on', 'On the menu'],
  ['out', 'Sold out'],
  ['off', 'Hidden'],
];
const select = (name, list, v, attr = '') =>
  `<select name="${name}" ${attr}>${list.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const f = (label, inner, small = '', cls = '') =>
  `<label class="f ${cls}"><span>${label}</span>${inner}${small ? `<small>${small}</small>` : ''}</label>`;
const inp = (name, v, type = 'text', attr = '') =>
    `<input type="${type}" name="${name}" value="${esc(v ?? '')}" ${attr}>`,
  num = (name, v, attr = '') => inp(name, v, 'number', `min="0" step="0.01" ${attr}`);
const check = (name, on, label) =>
  `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}>${label}</label>`;
const pic = (src) => (src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<span class="noimg"></span>');
const head = (t, text = '', right = '') =>
  `<div class="head row between"><div><h1>${t}</h1>${text ? `<p class="soft">${text}</p>` : ''}</div><div class="row">${right}</div></div>`;

/* ------------------------------------------------------------------ key */
function lock(msg = '') {
  clearInterval(timer);
  app.innerHTML = `<div class="lock"><form class="card"><h1>Restaurant panel</h1><p class="soft">Enter the panel key. It is the value of ADMIN_KEY on the server.</p>${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ''}${f('Key', inp('key', '', 'password', 'autocomplete="current-password" required'))}${check('keep', false, 'Remember it on this computer')}<button class="btn main">Open the panel</button></form></div>`;
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    key = e.target.key.value.trim();
    const keep = e.target.keep.checked;
    try {
      await get('catalog');
      (keep ? localStorage : sessionStorage).setItem(KEY, key);
      start();
    } catch (x) {
      lock(x.message);
    }
  });
}
/** run something that saves; says what went wrong */
async function save(fn, done = 'Saved') {
  try {
    const r = await fn();
    if (r?.patch) takeCatalog(r.patch);
    if (done) toast(done);
    return r || true;
  } catch (e) {
    if (e.status === 401) {
      lock(e.message);
      return null;
    }
    toast(e.message, true);
    return null;
  }
}
const saveCat = (section, value, id, more = {}, done) =>
  save(() => post('catalog', { section, id, value, ...more }), done);

/* ------------------------------------------------------------------ shell */
function shell() {
  app.innerHTML = `<div class="shell"><nav class="side" aria-label="Panel"><span class="logo">${esc(CAT.shop.brand)}</span>${NAV.map(([id, l, i]) => `<button data-view="${id}">${icon(i)}${l}<span class="n" data-n="${id}" hidden></span></button>`).join('')}<div class="end"><a href="/" target="_blank" rel="noopener">${icon('arrow_outward')}Open the website</a>${DEMO ? '' : `<button class="js-out">${icon('lock')}Lock the panel</button>`}</div></nav><main class="page"></main></div>`;
}
const main = () => $('.page');
/* icons that are chosen while the page runs: ms: 'history' ms: 'category' ms: 'lunch_dining' ms: 'tune' ms: 'warning' ms: 'sell' ms: 'two_wheeler' ms: 'group' ms: 'mail' ms: 'edit_note' ms: 'settings' ms: 'receipt_long' ms: 'restaurant' ms: 'storefront' ms: 'table_restaurant' */
async function show(id = view) {
  view = NAV.some(([x]) => x === id) ? id : 'orders';
  history.replaceState(null, '', `#${view}`);
  $('.side')?.classList.remove('open');
  $$('[data-view]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.view === view)));
  badge();
  try {
    await VIEWS[view]();
  } catch (e) {
    if (e.status === 401) return lock(e.message);
    main().innerHTML = `<p class="err">${esc(e.message)}</p>`;
  }
  main().insertAdjacentHTML(
    'afterbegin',
    `<button class="btn menu-btn" style="margin-bottom:12px">${icon('menu')}Menu</button>${DEMO ? '<p class="local"><b>Demo.</b> Orders and changes stay in this browser. Nobody else sees them.</p>' : ''}`,
  );
}
function badge() {
  const n = orders.filter((o) => orderState(o).status === 'confirmed').length,
    set = (id, v) => {
      const b = $(`[data-n=${id}]`);
      if (b) {
        b.hidden = !v;
        b.textContent = v;
      }
    };
  set('orders', n);
  set('messages', messages);
}

/* ------------------------------------------------------------------ orders */
const ICON = { delivery: 'two_wheeler', pickup: 'storefront', dinein: 'table_restaurant' },
  PILL = {
    confirmed: 'red',
    preparing: 'mus',
    out: 'blue',
    ready: 'blue',
    delivered: 'grn',
    collected: 'grn',
    served: 'grn',
    cancelled: '',
  };
const itemHTML = (l) => {
  const c = l.custom,
    more = [
      ...(c
        ? [
            SIZES_B.find((s) => s.id === c.size)?.name,
            ...c.notes.filter((n) => n !== SIZES_B.find((s) => s.id === c.size)?.name),
          ]
        : []),
      ...(l.options || []).map((o) => `+ ${o.name}`),
    ].filter(Boolean);
  return `<li><div class="row between"><span class="grow"><b>${l.qty}× ${esc(l.name)}</b></span><span>${money(l.amount)}</span></div>${more.length ? `<small>${esc(more.join(' · '))}</small>` : ''}${l.note ? `<p class="said" style="margin-top:6px"><b>Note:</b> ${esc(l.note)}</p>` : ''}</li>`;
};
function orderHTML(o, full) {
  const st = orderState(o),
    next = st.over ? null : nextOf(o, st.status),
    t = o.totals,
    a = [...(o.allergies || []).map(allergenName)],
    tip = t.tip || 0;
  const place =
    o.type === 'pickup'
      ? `<dt>Pickup</dt><dd>${esc(o.pickup.name)}, ${o.pickup.at ? `<b>${clock(o.pickup.at)}</b>` : 'as soon as possible'}</dd>`
      : o.type === 'dinein'
        ? `<dt>Table</dt><dd><b>${esc(o.table)}</b></dd>`
        : `<dt>Address</dt><dd>${esc(o.customer.address)}, ${esc(o.customer.area)}${o.customer.instructions ? `<br>${esc(o.customer.instructions)}` : ''}</dd>`;
  return `<article class="card order" data-id="${esc(o.id)}" data-new="${st.status === 'confirmed'}"><header><div><p class="no">${esc(o.id)}</p><small>${day(o.placedAt)}, ${clock(o.placedAt)} · ${ago(o.placedAt)}</small></div><div style="text-align:right"><span class="pill ${PILL[st.status]}">${esc(st.label)}</span><p style="margin-top:6px"><b>${icon(ICON[o.type] || ICON.delivery)} ${TYPES[o.type] || 'Delivery'}</b></p></div></header>
    <div class="body">
      ${a.length || o.allergyNote ? `<div class="alarm" role="alert"><b>${icon('warning-fill')} Allergy: ${esc(a.join(', ') || 'see the note')}</b>${o.allergyNote ? `“${esc(o.allergyNote)}”` : ''}${o.clashes?.length ? `<br>${o.clashes.map(esc).join('<br>')}` : ''}</div>` : ''}
      <ul>${o.items.map(itemHTML).join('')}</ul>${o.note ? `<p class="said"><b>Note for the restaurant:</b> ${esc(o.note)}</p>` : ''}
      <dl class="facts"><dt>Customer</dt><dd>${esc(o.customer.name)}${o.customer.phone ? ` · <a href="tel:${esc(o.customer.phone.replace(/[^\d+]/g, ''))}">${esc(o.customer.phone)}</a>` : ''}</dd>${place}<dt>Total</dt><dd><b>${money(o.total)}</b>${t.discount ? ` · coupon ${esc(t.promo.code)} −${money(t.discount)}` : ''}${tip ? ` · tip ${money(tip)}` : ''}</dd><dt>Payment</dt><dd>${select(
        'pay',
        [
          ['paid', 'Paid (demo card)'],
          ['unpaid', 'Not paid'],
          ['to refund', 'To refund'],
          ['refunded', 'Refunded'],
        ],
        o.payment?.status,
        `data-pay aria-label="Payment of ${esc(o.id)}" style="width:auto;min-height:36px;padding:3px 30px 3px 9px"`,
      )}</dd>
        ${o.type === 'delivery' ? `<dt>Rider</dt><dd>${st.over ? esc(o.rider?.name || 'None') : select('rider', [...(o.rider ? [] : [['', 'Choose a rider']]), ...riders.filter((r) => r.on || r.id === o.rider?.id).map((r) => [r.id, r.name])], o.rider?.id, `data-rider aria-label="Rider of ${esc(o.id)}" style="width:auto;min-height:36px;padding:3px 30px 3px 9px"`)} <button class="btn small" data-chat>Chat</button></dd>` : ''}</dl><div class="js-chat"></div>
      ${full || st.over ? '' : o.auto ? '<small>This order moves by itself (demo). As soon as you press a button here, you are in charge.</small>' : ''}</div>
    ${st.over && !full ? '' : `<footer>${next ? `<button class="btn main" data-next="${next.key}">${esc({ preparing: 'Start cooking', out: 'Hand to the rider', ready: 'Ready for pickup', delivered: 'Delivered', collected: 'Picked up', served: 'Served' }[next.key])}</button>` : ''}${st.over ? '' : '<button class="btn bad" data-cancel>Cancel</button>'}<button class="btn icon" data-print aria-label="Print ${esc(o.id)}">${icon('print')}</button></footer>`}</article>`;
}
let sig = '',
  type = 'all';
async function loadOrders() {
  const [o, r] = await Promise.all([
    get('orders', { days: view === 'history' ? days : '2' }),
    riders.length ? null : get('riders'),
  ]);
  orders = o.orders;
  if (r) riders = r.riders;
  const ids = new Set(orders.map((x) => x.id));
  if (known && orders.some((x) => !known.has(x.id) && Date.now() - x.placedAt < 6e5)) {
    ding();
    toast('A new order came in');
  }
  known = new Set([...(known || []), ...ids]);
  badge();
  return o;
}
const VIEWS = {
  async orders(quiet) {
    await loadOrders();
    if (view !== 'orders') return;
    const live = orders.filter((o) => !isOver(orderState(o).status)),
      list = live.filter((o) => type === 'all' || o.type === type).sort((a, b) => a.placedAt - b.placedAt),
      s = JSON.stringify([
        type,
        live.map((o) => [
          o.id,
          orderState(o).status,
          o.total,
          o.rider?.id,
          o.payment,
          Math.floor((Date.now() - o.placedAt) / 60000),
        ]),
      ]);
    if (
      quiet &&
      (s === sig ||
        $('.js-chat:not(:empty)') ||
        (main().contains(document.activeElement) && document.activeElement.matches('select')))
    )
      return;
    sig = s;
    main().innerHTML =
      head('Orders', 'New orders appear here by themselves, the oldest first.') +
      `<div class="tabs">${[['all', 'All'], ...Object.entries(TYPES)].map(([k, l]) => `<button class="tag" data-type="${k}" aria-pressed="${type === k}">${l} (${k === 'all' ? live.length : live.filter((o) => o.type === k).length})</button>`).join('')}</div>${list.length ? `<div class="board">${list.map((o) => orderHTML(o)).join('')}</div>` : '<p class="empty"><b>No open orders</b>Finished orders are under Order history.</p>'}`;
    if (quiet)
      main().insertAdjacentHTML(
        'afterbegin',
        `<button class="btn menu-btn" style="margin-bottom:12px">${icon('menu')}Menu</button>`,
      );
  },
  async history() {
    const r = await loadOrders(),
      done = orders.filter(
        (o) =>
          isOver(orderState(o).status) &&
          (!find || `${o.id} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(find.toLowerCase())),
      ),
      sum = done.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.total, 0);
    main().innerHTML =
      head(
        'Order history',
        `${done.length} finished ${done.length === 1 ? 'order' : 'orders'}, ${money(sum)} together.${r.more && days === 'all' ? ' The newest 400 are shown.' : ''}`,
      ) +
      `<div class="row" style="margin-bottom:16px"><input type="search" class="js-find" placeholder="Order number, name or phone" aria-label="Find an order" value="${esc(find)}" style="max-width:320px">${select(
        'days',
        [
          ['1', 'Today'],
          ['2', 'Last 2 days'],
          ['7', 'Last 7 days'],
          ['30', 'Last 30 days'],
          ['all', 'Everything'],
        ],
        days,
        'class="js-days" aria-label="Period" style="width:auto"',
      )}</div>${done.length ? `<div class="board">${done.map((o) => orderHTML(o, true)).join('')}</div>` : '<p class="empty"><b>Nothing here</b>Try a longer period.</p>'}`;
  },

  /* ---------------------------------------------------------------- menu items */
  products() {
    const all = Object.values(CAT.products),
      show = (p) => !find || p.name.toLowerCase().includes(find.toLowerCase());
    main().innerHTML =
      head(
        'Menu items',
        'Change prices, pictures and texts, or mark something as sold out. The website follows within a minute.',
        `<button class="btn main" data-new="product">${icon('add')}New item</button><button class="btn" data-new="burger">${icon('add')}New burger</button>`,
      ) +
      `<input type="search" class="js-find" placeholder="Find an item" aria-label="Find an item" value="${esc(find)}" style="max-width:320px;margin-bottom:18px">` +
      cats()
        .map((c) => {
          const l = all.filter((p) => p.cat === c.id && show(p));
          return l.length
            ? `<h2 class="group-h">${c.parent ? `${esc(CAT.categories.find((x) => x.id === c.parent)?.name)} / ` : ''}${esc(c.name)}${c.on ? '' : ' <span class="pill">Hidden</span>'}</h2><ul class="list">${l.map((p) => `<li data-pid="${esc(p.id)}">${pic(p.img)}<div class="grow"><b>${esc(p.name)}</b><small>${esc(p.desc || '')}</small></div>${p.contains === undefined || p.kind === 'burger' ? '' : p.contains.length ? '' : ''}<span class="price">${p.variants?.length ? `${money(Math.min(...p.variants.map((v) => v.price)))}+` : money(p.price)}</span>${select('state', STATES, p.state, `data-state aria-label="${esc(p.name)}: on the menu"`)}<button class="btn small" data-edit-p>Edit</button></li>`).join('')}</ul>`
            : '';
        })
        .join('');
  },

  /* ---------------------------------------------------------------- categories */
  categories() {
    main().innerHTML =
      head(
        'Categories',
        'The order here is the order on the menu page. A subcategory shows inside its main category.',
        `<button class="btn main" data-new="category">${icon('add')}New category</button>`,
      ) +
      `<ul class="list">${cats()
        .map(
          (c) =>
            `<li data-cat="${esc(c.id)}" style="${c.parent ? 'padding-left:44px' : ''}"><div class="grow"><b>${esc(c.name)}</b><small>${c.fixed ? 'Has its own 3D section on the website' : `${Object.values(CAT.products).filter((p) => p.cat === c.id && p.state !== 'off').length} items${c.note ? `, “${esc(c.note)}”` : ''}`}</small></div><label class="check"><input type="checkbox" data-on ${c.on ? 'checked' : ''}>Show</label><button class="btn icon small" data-up aria-label="Move ${esc(c.name)} up">${icon('arrow_upward')}</button><button class="btn icon small" data-down aria-label="Move ${esc(c.name)} down">${icon('arrow_downward')}</button><button class="btn small" data-edit-c>Edit</button></li>`,
        )
        .join('')}</ul>`;
  },

  /* ---------------------------------------------------------------- ingredients of the burger builder */
  ingredients() {
    const G = [
      ['bun', 'Buns'],
      ['veg', 'Veggies'],
      ['sauce', 'Sauces'],
      ['main', 'Proteins'],
      ['cheese', 'Cheese'],
    ];
    main().innerHTML =
      head(
        'Burger ingredients',
        'What customers can choose on the customize page. A new ingredient borrows the 3D model of one that is already there.',
        `<button class="btn main" data-new="ingredient">${icon('add')}New ingredient</button>`,
      ) +
      G.map(
        ([k, l]) =>
          `<h2 class="group-h">${l}</h2><ul class="list">${Object.values(CAT.ingredients)
            .filter((x) => x.cat === k)
            .map(
              (x) =>
                `<li data-iid="${esc(x.id)}"><div class="grow"><b>${esc(x.name)}</b><small>${esc(x.note || '')}${x.contains?.length ? ` · contains ${esc(x.contains.map(allergenName).join(', ').toLowerCase())}` : ''}</small></div><span class="price">${money(x.price)}</span>${select('state', STATES, x.state, `data-state-i aria-label="${esc(x.name)}: available"`)}<button class="btn small" data-edit-i>Edit</button></li>`,
            )
            .join('')}</ul>`,
      ).join('');
  },

  /* ---------------------------------------------------------------- sizes, option groups */
  options() {
    const target = (g) =>
      g.for.map((x) => CAT.categories.find((c) => c.id === x)?.name || CAT.products[x]?.name || x).join(', ');
    main().innerHTML =
      head(
        'Sizes & add-ons',
        'Burger sizes, and the choices that go with other items: seasoning, dips, ice cream toppings.',
        `<button class="btn main" data-new="group">${icon('add')}New group</button>`,
      ) +
      `<h2 class="group-h">Burger sizes</h2><form class="card grid js-sizes-form"><div class="lines">${CAT.sizes.map((s) => `<div class="js-size" data-id="${esc(s.id)}"><input type="text" name="name" value="${esc(s.name)}" aria-label="Name of the size"><label class="row" style="flex-wrap:nowrap">+${esc(CURRENCY.sign)}<input type="number" name="price" min="0" step="0.01" value="${s.price}" aria-label="Extra price"></label><label class="check"><input type="checkbox" name="on" ${s.on !== false ? 'checked' : ''}>Show</label></div>`).join('')}</div><div class="row"><button class="btn dark">Save sizes</button><button type="button" class="btn js-add-size">${icon('add')}Add a size</button></div></form>
      <h2 class="group-h">Groups of add-ons</h2><ul class="list">${CAT.groups
        .map(
          (g) =>
            `<li data-gid="${esc(g.id)}"><div class="grow"><b>${esc(g.name)}${g.on ? '' : ' <span class="pill">Off</span>'}</b><small>With ${esc(target(g))}: ${esc(
              g.options
                .filter((o) => o.state !== 'off')
                .map((o) => o.name)
                .join(', '),
            )}</small></div><button class="btn small" data-edit-g>Edit</button></li>`,
        )
        .join('')}</ul>
      <h2 class="group-h">The bag suggests something from</h2><form class="card js-suggest grid"><p class="soft">One item of each category that is not in the bag yet.</p><div class="row">${CAT.categories
        .filter((c) => c.id !== 'burgers' && c.id !== 'kids')
        .map(
          (c) =>
            `<button type="button" class="tag" data-sug="${esc(c.id)}" aria-pressed="${CAT.suggest.includes(c.id)}">${esc(c.name)}</button>`,
        )
        .join('')}</div></form>`;
  },

  /* ---------------------------------------------------------------- allergens */
  allergens() {
    const a = CAT.allergens,
      rows = [
        ...Object.values(CAT.ingredients).map((x) => ({ ...x, s: 'ingredients' })),
        ...Object.values(CAT.products)
          .filter((p) => ['simple', 'sized'].includes(p.kind))
          .map((x) => ({ ...x, s: 'products' })),
      ].filter((x) => x.state !== 'off'),
      short = (l) => l.map(allergenName).join(', ') || '-';
    main().innerHTML =
      head(
        'Allergens',
        'Customers see this on every item, and a warning when something does not go with their allergies.',
      ) +
      `${a.checked ? '' : '<p class="err" style="margin-bottom:16px"><b>Check this list before you open.</b> It was filled in from the recipe names. Only your kitchen and your suppliers know what is really inside.</p>'}
      <form class="card grid js-alg">${check('on', a.on, 'Show allergens on the website')}${check('checked', a.checked, 'We checked every item against our recipes and suppliers')}${f('Note about the kitchen', `<textarea name="note" maxlength="400">${esc(a.note)}</textarea>`, 'Shown with every list. Do not promise that something is free of an allergen.')}${f('Allergens', `<textarea name="list" rows="6">${esc(a.list.map((x) => x.name).join('\n'))}</textarea>`, 'One per line. Remove or add lines as your country asks.')}<div><button class="btn dark">Save</button></div></form>
      <h2 class="group-h">What is in what</h2><div class="scroll"><table><thead><tr><th>Item</th><th>Contains</th><th>May contain</th><th></th></tr></thead><tbody>${rows.map((x) => `<tr data-${x.s === 'products' ? 'pid' : 'iid'}="${esc(x.id)}"><td><b>${esc(x.name)}</b></td><td>${esc(short(x.contains || []))}</td><td>${esc(short(x.may || []))}</td><td class="num"><button class="btn small" ${x.s === 'products' ? 'data-edit-p' : 'data-edit-i'}>Edit</button></td></tr>`).join('')}</tbody></table></div>`;
  },

  /* ---------------------------------------------------------------- offers and rewards */
  async offers() {
    const { coupons } = await get('coupons'),
      L = CAT.loyalty,
      offers = coupons.filter((c) => c.kind === 'offer'),
      rest = coupons.filter((c) => c.kind !== 'offer').slice(0, 60),
      worth = (c) => (c.type === 'amount' ? money(c.value) : `${c.value}%`);
    const typesHTML = (l) =>
      `<div class="row js-types">${Object.entries(TYPES)
        .map(
          ([k, n]) =>
            `<button type="button" class="tag" data-t="${k}" aria-pressed="${!l?.length || l.includes(k)}">${n}</button>`,
        )
        .join('')}</div>`;
    main().innerHTML =
      head('Offers & rewards', '', `<button class="btn main" data-new="offer">${icon('add')}New code</button>`) +
      `<h2 class="group-h">Reward after the first order</h2><form class="card grid js-loyal">${check('on', L.on, 'Give a coupon when a customer’s first order has arrived')}<div class="grid g4">${f('Discount', num('value', L.value))}${f(
        'Kind',
        select(
          'type',
          [
            ['percent', 'Percent'],
            ['amount', `Amount (${CURRENCY.sign})`],
          ],
          L.type,
        ),
      )}${f('Most it can take off', num('maxOff', L.maxOff), '0 = no limit')}${f('Smallest order', num('min', L.min))}${f('Valid for (days)', inp('days', L.days, 'number', 'min="1" max="730"'))}${f('Again after every', inp('every', L.every, 'number', 'min="0" max="100"'), 'orders. 0 = only the first')}${f('Name on the coupon', inp('title', L.title, 'text', 'maxlength="60"'), '', 'g-wide')}</div><div><span class="lbl">Works for</span>${typesHTML(L.types)}</div>${check('members', L.members, 'Only for customers with an account')}<div><button class="btn dark">Save the reward</button></div></form>
      <h2 class="group-h">Promo codes</h2>${offers.length ? `<ul class="list">${offers.map((c) => `<li data-code="${esc(c.code)}"><div class="grow"><b>${esc(c.code)}${c.on ? '' : ' <span class="pill">Off</span>'}${c.show ? ' <span class="pill grn">Shown to everybody</span>' : ''}</b><small>${esc(c.title)}: ${worth(c)} off${c.min ? `, from ${money(c.min)}` : ''}${c.expiresAt ? `, until ${day(c.expiresAt)}` : ''}. Used ${c.used}${c.limit ? ` of ${c.limit}` : ''} times.</small></div><button class="btn small" data-edit-o>Edit</button></li>`).join('')}</ul>` : '<p class="empty"><b>No promo codes yet</b>Make one for a flyer, a holiday or your regulars.</p>'}
      <h2 class="group-h">Given to customers</h2>${rest.length ? `<div class="scroll"><table><thead><tr><th>Code</th><th>From</th><th>Worth</th><th>Until</th><th>Used</th></tr></thead><tbody>${rest.map((c) => `<tr><td><b>${esc(c.code)}</b></td><td>${c.kind === 'game' ? 'Game' : 'Reward'}</td><td>${worth(c)}</td><td>${c.expiresAt ? day(c.expiresAt) : '-'}</td><td>${c.usedOn ? esc(c.usedOn) : 'Not yet'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Rewards and game codes show up here.</p>'}`;
    VIEWS.offers.list = offers;
  },

  /* ---------------------------------------------------------------- riders */
  async riders() {
    [{ riders }] = [await get('riders')];
    const r = await get('orders', { days: '30' }),
      tips = {};
    for (const o of r.orders)
      for (const t of o.tips || []) if (o.status !== 'cancelled') tips[t.rider] = (tips[t.rider] || 0) + t.amount;
    const link = (x) => `${location.origin}/rider#${x.id}.${x.key}`;
    main().innerHTML =
      head(
        'Riders',
        'Every rider gets a personal link to a page with their deliveries and the chat. Send it to that rider only.',
        `<button class="btn main" data-new="rider">${icon('add')}New rider</button>`,
      ) +
      `<ul class="list">${riders.map((x) => `<li data-rid="${esc(x.id)}"><div class="grow"><b>${esc(x.name)}${x.on ? '' : ' <span class="pill">Off duty</span>'}</b><small>${esc([x.vehicle, x.phone].filter(Boolean).join(' · '))} · tips in 30 days: ${money(tips[x.id] || 0)}</small></div>${x.key ? `<button class="btn small" data-copy="${esc(link(x))}">Copy link</button><a class="btn small" href="${esc(link(x))}" target="_blank" rel="noopener">Open</a>` : ''}<button class="btn small" data-link>${x.key ? 'New link' : 'Make a link'}</button><button class="btn small" data-edit-r>Edit</button></li>`).join('')}</ul><p class="soft" style="margin-top:12px">“New link” switches the old one off at once, for example when a phone is lost.</p>`;
  },

  /* ---------------------------------------------------------------- customers, messages */
  async customers() {
    const { customers } = await get('customers'),
      l = customers.filter(
        (c) => !find || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(find.toLowerCase()),
      );
    main().innerHTML =
      head(
        'Customers',
        `${customers.filter((c) => c.member).length} with an account, ${customers.filter((c) => !c.member).length} guests.`,
      ) +
      `<input type="search" class="js-find" placeholder="Name, email or phone" aria-label="Find a customer" value="${esc(find)}" style="max-width:320px;margin-bottom:16px">${l.length ? `<div class="scroll"><table><thead><tr><th>Name</th><th>Contact</th><th>Address</th><th>Allergies</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead><tbody>${l.map((c) => `<tr><td><b>${esc(c.name)}</b><br><small>${c.member ? 'Account' : 'Guest'}</small></td><td>${esc(c.email || '')}${c.email && c.phone ? '<br>' : ''}${esc(c.phone || '')}</td><td>${esc(c.address || '')}</td><td>${esc((c.allergies || []).map(allergenName).join(', '))}</td><td class="num">${c.orders}</td><td class="num">${money(c.spent)}</td><td>${c.last ? ago(c.last) : '-'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty"><b>Nobody yet</b></p>'}`;
  },
  async messages() {
    const r = await get('messages');
    messages = r.messages.length;
    badge();
    main().innerHTML =
      head('Messages', 'From the form on the contact page.') +
      (r.messages.length
        ? `<div class="board">${r.messages.map((m) => `<article class="card grid" data-key="${esc(m.key)}"><div class="row between"><b>${esc(m.name)}</b><small>${ago(m.at)}</small></div><p style="white-space:pre-wrap">${esc(m.text)}</p><small>${esc([m.topic, m.ticket].filter(Boolean).join(' · '))}</small><div class="row"><a class="btn small" href="mailto:${esc(m.email)}?subject=${encodeURIComponent(m.ticket)}">Answer</a>${m.phone ? `<a class="btn small" href="tel:${esc(m.phone)}">Call</a>` : ''}<button class="btn small bad" data-del-m>Delete</button></div></article>`).join('')}</div>`
        : '<p class="empty"><b>No messages</b></p>');
  },

  /* ---------------------------------------------------------------- texts and sections */
  website() {
    const pages = [...new Set(TEXTS.texts.map((t) => t.page))],
      now = VIEWS.website.page || pages[0],
      c = CAT.content;
    main().innerHTML =
      head(
        'Website texts',
        'Every headline and text of the pages, and the sections that can be hidden. Leave a field as it is to keep the original.',
      ) +
      `<div class="tabs">${pages.map((p) => `<button class="tag" data-tp="${esc(p)}" aria-pressed="${p === now}">${esc(p)}</button>`).join('')}</div><form class="card grid js-texts">${TEXTS.blocks
        .filter((b) => b.page === now)
        .map(
          (b) =>
            `<label class="check"><input type="checkbox" data-block="${esc(b.id)}" ${c.hidden.includes(b.id) ? '' : 'checked'}>Show the section “${esc(b.name)}”</label>`,
        )
        .join('')}${TEXTS.texts
        .filter((t) => t.page === now)
        .map((t) =>
          f(
            `${t.kind}${c.texts[t.key] ? ' <span class="pill grn">Changed</span>' : ''}`,
            `<textarea data-text="${esc(t.key)}" rows="${t.kind === 'Text' ? 3 : Math.max(1, t.text.split('\n').length)}" style="min-height:${t.kind === 'Text' ? 78 : 46}px" maxlength="600">${esc(c.texts[t.key] || t.text)}</textarea>`,
            c.texts[t.key] ? `Original: ${esc(t.text)}` : '',
          ),
        )
        .join('')}<div class="savebar"><button class="btn main">Save the texts</button></div></form>`;
  },

  /* ---------------------------------------------------------------- settings */
  settings() {
    const s = CAT.shop,
      o = CAT.ordering,
      D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      hour = (d) => s.hours.find((x) => x.days.includes(d)),
      card = (t, body, cls = '') => `<section class="card grid ${cls}"><h2>${t}</h2>${body}</section>`;
    main().innerHTML =
      head('Settings') +
      `<form class="grid js-settings">${card('Restaurant', `<div class="grid g2">${f('Brand name', inp('brand', s.brand, 'text', 'maxlength="40" required'), 'Replaces BUNBITE in the texts and the logo. The printed packaging in the 3D models keeps its print.')}${f('Name of this branch', inp('name', s.name, 'text', 'maxlength="60"'))}${f('Street and number', inp('street', s.street))}${f('Neighborhood', inp('area', s.area))}${f('City', inp('city', s.city))}${f('ZIP code', inp('pin', s.pin))}${f('Phone', inp('phone', s.phone, 'tel'))}${f('Email', inp('email', s.email, 'email'))}${f('Latitude', inp('lat', s.lat, 'number', 'step="any"'), 'For the map link')}${f('Longitude', inp('lng', s.lng, 'number', 'step="any"'))}</div>`)}
      ${card(
        'Opening hours',
        `<div class="lines">${[1, 2, 3, 4, 5, 6, 0]
          .map((d) => {
            const x = hour(d);
            return `<div class="js-day" data-d="${d}"><label class="check" style="width:92px"><input type="checkbox" name="open" ${x ? 'checked' : ''}>${D[d]}</label><input type="time" name="from" value="${x?.open || '11:00'}" aria-label="${D[d]}: opens"><span>to</span><input type="time" name="to" value="${x?.close || '23:00'}" aria-label="${D[d]}: closes"></div>`;
          })
          .join(
            '',
          )}</div>${f('Time zone', inp('timezone', s.timezone || 'America/New_York', 'text'), 'For example America/New_York or Asia/Kolkata')}${check('anytime', o.anytime, 'Take orders outside the opening hours too')}`,
      )}
      ${card('Money', `<div class="grid g3">${f('Currency sign', inp('currency', s.currency, 'text', 'maxlength="4"'), 'Changes the sign, not the prices')}${f('Sales tax (%)', num('tax', s.tax, 'max="40"'))}</div>`)}
      ${card('Delivery', `${check('d-on', o.delivery.on, 'Offer delivery')}<div class="grid g3">${f('Delivery fee', num('d-fee', o.delivery.fee))}${f('Free from', num('d-free', o.delivery.freeOver), '0 = never free, unless the fee is 0')}${f('Smallest order', num('d-min', o.delivery.min))}</div>${check('samples', o.samples !== false, 'Show the three sample addresses (Home, Office, Friend’s place). Switch this off when you open')}`)}
      ${card('Pickup', `${check('p-on', o.pickup.on, 'Offer pickup')}<div class="grid g3">${f('Ready after (minutes)', inp('prepMinutes', s.prepMinutes, 'number', 'min="1" max="180"'))}${f('First pickup time after (minutes)', inp('lead', o.lead, 'number', 'min="0" max="240"'))}${f('A pickup time every (minutes)', inp('step', o.step, 'number', 'min="5" max="60"'))}</div><span class="lbl">Pickup places</span><div class="lines js-locs">${o.locations.map((l) => locHTML(l)).join('')}</div><div><button type="button" class="btn small js-add-loc">${icon('add')}Add a place</button></div>`)}
      ${card('Dine-in', `${check('t-on', o.dinein.on, 'Offer dine-in')}<div class="grid g3">${f('Number of tables', inp('tables', o.dinein.tables, 'number', 'min="0" max="500"'), '0 = guests type any table number')}</div><p class="soft">A link for the card on a table: <b>/menu?table=7</b> chooses dine-in and table 7 by itself. Put it in a QR code.</p>`)}
      ${card('Rider tips and chat', `${check('tip-on', CAT.tips.on, 'Customers can tip the rider')}<div class="grid g3">${f('Suggested amounts', inp('tip-amounts', CAT.tips.amounts.join(', ')), 'With a comma between them')}${f('Highest tip', num('tip-max', CAT.tips.max))}</div>${check('chat-on', CAT.chat.on, 'Customers can write to their rider')}${f('Quick questions for customers', `<textarea name="quick">${esc(CAT.chat.quick.join('\n'))}</textarea>`, 'One per line')}${f('Quick answers for riders', `<textarea name="riderQuick">${esc(CAT.chat.riderQuick.join('\n'))}</textarea>`, 'One per line')}`)}
      ${card('Demo mode', `${check('auto', o.auto, 'New orders move by themselves')}<p class="soft">Good for showing the website: an order is delivered after two minutes, and the chat gives automatic answers. <b>Switch it off when you take real orders.</b> Payments are always a demo until a payment provider is connected.</p>`)}
      <div class="savebar"><button class="btn main">Save the settings</button></div></form>`;
  },
};
const locHTML = (l = {}) =>
  `<div class="js-loc" data-id="${esc(l.id || '')}"><input type="text" name="l-name" value="${esc(l.name || '')}" placeholder="Name" aria-label="Name of the place"><input type="text" name="l-address" value="${esc(l.address || '')}" placeholder="Address (empty = the restaurant’s)" aria-label="Address of the place"><button type="button" class="btn icon small js-del-line" aria-label="Remove this place">${icon('close')}</button></div>`;

/* ------------------------------------------------------------------ editors */
let edit = null;
function editor(title, body, onSave, { remove = null, reset = null } = {}) {
  edit?.remove();
  edit = document.createElement('div');
  edit.className = 'edit';
  const last = document.activeElement;
  edit.setAttribute('role', 'dialog');
  edit.setAttribute('aria-modal', 'true');
  edit.setAttribute('aria-label', title);
  edit.innerHTML = `<div class="back"></div><form novalidate><header><h2>${esc(title)}</h2><button type="button" class="btn icon js-x" aria-label="Close">${icon('close')}</button></header><div class="in">${body}</div><footer><div class="row">${remove ? '<button type="button" class="btn bad js-remove">Delete</button>' : ''}${reset ? '<button type="button" class="btn js-reset">Back to the original</button>' : ''}</div><button class="btn main">Save</button></footer></form>`;
  document.body.append(edit);
  const me = edit,
    form = $('form', me);
  const close = () => {
    me.remove();
    if (edit === me) edit = null;
    last?.focus?.();
  };
  me.addEventListener('click', async (e) => {
    if (e.target.matches('.back') || e.target.closest('.js-x')) close();
    const tag = e.target.closest('.tag');
    if (tag) {
      e.preventDefault();
      const on = tag.getAttribute('aria-pressed') !== 'true';
      if (tag.dataset.one)
        $$(`[data-one="${tag.dataset.one}"]`, me).forEach((x) => x.setAttribute('aria-pressed', 'false'));
      tag.setAttribute('aria-pressed', String(on));
      if (tag.dataset.c && on) $(`[data-m="${tag.dataset.c}"]`, me)?.setAttribute('aria-pressed', 'false');
      if (tag.dataset.m && on) $(`[data-c="${tag.dataset.m}"]`, me)?.setAttribute('aria-pressed', 'false');
    }
    if (e.target.closest('.js-del-line')) e.target.closest('.js-line').remove();
    if (e.target.closest('.js-remove') && confirm(`Delete ${title.replace(/^Edit /, '')}?`) && (await remove())) {
      close();
      show();
    }
    if (e.target.closest('.js-reset') && (await reset())) {
      close();
      show();
    }
    if (e.target.closest('.js-no-pic')) {
      $('[name=img]', me).value = '';
      $('.pic img', me)?.remove();
    }
  });
  me.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const l = $$('button, input, select, textarea', me).filter((x) => x.offsetParent && x.type !== 'hidden'),
        a = document.activeElement;
      if (e.shiftKey && a === l[0]) {
        e.preventDefault();
        l.at(-1).focus();
      } else if (!e.shiftKey && a === l.at(-1)) {
        e.preventDefault();
        l[0].focus();
      }
    }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('footer .main', me);
    b.disabled = true;
    try {
      if (await onSave(form)) {
        close();
        show();
      }
    } finally {
      b.disabled = false;
    }
  });
  $('input:not([type=hidden]), select, textarea', form)?.focus();
  return me;
}
const v = (form, n) => form.elements[n]?.value?.trim() ?? '',
  n = (form, x) => Number(v(form, x)) || 0,
  on = (form, x) => !!form.elements[x]?.checked;
const algHTML = (x) =>
  `<div><span class="lbl">Contains</span><div class="row">${CAT.allergens.list.map((a) => `<button type="button" class="tag" data-c="${esc(a.id)}" aria-pressed="${!!x.contains?.includes(a.id)}">${esc(a.name)}</button>`).join('')}</div></div><div><span class="lbl">May contain</span><div class="row">${CAT.allergens.list.map((a) => `<button type="button" class="tag may" data-m="${esc(a.id)}" aria-pressed="${!!x.may?.includes(a.id)}">${esc(a.name)}</button>`).join('')}</div></div>`;
const algOf = (root) => ({
  contains: $$('[data-c][aria-pressed=true]', root).map((b) => b.dataset.c),
  may: $$('[data-m][aria-pressed=true]', root).map((b) => b.dataset.m),
});
const DIET = [
  ['veg', 'Veg'],
  ['nonveg', 'Non-Veg'],
];
/** a picture is made smaller here, before it is sent */
async function shrink(file, size = 640) {
  const b = await createImageBitmap(file).catch(() => {
      throw new Error('That file is not a picture we can read. Use JPG, PNG or WebP.');
    }),
    k = Math.min(1, size / Math.max(b.width, b.height)),
    c = document.createElement('canvas');
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  let d = c.toDataURL('image/webp', 0.82);
  if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
  return d;
}
const picHTML = (img) =>
  `<div><span class="lbl">Picture</span><div class="pic"><span class="js-pic">${pic(img)}</span><input type="hidden" name="img" value="${esc(img || '')}"><div class="grid" style="gap:8px"><label class="btn small">${icon('add_photo_alternate')}Choose a picture<input type="file" accept="image/png,image/jpeg,image/webp" hidden class="js-file"></label><small>Best: the food on a transparent background, square.</small></div></div></div>`;
document.addEventListener('change', async (e) => {
  if (!e.target.matches('.js-file') || !e.target.files[0]) return;
  const box = e.target.closest('.pic'),
    r = await save(
      async () => post('image', { data: await shrink(e.target.files[0]) }),
      'Picture ready. Press Save to use it.',
    );
  if (r) {
    $('[name=img]', box).value = r.url;
    $('.js-pic', box).innerHTML = pic(r.url);
  }
});

function editProduct(p, cat) {
  const fresh = !p?.id;
  p ||= { kind: 'simple', cat: cat || 'desserts', diet: 'veg', state: 'on', contains: [], may: [], price: 4.99 };
  const burger = p.kind === 'burger',
    sized = p.kind === 'sized',
    simple = p.kind === 'simple',
    alg = simple || sized,
    I = Object.values(CAT.ingredients),
    of = (c) => I.filter((x) => x.cat === c),
    r = p.recipe || {};
  const vHTML = (x = {}) =>
    `<div class="js-line" data-id="${esc(x.id || '')}"><input type="text" name="v-name" value="${esc(x.name || '')}" placeholder="Name, for example Large" aria-label="Name of the size" ${sized ? 'readonly' : ''}><input type="number" name="v-price" min="0" step="0.01" value="${x.price ?? ''}" placeholder="0.00" aria-label="Price">${sized ? '' : `<button type="button" class="btn icon small js-del-line" aria-label="Remove this size">${icon('close')}</button>`}</div>`;
  const me = editor(
    fresh ? (burger ? 'New burger' : 'New item') : `Edit ${p.name}`,
    `${f('Name', inp('name', p.name, 'text', 'maxlength="80" required'))}${f('Description', `<textarea name="desc" maxlength="240">${esc(p.desc || '')}</textarea>`)}
    <div class="grid g3">${
      simple
        ? f(
            'Category',
            select(
              'cat',
              cats()
                .map((c) => [c.id, `${c.parent ? '   ' : ''}${c.name}`])
                .filter(([id]) => !['burgers', 'combos', 'kids'].includes(id)),
              p.cat,
            ),
          )
        : ''
    }${burger || (p.price !== undefined && !p.variants?.length && !simple) ? f('Price', num('price', p.price)) : ''}${f('On the menu', select('state', STATES, p.state))}${simple || sized ? f('Veg or non-veg', select('diet', DIET, p.diet)) : ''}${simple || burger ? f('Small label', inp('tag', p.tag, 'text', 'maxlength="24" placeholder="Bestseller"')) : ''}${burger ? f('Calories', inp('kcal', p.kcal, 'number', 'min="0"')) : ''}</div>
    ${simple ? `<div><span class="lbl">Price</span><div class="lines js-vars">${p.variants?.length ? p.variants.map(vHTML).join('') : ''}</div><div class="js-one" ${p.variants?.length ? 'hidden' : ''}>${num('price', p.price, 'style="max-width:150px" aria-label="Price"')}</div><button type="button" class="btn small js-add-v" style="margin-top:8px">${icon('add')}Add a size with its own price</button></div>` : ''}${sized ? `<div><span class="lbl">Prices</span><div class="lines js-vars">${p.variants.map(vHTML).join('')}</div></div>` : ''}
    ${
      burger
        ? `<div class="opt"><h3>Recipe</h3><div class="grid g2">${f(
            'Bun',
            select(
              'bun',
              of('bun').map((x) => [x.id, x.name]),
              r.bun,
            ),
          )}${f(
            'Protein',
            select(
              'main',
              of('main').map((x) => [x.id, `${x.name}${x.diet === 'veg' ? '' : ' (non-veg)'}`]),
              r.main,
            ),
          )}${f(
            'Patties',
            select(
              'qty',
              [
                ['1', 'One'],
                ['2', 'Two'],
              ],
              r.qty || 1,
            ),
          )}${f('Cheese', select('cheese', [['', 'No cheese'], ...of('cheese').map((x) => [x.id, x.name])], r.cheese))}</div><div><span class="lbl">Veggies (up to 6)</span><div class="row">${of(
            'veg',
          )
            .map(
              (x) =>
                `<button type="button" class="tag" data-veg="${esc(x.id)}" aria-pressed="${!!r.veggies?.includes(x.id)}">${esc(x.short || x.name)}</button>`,
            )
            .join('')}</div></div><div><span class="lbl">Sauces (up to 2)</span><div class="row">${of('sauce')
            .map(
              (x) =>
                `<button type="button" class="tag" data-sauce="${esc(x.id)}" aria-pressed="${!!r.sauces?.includes(x.id)}">${esc(x.short || x.name)}</button>`,
            )
            .join(
              '',
            )}</div></div><small>Veg or non-veg and the allergens follow from the ingredients. The website stacks this burger in 3D by itself.${fresh ? ' It shows on the menu page and on the customize page.' : ''}</small></div>`
        : ''
    }
    ${picHTML(p.img)}${alg ? algHTML(p) : ''}`,
    (form) => {
      const lines = $$('.js-vars .js-line', form).map((l) => ({
          id: l.dataset.id,
          name: $('[name=v-name]', l).value.trim(),
          price: $('[name=v-price]', l).value,
        })),
        out = { name: v(form, 'name'), desc: v(form, 'desc'), state: v(form, 'state'), img: v(form, 'img') || null };
      if (burger)
        Object.assign(out, {
          kind: 'burger',
          cat: 'burgers',
          tag: v(form, 'tag'),
          price: v(form, 'price'),
          kcal: n(form, 'kcal'),
          recipe: {
            bun: v(form, 'bun'),
            main: v(form, 'main'),
            qty: n(form, 'qty'),
            cheese: v(form, 'cheese') || null,
            veggies: $$('[data-veg][aria-pressed=true]', form).map((b) => b.dataset.veg),
            sauces: $$('[data-sauce][aria-pressed=true]', form).map((b) => b.dataset.sauce),
            bed: !!r.bed,
          },
        });
      else if (simple)
        Object.assign(out, {
          kind: 'simple',
          cat: v(form, 'cat'),
          tag: v(form, 'tag'),
          diet: v(form, 'diet'),
          ...algOf(form),
          ...(lines.length ? { variants: lines } : { variants: [], price: v(form, 'price') }),
        });
      else if (sized) Object.assign(out, { diet: v(form, 'diet'), variants: lines, ...algOf(form) });
      else out.price = v(form, 'price');
      if (burger && $$('[data-veg][aria-pressed=true]', form).length > 6) {
        toast('A burger holds six veggies at most.', true);
        return false;
      }
      return saveCat('products', out, fresh ? undefined : p.id);
    },
    {
      remove: !fresh && (simple || burger) ? () => saveCat('products', null, p.id, { remove: true }, 'Deleted') : null,
      reset:
        !fresh && DEFAULTS.products[p.id]
          ? () => saveCat('products', null, p.id, { reset: true }, 'Back to the original')
          : null,
    },
  );
  $('.js-add-v', me)?.addEventListener('click', () => {
    const l = $('.js-vars', me);
    if (!l.children.length) {
      l.insertAdjacentHTML('beforeend', vHTML({ name: 'Regular', price: $('[name=price]', me).value }));
    }
    l.insertAdjacentHTML('beforeend', vHTML());
    $('.js-one', me).hidden = true;
    $('.js-line:last-child input', l).focus();
  });
  $('.js-vars', me)?.addEventListener('click', () =>
    setTimeout(() => {
      const o = $('.js-one', me);
      if (o) o.hidden = !!$('.js-vars', me).children.length;
    }),
  );
}
function editIngredient(x) {
  const fresh = !x;
  x ||= { cat: 'sauce', diet: 'veg', state: 'on', price: 0.75, kcal: 60, contains: [], may: [] };
  const K = [
      ['bun', 'Bun'],
      ['veg', 'Veggie'],
      ['sauce', 'Sauce'],
      ['main', 'Protein'],
      ['cheese', 'Cheese'],
    ],
    looks = (c) =>
      Object.values(DEFAULTS.ingredients)
        .filter((i) => i.cat === c)
        .map((i) => [i.id, i.name]);
  const me = editor(
    fresh ? 'New ingredient' : `Edit ${x.name}`,
    `<div class="grid g2">${f('Name', inp('name', x.name, 'text', 'maxlength="60" required'))}${f('Short name', inp('short', x.short, 'text', 'maxlength="18"'), 'For the small cards')}</div>${f('A few words about it', inp('note', x.note, 'text', 'maxlength="60"'))}<div class="grid g3">${fresh ? f('Kind', select('cat', K, x.cat)) : ''}${f('Price', num('price', x.price))}${f('Calories', inp('kcal', x.kcal, 'number', 'min="0"'))}${f('Available', select('state', STATES, x.state))}${f('Veg or non-veg', select('diet', DIET, x.diet))}${fresh || x.look ? f('Looks like (3D)', select('look', looks(x.cat), x.look), 'The 3D model it uses') : ''}</div>${algHTML(x)}`,
    (form) =>
      saveCat(
        'ingredients',
        {
          name: v(form, 'name'),
          short: v(form, 'short'),
          note: v(form, 'note'),
          price: v(form, 'price'),
          kcal: n(form, 'kcal'),
          state: v(form, 'state'),
          diet: v(form, 'diet'),
          ...(fresh && { cat: v(form, 'cat') }),
          ...((fresh || x.look) && { look: v(form, 'look') }),
          ...algOf(form),
        },
        fresh ? undefined : x.id,
      ),
    {
      remove:
        !fresh && !DEFAULTS.ingredients[x.id]
          ? () => saveCat('ingredients', null, x.id, { remove: true }, 'Deleted')
          : null,
      reset:
        !fresh && DEFAULTS.ingredients[x.id]
          ? () => saveCat('ingredients', null, x.id, { reset: true }, 'Back to the original')
          : null,
    },
  );
  $('[name=cat]', me)?.addEventListener('change', (e) => {
    $('[name=look]', me).innerHTML = looks(e.target.value)
      .map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`)
      .join('');
  });
}
function editCategory(c) {
  const fresh = !c;
  c ||= { on: true };
  const tops = CAT.categories.filter(
    (x) => !x.parent && x.id !== c.id && !['burgers', 'fries', 'drinks', 'combos', 'kids'].includes(x.id),
  );
  editor(
    fresh ? 'New category' : `Edit ${c.name}`,
    `${f('Name', inp('name', c.name, 'text', 'maxlength="40" required'))}${
      c.fixed
        ? '<p class="soft">This category has its own 3D section. Its headline is under Website texts.</p>'
        : `${f('Main category', select('parent', [['', 'None: it is a main category'], ...tops.map((x) => [x.id, x.name])], c.parent))}${f('Headline', inp('title', c.title, 'text', 'maxlength="40"'), 'For a main category. Empty = the name')}${f('Text under the headline', inp('note', c.note, 'text', 'maxlength="120"'))}${f(
            'Cards',
            select(
              'look',
              [
                ['', 'Large, with description'],
                ['small', 'Small, for sauces and extras'],
              ],
              c.look || (['seasonings', 'dips'].includes(c.id) ? 'small' : ''),
            ),
          )}`
    }`,
    (form) => {
      const next = {
        ...c,
        name: v(form, 'name'),
        ...(!c.fixed && {
          parent: v(form, 'parent') || undefined,
          title: v(form, 'title'),
          note: v(form, 'note'),
          look: v(form, 'look') || (['seasonings', 'dips'].includes(c.id) ? 'large' : ''),
        }),
      };
      return saveCat(
        'categories',
        fresh ? [...CAT.categories, next] : CAT.categories.map((x) => (x.id === c.id ? next : x)),
      );
    },
    {
      remove:
        fresh || c.fixed
          ? null
          : () =>
              saveCat(
                'categories',
                CAT.categories.filter((x) => x.id !== c.id),
                undefined,
                {},
                'Deleted',
              ),
    },
  );
}
function editGroup(g) {
  const fresh = !g;
  g ||= { on: true, for: [], max: 0, options: [] };
  const burger = g.for.includes('burgers'),
    links = [
      ['', 'An extra of its own'],
      ['patty', 'A second patty (3D)'],
      ['cheese', 'A second slice of cheese (3D)'],
      ...Object.values(CAT.ingredients)
        .filter((x) => ['veg', 'sauce'].includes(x.cat))
        .map((x) => [x.id, `${x.name} (3D)`]),
    ];
  const oHTML = (o = { price: 0.75, state: 'on', diet: 'veg' }) =>
    `<div class="opt js-line" data-id="${esc(o.id || '')}"><div class="row" style="flex-wrap:nowrap"><input type="text" name="o-name" value="${esc(o.name || '')}" placeholder="Name" aria-label="Name of the option"><input type="number" name="o-price" min="0" step="0.01" value="${o.price}" aria-label="Price" style="width:104px;flex-shrink:0"><button type="button" class="btn icon small js-del-line" aria-label="Remove this option">${icon('close')}</button></div><div class="row">${select('o-state', STATES, o.state, 'aria-label="Available" style="width:auto"')}${select('o-diet', DIET, o.diet, 'aria-label="Veg or non-veg" style="width:auto"')}${burger ? select('o-link', links, o.link, 'aria-label="What it does on the burger" style="width:auto;max-width:100%"') : ''}</div><details><summary>Allergens${o.contains?.length ? `: ${esc(o.contains.map(allergenName).join(', '))}` : ''}</summary><div class="grid" style="margin-top:10px">${algHTML(o)}</div></details></div>`;
  const me = editor(
    fresh ? 'New group' : `Edit ${g.name}`,
    `<div class="grid g2">${f('Name', inp('name', g.name, 'text', 'maxlength="40" required'), 'For example Topping')}${f('Question to the customer', inp('title', g.title, 'text', 'maxlength="60"'), 'For example “Pile it on”')}${f('How many at most', inp('max', g.max, 'number', 'min="0" max="20"'), '0 = as many as they like')}</div>${check('on', g.on, 'Use this group')}${
      burger
        ? ''
        : `${check('ask', !!g.ask, 'Ask before it goes in the bag (otherwise the bag offers it)')}<div><span class="lbl">Goes with</span><div class="row">${CAT.categories
            .filter((c) => !['burgers'].includes(c.id))
            .map(
              (c) =>
                `<button type="button" class="tag" data-for="${esc(c.id)}" aria-pressed="${g.for.includes(c.id)}">${esc(c.name)}</button>`,
            )
            .join('')}</div></div>`
    }<div><span class="lbl">Options</span><div class="lines js-opts" style="display:grid">${g.options.map(oHTML).join('')}</div><button type="button" class="btn small js-add-o" style="margin-top:8px">${icon('add')}Add an option</button></div>`,
    (form) => {
      const next = {
        ...g,
        name: v(form, 'name'),
        title: v(form, 'title'),
        max: n(form, 'max'),
        on: on(form, 'on'),
        ...(!burger && {
          ask: on(form, 'ask'),
          for: $$('[data-for][aria-pressed=true]', form).map((b) => b.dataset.for),
        }),
        options: $$('.js-line', form).map((l) => {
          const old = g.options.find((o) => o.id === l.dataset.id) || {};
          return {
            ...old,
            id: l.dataset.id,
            name: $('[name=o-name]', l).value.trim(),
            price: $('[name=o-price]', l).value,
            state: $('[name=o-state]', l).value,
            diet: $('[name=o-diet]', l).value,
            link: burger ? $('[name=o-link]', l).value || undefined : undefined,
            ...algOf(l),
          };
        }),
      };
      return saveCat('groups', fresh ? [...CAT.groups, next] : CAT.groups.map((x) => (x.id === g.id ? next : x)));
    },
    {
      remove:
        fresh || burger
          ? null
          : () =>
              saveCat(
                'groups',
                CAT.groups.filter((x) => x.id !== g.id),
                undefined,
                {},
                'Deleted',
              ),
    },
  );
  $('.js-add-o', me).addEventListener('click', () => {
    $('.js-opts', me).insertAdjacentHTML('beforeend', oHTML());
    $('.js-opts .js-line:last-child input', me).focus();
  });
}
function editOffer(c) {
  const fresh = !c;
  c ||= { on: true, type: 'percent', value: 10, min: 0, maxOff: 0, limit: 0, perCustomer: 1, types: [], show: false };
  const date = c.expiresAt
    ? new Date(c.expiresAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    : '';
  editor(
    fresh ? 'New promo code' : `Edit ${c.code}`,
    `<div class="grid g2">${f('Code', inp('code', c.code, 'text', `maxlength="24" ${fresh ? '' : 'readonly'} style="text-transform:uppercase" required`))}${f('Name', inp('title', c.title, 'text', 'maxlength="60" placeholder="Summer week"'))}${f('Discount', num('value', c.value))}${f(
      'Kind',
      select(
        'type',
        [
          ['percent', 'Percent'],
          ['amount', `Amount (${CURRENCY.sign})`],
        ],
        c.type,
      ),
    )}${f('Most it can take off', num('maxOff', c.maxOff), '0 = no limit')}${f('Smallest order', num('min', c.min))}${f('Last day', inp('until', date, 'date'), 'Empty = no end')}${f('Uses in total', inp('limit', c.limit, 'number', 'min="0"'), '0 = no limit')}${f('Uses per customer', inp('perCustomer', c.perCustomer, 'number', 'min="0"'), '0 = no limit')}</div><div><span class="lbl">Works for</span><div class="row">${Object.entries(
      TYPES,
    )
      .map(
        ([k, l]) =>
          `<button type="button" class="tag" data-ty="${k}" aria-pressed="${!c.types?.length || c.types.includes(k)}">${l}</button>`,
      )
      .join(
        '',
      )}</div></div>${check('show', c.show, 'Offer it to every customer in the checkout')}${check('on', c.on, 'The code works')}`,
    (form) => {
      const t = $$('[data-ty][aria-pressed=true]', form).map((b) => b.dataset.ty),
        d = v(form, 'until');
      return save(() =>
        post('coupon', {
          fresh,
          code: v(form, 'code'),
          title: v(form, 'title'),
          value: n(form, 'value'),
          type: v(form, 'type'),
          maxOff: n(form, 'maxOff'),
          min: n(form, 'min'),
          limit: n(form, 'limit'),
          perCustomer: n(form, 'perCustomer'),
          types: t.length === 3 ? [] : t,
          expiresAt: d ? new Date(`${d}T23:59:59`).getTime() : null,
          show: on(form, 'show'),
          on: on(form, 'on'),
        }),
      );
    },
    { remove: fresh ? null : () => save(() => post('coupon', { code: c.code, remove: true }), 'Deleted') },
  );
}
function editRider(r) {
  const fresh = !r;
  r ||= { on: true };
  editor(
    fresh ? 'New rider' : `Edit ${r.name}`,
    `<div class="grid g2">${f('Name', inp('name', r.name, 'text', 'maxlength="40" required'))}${f('Phone', inp('phone', r.phone, 'tel'), 'Customers can call this number')}${f('Vehicle or plate', inp('vehicle', r.vehicle))}${f('Rating', inp('rating', r.rating, 'number', 'min="1" max="5" step="0.1"'), 'Empty = not shown')}</div>${check('on', r.on, 'On duty: gets new orders')}`,
    async (form) => {
      const x = await save(() =>
        post('riders', {
          rider: {
            id: r.id,
            name: v(form, 'name'),
            phone: v(form, 'phone'),
            vehicle: v(form, 'vehicle'),
            rating: v(form, 'rating'),
            on: on(form, 'on'),
          },
        }),
      );
      return x;
    },
    { remove: fresh ? null : () => save(() => post('riders', { remove: r.id }), 'Deleted') },
  );
}

/* ------------------------------------------------------------------ clicks */
const moveCat = (id, d) => {
  const l = [...CAT.categories],
    c = l.find((x) => x.id === id),
    same = l.filter((x) => (x.parent || '') === (c.parent || '')),
    o = same[same.indexOf(c) + d];
  if (!o) return null;
  const a = l.indexOf(c),
    b = l.indexOf(o);
  l[a] = o;
  l[b] = c;
  return l;
};
function print(o) {
  const w = open('', '_blank', 'width=420,height=700');
  if (!w) {
    toast('Allow pop-ups to print.', true);
    return;
  }
  w.document.write(
    `<title>${esc(o.id)}</title><style>body{font:15px/1.4 system-ui;margin:16px;max-width:360px}ul{padding:0;list-style:none}li{border-bottom:1px dashed #999;padding:7px 0}small{display:block}.alarm{border:3px solid #000;padding:8px;margin:10px 0;font-weight:700}.said{margin:4px 0;font-style:italic}select,button,.btn,svg,footer{display:none!important}h1{margin:0}.row{display:flex;justify-content:space-between}</style><h1>${esc(o.id)}</h1><b>${TYPES[o.type]}${o.table ? ` · table ${esc(o.table)}` : ''}${o.pickup?.at ? ` · ${clock(o.pickup.at)}` : ''}</b><br>${clock(o.placedAt)} · ${esc(o.customer.name)} ${esc(o.customer.phone || '')}<br>${esc([o.customer.address, o.customer.area, o.customer.instructions].filter(Boolean).join(', '))}${o.allergies?.length || o.allergyNote ? `<div class="alarm">ALLERGY: ${esc([...o.allergies.map(allergenName), o.allergyNote].filter(Boolean).join(', '))}</div>` : ''}<ul>${o.items.map(itemHTML).join('')}</ul>${o.note ? `<p><b>Note:</b> ${esc(o.note)}</p>` : ''}<h2>${money(o.total)}</h2>`,
  );
  w.document.close();
  w.focus();
  w.print();
}
app.addEventListener('click', async (e) => {
  const c = (s) => e.target.closest(s),
    nav = c('[data-view]'),
    id = c('[data-id].order')?.dataset.id,
    nw = c('[data-new]:not(.order)');
  if (nav) {
    find = '';
    return show(nav.dataset.view);
  }
  if (c('.menu-btn')) return $('.side').classList.add('open');
  if (!c('.side')) $('.side')?.classList.remove('open');
  if (c('.js-out')) {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
    key = '';
    return lock();
  }
  if (id) {
    const o = orders.find((x) => x.id === id);
    if (c('[data-next]')) {
      c('[data-next]').disabled = true;
      if (await save(() => post('order', { id, status: c('[data-next]').dataset.next }), 'Updated')) {
        sig = '';
      }
      return show();
    }
    if (c('[data-cancel]')) {
      if (confirm(`Cancel ${id}? The customer sees it at once.`)) {
        await save(() => post('order', { id, status: 'cancelled' }), 'Cancelled');
        show();
      }
      return;
    }
    if (c('[data-print]')) return print(o);
    if (c('[data-chat]')) {
      const box = $('.js-chat', c('.order'));
      if (box.innerHTML) {
        box.innerHTML = '';
        return;
      }
      const r = await save(() => get('chat', { id }), '');
      if (r)
        box.innerHTML = `<ul class="msgs" style="display:grid;gap:6px">${r.messages.map((m) => `<li class="${m.from === 'customer' ? '' : 'me'}" style="border:0;padding:8px 12px">${esc(m.text)}<small>${m.from === 'customer' ? 'Customer' : m.from === 'auto' ? 'Automatic' : 'Rider'}, ${clock(m.at)}</small></li>`).join('') || '<li style="border:0;padding:8px 12px">No messages yet.</li>'}</ul>`;
      return;
    }
  }
  if (c('[data-type]')) {
    type = c('[data-type]').dataset.type;
    return show();
  }
  if (nw) {
    const k = nw.dataset.new;
    if (k === 'product') editProduct();
    if (k === 'burger')
      editProduct({
        ...structuredClone(CAT.products.classic || DEFAULTS.products.classic),
        id: undefined,
        name: '',
        desc: '',
        tag: 'New',
        img: '',
      });
    if (k === 'category') editCategory();
    if (k === 'ingredient') editIngredient();
    if (k === 'group') editGroup();
    if (k === 'offer') editOffer();
    if (k === 'rider') editRider();
    return;
  }
  if (c('[data-edit-p]')) return editProduct(CAT.products[c('[data-pid]').dataset.pid]);
  if (c('[data-edit-i]')) return editIngredient(CAT.ingredients[c('[data-iid]').dataset.iid]);
  if (c('[data-edit-c]')) return editCategory(CAT.categories.find((x) => x.id === c('[data-cat]').dataset.cat));
  if (c('[data-edit-g]')) return editGroup(CAT.groups.find((x) => x.id === c('[data-gid]').dataset.gid));
  if (c('[data-edit-o]')) return editOffer(VIEWS.offers.list.find((x) => x.code === c('[data-code]').dataset.code));
  if (c('[data-edit-r]')) return editRider(riders.find((x) => x.id === c('[data-rid]').dataset.rid));
  if (c('[data-up], [data-down]')) {
    const l = moveCat(c('[data-cat]').dataset.cat, c('[data-up]') ? -1 : 1);
    if (l && (await saveCat('categories', l))) show();
    return;
  }
  if (c('[data-sug]')) {
    const s = c('[data-sug]').dataset.sug;
    if (await saveCat('suggest', CAT.suggest.includes(s) ? CAT.suggest.filter((x) => x !== s) : [...CAT.suggest, s]))
      show();
    return;
  }
  if (c('.js-add-size')) {
    $('.js-sizes-form .lines').insertAdjacentHTML(
      'beforeend',
      `<div class="js-size" data-id=""><input type="text" name="name" placeholder="Name" aria-label="Name of the size"><label class="row" style="flex-wrap:nowrap">+${esc(CURRENCY.sign)}<input type="number" name="price" min="0" step="0.01" value="6" aria-label="Extra price"></label><label class="check"><input type="checkbox" name="on" checked>Show</label></div>`,
    );
    return;
  }
  if (c('.js-types .tag')) {
    const b = c('.tag');
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    return;
  }
  if (c('[data-copy]')) {
    try {
      await navigator.clipboard.writeText(c('[data-copy]').dataset.copy);
      toast('Link copied. Send it to this rider only.');
    } catch {
      prompt('Copy this link:', c('[data-copy]').dataset.copy);
    }
    return;
  }
  if (c('[data-link]')) {
    const rid = c('[data-rid]').dataset.rid,
      r = riders.find((x) => x.id === rid);
    if (r.key && !confirm(`${r.name}’s old link stops working. Go on?`)) return;
    if (await save(() => post('riders', { link: rid }), 'The new link is ready')) show();
    return;
  }
  if (c('[data-del-m]')) {
    if (
      confirm('Delete this message?') &&
      (await save(() => post('message', { remove: c('[data-key]').dataset.key }), 'Deleted'))
    )
      show();
    return;
  }
  if (c('[data-tp]')) {
    VIEWS.website.page = c('[data-tp]').dataset.tp;
    return show();
  }
  if (c('.js-add-loc')) {
    $('.js-locs').insertAdjacentHTML('beforeend', locHTML());
    return;
  }
  if (c('.js-del-line') && c('.js-loc')) {
    c('.js-loc').remove();
  }
});
app.addEventListener('change', async (e) => {
  const t = e.target,
    oid = t.closest('.order')?.dataset.id;
  if (t.matches('[data-pay]')) {
    await save(() => post('order', { id: oid, payment: t.value }));
    return;
  }
  if (t.matches('[data-rider]') && t.value) {
    await save(() => post('order', { id: oid, rider: t.value }), 'Rider changed');
    return;
  }
  if (t.matches('[data-state]')) {
    if (!(await saveCat('products', { state: t.value }, t.closest('[data-pid]').dataset.pid))) show();
    return;
  }
  if (t.matches('[data-state-i]')) {
    if (!(await saveCat('ingredients', { state: t.value }, t.closest('[data-iid]').dataset.iid))) show();
    return;
  }
  if (t.matches('[data-on]')) {
    const id = t.closest('[data-cat]').dataset.cat;
    if (
      !(await saveCat(
        'categories',
        CAT.categories.map((c) => (c.id === id ? { ...c, on: t.checked } : c)),
      ))
    )
      show();
    return;
  }
  if (t.matches('.js-days')) {
    days = t.value;
    show();
  }
});
let ft = 0;
app.addEventListener('input', (e) => {
  if (!e.target.matches('.js-find')) return;
  find = e.target.value;
  const at = e.target.selectionStart;
  clearTimeout(ft);
  ft = setTimeout(async () => {
    await show();
    const i = $('.js-find');
    i?.focus();
    i?.setSelectionRange(at, at);
  }, 220);
});
app.addEventListener('submit', async (e) => {
  const t = e.target;
  if (t.closest('.lock')) return;
  e.preventDefault();
  const b = $('button:not([type=button])', t);
  if (b) b.disabled = true;
  try {
    if (t.matches('.js-sizes-form')) {
      const l = $$('.js-size', t)
        .map((d) => ({
          ...(CAT.sizes.find((s) => s.id === d.dataset.id) || { kcal: 1.9, scale: 1.2, note: '' }),
          id: d.dataset.id,
          name: $('[name=name]', d).value.trim(),
          price: $('[name=price]', d).value,
          on: $('[name=on]', d).checked,
        }))
        .filter((s) => s.name);
      if (await saveCat('sizes', l)) show();
    } else if (t.matches('.js-alg')) {
      const names = v(t, 'list')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        ids = new Set(),
        l = names.map((nm) => {
          let id =
            CAT.allergens.list.find((a) => a.name.toLowerCase() === nm.toLowerCase())?.id ||
            nm
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');
          while (!id || ids.has(id)) id += '-2';
          ids.add(id);
          return { id, name: nm };
        });
      if (await saveCat('allergens', { on: on(t, 'on'), checked: on(t, 'checked'), note: v(t, 'note'), list: l }))
        show();
    } else if (t.matches('.js-loyal'))
      await saveCat('loyalty', {
        on: on(t, 'on'),
        value: n(t, 'value'),
        type: v(t, 'type'),
        maxOff: n(t, 'maxOff'),
        min: n(t, 'min'),
        days: n(t, 'days') || 30,
        every: n(t, 'every'),
        title: v(t, 'title') || 'Thank you',
        types: $$('.js-types [aria-pressed=true]', t).map((x) => x.dataset.t),
        members: on(t, 'members'),
      });
    else if (t.matches('.js-texts')) {
      const texts = { ...CAT.content.texts },
        hidden = new Set(CAT.content.hidden);
      $$('[data-text]', t).forEach((x) => {
        const was = TEXTS.texts.find((y) => y.key === x.dataset.text).text,
          now = x.value.trim();
        if (!now || now === was) delete texts[x.dataset.text];
        else texts[x.dataset.text] = now;
      });
      $$('[data-block]', t).forEach((x) => (x.checked ? hidden.delete(x.dataset.block) : hidden.add(x.dataset.block)));
      if (await saveCat('content', { texts, hidden: [...hidden] })) show();
    } else if (t.matches('.js-settings')) {
      const by = new Map();
      for (const d of $$('.js-day', t)) {
        if (!$('[name=open]', d).checked) continue;
        const o = $('[name=from]', d).value,
          c = $('[name=to]', d).value,
          k = `${o}-${c}`;
        by.set(k, { days: [...(by.get(k)?.days || []), Number(d.dataset.d)], open: o, close: c });
      }
      const words = (x) =>
          v(t, x)
            .split('\n')
            .map((y) => y.trim())
            .filter(Boolean)
            .slice(0, 8),
        shop = {
          ...Object.fromEntries(
            ['brand', 'name', 'street', 'area', 'city', 'pin', 'phone', 'email', 'currency', 'timezone'].map((k) => [
              k,
              v(t, k),
            ]),
          ),
          lat: Number(v(t, 'lat')),
          lng: Number(v(t, 'lng')),
          tax: n(t, 'tax'),
          prepMinutes: n(t, 'prepMinutes'),
          hours: [...by.values()],
        };
      const ordering = {
        delivery: { on: on(t, 'd-on'), fee: n(t, 'd-fee'), freeOver: n(t, 'd-free'), min: n(t, 'd-min') },
        pickup: { on: on(t, 'p-on') },
        dinein: { on: on(t, 't-on'), tables: n(t, 'tables') },
        anytime: on(t, 'anytime'),
        auto: on(t, 'auto'),
        samples: on(t, 'samples'),
        lead: n(t, 'lead'),
        step: n(t, 'step') || 15,
        locations: $$('.js-loc', t)
          .map((l, i) => ({
            id: l.dataset.id || `place-${Date.now().toString(36)}${i}`,
            name: $('[name=l-name]', l).value.trim(),
            address: $('[name=l-address]', l).value.trim(),
            on: true,
          }))
          .filter((l) => l.name),
      };
      if (!ordering.delivery.on && !ordering.pickup.on && !ordering.dinein.on)
        return toast('Keep at least one of delivery, pickup and dine-in on.', true);
      if (ordering.pickup.on && !ordering.locations.length) return toast('Pickup needs a place.', true);
      const amounts = [
        ...new Set(
          v(t, 'tip-amounts')
            .split(/[,;\s]+/)
            .map(Number)
            .filter((x) => x > 0),
        ),
      ].slice(0, 5);
      if (
        (await saveCat('shop', shop, undefined, {}, '')) &&
        (await saveCat('ordering', ordering, undefined, {}, '')) &&
        (await saveCat('tips', { on: on(t, 'tip-on'), amounts, max: n(t, 'tip-max') }, undefined, {}, '')) &&
        (await saveCat('chat', { on: on(t, 'chat-on'), quick: words('quick'), riderQuick: words('riderQuick') }))
      ) {
        $('.logo').textContent = CAT.shop.brand;
        show();
      }
    }
  } finally {
    if (b?.isConnected) b.disabled = false;
  }
});

async function start() {
  try {
    const r = await get('catalog');
    takeCatalog(r.patch);
  } catch (e) {
    return lock(e.status === 401 && !key ? '' : e.message);
  }
  shell();
  await show();
  get('messages')
    .then((r) => {
      messages = r.messages.length;
      badge();
    })
    .catch(() => {});
  clearInterval(timer);
  timer = setInterval(async () => {
    if (document.hidden || edit) return;
    try {
      if (view === 'orders') await VIEWS.orders(true);
      else await loadOrders();
    } catch {
      /* the next try will tell */
    }
  }, 8000);
}
await freshCatalog(true);
if (DEMO || key) start();
else lock();
void flowOf;
