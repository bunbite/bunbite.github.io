/* The catalogue: everything the restaurant can change in the admin panel without touching the code.
   DEFAULTS below + what was saved in the admin panel (the "patch") = CAT, the catalogue the site uses now.
   applyCatalog(patch) also puts it into the older lists (KIT, BASES, MENU, SHOP ...), so every page keeps reading those.

   Used by the browser and by the server. No DOM in here except the few lines at the end.

   state: 'on' | 'out' (shown as sold out) | 'off' (hidden)
   contains / may: allergen ids. "may" = possible traces or a recipe that has to be confirmed                                  */
import { KIT, BASES, CATS, SIZES_B, VEG_ORDER, cents } from './kit.js';
import { FRIES, DRINKS, DRINK_PRICE, SIDES, COMBOS, KIDS, MENU, CURRENCY, buildMenu, item } from './menu.js';
import { SHOP, TAX } from './config.js';
import { asset } from '../lib/asset.js';

const copy = (x) => JSON.parse(JSON.stringify(x));

/* ------------------------------------------------------------------ allergens
   The first nine follow the groups that FSSAI asks for on menus (peanuts and tree nuts apart). Sesame and mustard are added because
   the buns and sauces here have them. A starting point: the kitchen has to check it against the real recipes.                    */
const ALLERGENS = [
  { id: 'milk', name: 'Milk / Dairy' },
  { id: 'egg', name: 'Eggs' },
  { id: 'gluten', name: 'Gluten / Wheat' },
  { id: 'peanut', name: 'Peanuts' },
  { id: 'treenut', name: 'Tree nuts' },
  { id: 'soy', name: 'Soy' },
  { id: 'fish', name: 'Fish' },
  { id: 'crustacean', name: 'Crustaceans' },
  { id: 'sulphite', name: 'Sulphites' },
  { id: 'sesame', name: 'Sesame' },
  { id: 'mustard', name: 'Mustard' },
];
const A = {
  // ingredient: [contains, may]
  brioche: ['gluten milk sesame', 'egg soy'],
  charcoal: ['gluten milk sesame', 'egg soy'],
  pretzel: ['gluten milk', 'egg sesame soy'],
  multigrain: ['gluten', 'milk sesame treenut soy'],
  lettuce: ['', ''],
  rocket: ['', ''],
  pickles: ['', 'mustard sulphite'],
  mushroom: ['milk', ''],
  pepper: ['', ''],
  tomato: ['', ''],
  onion: ['', ''],
  jalapeno: ['', ''],
  avocado: ['', ''],
  shallots: ['gluten', 'milk'],
  caramel: ['', 'milk sulphite'],
  smoke: ['', 'soy mustard sulphite'],
  aioli: ['egg', 'mustard milk'],
  chipotle: ['egg', 'mustard soy'],
  mustard: ['mustard', 'sulphite'],
  garlic: ['milk', 'egg'],
  beef: ['', ''],
  chicken: ['gluten milk', 'egg'],
  smash: ['', ''],
  paneer: ['milk', 'mustard'],
  halloumi: ['milk', ''],
  aloo: ['gluten', 'milk'],
  cheddar: ['milk', ''],
  jack: ['milk', ''],
};
const list = (s) => (s ? s.split(' ') : []);
const allergy = (c, m = '') => ({ contains: list(c), may: list(m) });

/* ------------------------------------------------------------------ products */
const three = (p, names) => ['s', 'm', 'l'].map((z, i) => ({ id: z, name: names[i], price: p[z] }));
const SML = ['Small', 'Medium', 'Large'];
const DESC = {
  // the words of the menu page
  classic: [
    'Bestseller',
    'Brioche, smoke sauce, 180 g dry-aged patty, aged cheddar, butterhead, vine tomato, red onion, sesame crown',
  ],
  double: ['Big appetite', 'Two 120 g smashed patties, double cheddar, pickles, onions, smoke sauce, toasted brioche'],
  fire: ['Hot', 'Charred jalapeño, chipotle, pepper jack, crispy shallots, 180 g dry-aged patty'],
  little: ['Kids', 'A smaller Classic for smaller hands: patty, cheese, sauce, soft bun'],
  garden: ['Fresh', 'Grilled halloumi, roast pepper, rocket, tomato, basil aioli, sesame brioche'],
  paneer: [
    'Charred',
    'Tandoori paneer, roast red pepper, red onion, jalapeño, butterhead, garlic cream, seeded multigrain bun',
  ],
  aloo: [
    'Street style',
    'Crispy aloo and pea patty, aged cheddar, butterhead, vine tomato, red onion, chipotle, brioche',
  ],
  forest: ['Earthy', 'Grilled halloumi, butter-browned mushrooms, pepper jack, wild rocket, garlic cream, pretzel bun'],
};
const recipe = (b) => ({
  bun: b.bun,
  sauces: b.sauces,
  main: b.main,
  qty: b.qty,
  cheese: b.cheese,
  veggies: b.veggies,
  bed: b.bed,
});
const sideA = {
  onion: allergy('gluten milk', 'egg soy'),
  moz: allergy('gluten milk', 'egg soy'),
  jalapeno: allergy('gluten milk', 'egg soy'),
  nuggets: allergy('gluten mustard', 'egg milk soy'),
  popcorn: allergy('gluten milk egg', 'soy mustard'),
  strips: allergy('gluten milk', 'egg soy'),
};
const simple = (cat, o) => ({ kind: 'simple', cat, diet: 'veg', state: 'on', contains: [], may: [], ...o });
const dip = (id, name, desc, c, m, dot) =>
  simple('dips', {
    id,
    name,
    desc,
    img: asset(`img/food/${id}.webp`),
    dot,
    variants: [
      { id: 'sachet', name: 'Sachet', price: 0.59 },
      { id: 'pot', name: 'Dip pot', price: 1.19 },
    ],
    ...allergy(c, m),
  });
const shake = (id, name, desc, c, m) =>
  simple('seasonings', { id, name, desc, img: asset(`img/food/${id}.webp`), price: 0.75, ...allergy(c, m) });
/* soft serve comes in a paper bowl, never in a cone. What goes on top is in the groups "topping" and "drizzle" */
const soft = (id, name, desc, dot) =>
  simple('softserve', {
    id: `soft-${id}`,
    name: `${name} soft serve`,
    desc,
    img: asset(`img/food/soft-${id}.webp`),
    dot,
    kcal: id === 'chocolate' ? 260 : 240,
    variants: [
      { id: 'regular', name: 'Regular bowl', price: 3.99 },
      { id: 'large', name: 'Large bowl', price: 5.49 },
    ],
    ...allergy('milk', 'egg soy gluten peanut treenut'),
  });
function products() {
  const out = {};
  for (const b of Object.values(BASES))
    out[b.id] = {
      id: b.id,
      kind: 'burger',
      cat: 'burgers',
      name: b.name,
      tag: DESC[b.id][0],
      desc: DESC[b.id][1],
      price: b.price,
      kcal: b.kcal,
      diet: b.diet,
      state: 'on',
      img: asset(`img/food/p-${b.id}.webp`),
      recipe: recipe(b),
    };
  out.fries = {
    id: 'fries',
    kind: 'sized',
    cat: 'fries',
    name: FRIES.name,
    desc: 'Hand-cut, salted hot.',
    variants: three(FRIES.price, SML),
    img: asset(`img/food/p-fries-m.webp`),
    diet: 'veg',
    state: 'on',
    ...allergy('', 'gluten milk'),
  };
  for (const d of Object.values(DRINKS))
    out[d.id] = {
      id: d.id,
      kind: 'sized',
      cat: 'drinks',
      name: d.name,
      desc: 'Paper cup, fibre lid, paper straw.',
      variants: three(DRINK_PRICE, SML),
      img: asset(`img/food/p-${d.id}-m.webp`),
      diet: 'veg',
      state: 'on',
      ...allergy('', d.id === 'cola' ? '' : 'sulphite'),
    };
  for (const s of Object.values(SIDES))
    out[s.id] = {
      id: s.id,
      kind: 'sized',
      cat: 'sides',
      name: s.name,
      desc: `${s.note}. With ${s.dip.toLowerCase()}.`,
      variants: three(
        s.price,
        ['s', 'm', 'l'].map((z) => `${s.pcs[z]} pcs`),
      ),
      img: asset(`img/food/p-${s.id}.webp`),
      diet: s.diet,
      state: 'on',
      ...sideA[s.id],
    };
  for (const c of Object.values(COMBOS))
    out[c.id] = {
      id: c.id,
      kind: 'tray',
      cat: 'combos',
      name: c.name,
      desc: c.line,
      price: c.price,
      img: asset(`img/food/p-${c.burger}.webp`),
      state: 'on',
    };
  out.bitey = {
    id: 'bitey',
    kind: 'kids',
    cat: 'kids',
    name: 'Bitey Box',
    desc: 'A little burger, small fries, a small drink and a toy.',
    price: KIDS.price,
    state: 'on',
  };
  for (const p of [
    simple('desserts', {
      id: 'brownie',
      name: 'Chocolate brownie',
      desc: 'Crackly top, fudgy middle, dark chocolate chunks.',
      img: asset(`img/food/brownie.webp`),
      price: 4.49,
      kcal: 410,
      tag: 'Bestseller',
      ...allergy('gluten egg milk soy', 'treenut peanut'),
    }),
    simple('desserts', {
      id: 'cookies',
      name: 'Chocolate chip cookies',
      desc: 'Baked in the morning, soft inside, sea salt on top.',
      img: asset(`img/food/cookies.webp`),
      kcal: 420,
      variants: [
        { id: '2', name: '2 pcs', price: 3.49 },
        { id: '4', name: '4 pcs', price: 5.99 },
      ],
      tag: 'To share',
      ...allergy('gluten egg milk soy', 'treenut peanut'),
    }),
    simple('desserts', {
      id: 'churros',
      name: 'Churros & chocolate dip',
      desc: 'Fried to order, cinnamon sugar, a pot of dark chocolate.',
      img: asset(`img/food/churros.webp`),
      kcal: 390,
      variants: [
        { id: '4', name: '4 pcs', price: 4.99 },
        { id: '8', name: '8 pcs', price: 8.49 },
      ],
      tag: 'Hot',
      ...allergy('gluten milk soy', 'egg treenut peanut'),
    }),
    simple('desserts', {
      id: 'cheesecake',
      name: 'New York cheesecake',
      desc: 'Dense, baked, biscuit base, strawberry on top.',
      img: asset(`img/food/cheesecake.webp`),
      price: 5.49,
      kcal: 460,
      tag: 'Local hero',
      ...allergy('gluten egg milk', 'treenut soy'),
    }),
    soft('vanilla', 'Vanilla', 'Real vanilla seeds, extra creamy.', '#f6ead0'),
    soft('chocolate', 'Chocolate', 'Dark cocoa, silky and cold.', '#6b3a20'),
    soft('strawberry', 'Strawberry', 'Ripe strawberry, pink all the way.', '#f1a4a6'),
    soft('twist', 'Twist', 'Vanilla and chocolate in one swirl.', '#b98a63'),
    shake('s-peri', 'Peri Peri seasoning', 'Bird’s eye chilli, lemon, garlic.', '', 'mustard'),
    shake('s-cheese', 'Cheese seasoning', 'Sharp cheddar powder.', 'milk', ''),
    shake('s-bbq', 'BBQ seasoning', 'Hickory smoke, brown sugar.', '', 'soy gluten mustard'),
    shake('s-mexican', 'Mexican seasoning', 'Cumin, ancho, lime.', '', 'mustard'),
    dip('d-mayo', 'Classic mayo', 'Thick, a little lemon.', 'egg mustard', '', '#f3ead2'),
    dip('d-chipotle', 'Chipotle mayo', 'Smoky, slow burn.', 'egg mustard', 'soy', '#dd8a5b'),
    dip('d-peri', 'Peri Peri sauce', 'Red chilli, lemon.', '', 'sulphite mustard', '#d2401a'),
    dip('d-garlic', 'Garlic mayo', 'Roast garlic, parsley.', 'egg mustard', 'milk', '#efe3bd'),
    dip('d-cheese', 'Cheese dip', 'Warm, melted cheddar.', 'milk', 'gluten', '#f0a930'),
    dip('d-bbq', 'BBQ sauce', 'Dark, sticky, smoky.', 'mustard', 'soy gluten sulphite', '#5f2413'),
    dip(
      'd-house',
      'Signature house sauce',
      'What goes on the burger, in a pot.',
      'egg mustard',
      'soy sulphite',
      '#e2895a',
    ),
    dip('d-mustard', 'Mustard sauce', 'Honeyed, wholegrain.', 'mustard', 'sulphite', '#d9a01c'),
  ])
    out[p.id] = p;
  return out;
}
const KEYS_I = ['cat', 'name', 'short', 'note', 'diet', 'price', 'kcal'];
const ingredients = () =>
  Object.fromEntries(
    Object.values(KIT).map((k) => [
      k.id,
      {
        id: k.id,
        ...Object.fromEntries(KEYS_I.map((x) => [x, k[x]])),
        state: 'on',
        ...allergy(...(A[k.id] || ['', ''])),
      },
    ]),
  );

/* ------------------------------------------------------------------ everything else */
const opt = (id, name, price, c = '', m = '', more = {}) => ({
  id,
  name,
  price,
  diet: 'veg',
  state: 'on',
  ...allergy(c, m),
  ...more,
});
export const DEFAULTS = {
  categories: [
    { id: 'burgers', name: 'Burgers', on: true, fixed: true },
    { id: 'fries', name: 'Fries', on: true, fixed: true },
    { id: 'drinks', name: 'Drinks', on: true, fixed: true },
    { id: 'sides', name: 'Sides', on: true, fixed: true },
    {
      id: 'seasonings',
      name: 'Seasonings',
      on: true,
      parent: 'sides',
      note: 'Shake it on. One sachet covers a medium fries.',
    },
    { id: 'dips', name: 'Sauces & dips', on: true, parent: 'sides', note: 'A small sachet, or a pot to dip in.' },
    { id: 'desserts', name: 'Desserts', on: true, title: 'Save room', note: 'Boxed to survive the ride home.' },
    {
      id: 'softserve',
      name: 'Soft serve bowls',
      on: true,
      parent: 'desserts',
      note: 'Swirled into a bowl. Pick a flavor, then pile things on.',
    },
    { id: 'combos', name: 'Combos', on: true, fixed: true },
    { id: 'kids', name: 'Kids', on: true, fixed: true },
  ],
  products: products(),
  ingredients: ingredients(),
  sizes: copy(SIZES_B),
  /* choices that go with a product. for: category or product ids. link: an extra that changes the 3D burger itself */
  groups: [
    {
      id: 'extras',
      name: 'Extras',
      title: 'Make it bigger',
      for: ['burgers'],
      max: 0,
      on: true,
      options: [
        opt('xcheese', 'Extra cheese', 1, 'milk', '', { link: 'cheese' }),
        opt('xpatty', 'Extra patty', 0, '', '', { link: 'patty' }),
        opt('xjalapeno', 'Jalapeños', 0, '', '', { link: 'jalapeno' }),
        opt('xpickles', 'Pickles', 0, '', '', { link: 'pickles' }),
        opt('xonions', 'Caramelized onions', 0, '', '', { link: 'caramel' }),
        opt('xsauce', 'Extra sauce on the side', 0.75, 'egg mustard', 'soy sulphite'),
      ],
    },
    {
      id: 'season',
      name: 'Seasoning',
      title: 'Season the fries?',
      for: ['fries', 'combos'],
      max: 2,
      on: true,
      options: [
        opt('peri', 'Peri Peri', 0.75, '', 'mustard'),
        opt('salt', 'Classic salt', 0),
        opt('cheese', 'Cheese', 0.75, 'milk'),
        opt('bbq', 'Smoky BBQ', 0.75, '', 'soy gluten mustard'),
        opt('mexican', 'Mexican spice', 0.75, '', 'mustard'),
      ],
    },
    {
      id: 'dip',
      name: 'Dip',
      title: 'Something to dip in?',
      for: ['fries', 'sides'],
      max: 3,
      on: true,
      options: [
        opt('mayo', 'Classic mayo', 1.19, 'egg mustard'),
        opt('chipotle', 'Chipotle mayo', 1.19, 'egg mustard', 'soy'),
        opt('garlic', 'Garlic mayo', 1.19, 'egg mustard', 'milk'),
        opt('cheese', 'Cheese dip', 1.19, 'milk', 'gluten'),
        opt('bbq', 'BBQ sauce', 1.19, 'mustard', 'soy gluten sulphite'),
        opt('house', 'House sauce', 1.19, 'egg mustard', 'soy sulphite'),
      ],
    },
    {
      id: 'topping',
      name: 'Topping',
      title: 'Pile it on',
      for: ['softserve'],
      ask: true,
      max: 4,
      on: true,
      options: [
        opt('cookiecream', 'Cookies & cream crumble', 0.99, 'gluten soy', 'milk'),
        opt('cookie', 'Chocolate chip cookie pieces', 0.99, 'gluten egg milk soy', 'treenut peanut'),
        opt('brownie', 'Brownie bites', 1.29, 'gluten egg milk soy', 'treenut peanut'),
        opt('sprinkles', 'Rainbow sprinkles', 0.59, '', 'soy gluten'),
        opt('chips', 'Chocolate chips', 0.79, 'soy', 'milk'),
        opt('peanuts', 'Roasted peanuts', 0.79, 'peanut', 'treenut'),
        opt('almonds', 'Toasted almonds', 0.99, 'treenut', 'peanut'),
        opt('berries', 'Fresh strawberries', 1.29),
        opt('cream', 'Whipped cream', 0.79, 'milk'),
      ],
    },
    {
      id: 'drizzle',
      name: 'Sauce',
      title: 'Pour something over',
      for: ['softserve'],
      ask: true,
      max: 2,
      on: true,
      options: [
        opt('fudge', 'Hot fudge', 0.79, 'milk soy'),
        opt('caramel', 'Salted caramel', 0.79, 'milk'),
        opt('strawberry', 'Strawberry sauce', 0.79, '', 'sulphite'),
      ],
    },
  ],
  /* what the bag suggests when nothing of that category is in it yet */
  suggest: ['fries', 'desserts', 'drinks'],
  allergens: {
    on: true,
    checked: false,
    list: ALLERGENS,
    note: 'Everything is made in one kitchen with shared fryers, grills and tools, so traces of any allergen are possible. If you have a serious allergy, call us before you order.',
  },
  loyalty: {
    on: true,
    title: 'Thanks for your first order',
    type: 'percent',
    value: 15,
    maxOff: 10,
    min: 15,
    days: 30,
    types: ['delivery', 'pickup', 'dinein'],
    members: false,
    every: 0,
  },
  tips: { on: true, amounts: [1, 2, 3], max: 50, note: 'All of it goes to your rider.' },
  ordering: {
    delivery: { on: true, fee: 0, freeOver: 0, min: 0 },
    pickup: { on: true },
    dinein: { on: true, tables: 20 },
    anytime: true,
    auto: true,
    lead: 15,
    step: 15,
    locations: [{ id: 'main', name: 'BUNBITE New York', address: '', on: true }],
  },
  chat: {
    on: true,
    quick: ['Where is my order?', 'How long will it take?', 'Have you picked up my order?', 'Are you nearby?'],
    riderQuick: ['Just picked it up', 'About 10 minutes away', 'I’m nearby', 'I’m at the door'],
  },
  shop: {
    brand: 'BUNBITE',
    currency: '$',
    ...Object.fromEntries(
      ['name', 'street', 'area', 'city', 'pin', 'phone', 'email', 'lat', 'lng', 'prepMinutes'].map((k) => [k, SHOP[k]]),
    ),
    hours: copy(SHOP.hours),
    tax: Math.round(TAX.rate * 10000) / 100,
  },
  content: { texts: {}, hidden: [] },
};
export const SECTIONS = Object.keys(DEFAULTS);
const MAPS = ['products', 'ingredients'],
  LISTS = ['categories', 'sizes', 'groups', 'suggest'];

/** DEFAULTS + the saved changes */
export function mergeCatalog(patch = {}) {
  const out = copy(DEFAULTS);
  for (const s of SECTIONS) {
    const p = patch?.[s];
    if (p === undefined || p === null) continue;
    if (LISTS.includes(s)) out[s] = copy(p);
    else if (MAPS.includes(s))
      for (const [id, v] of Object.entries(p)) {
        if (v?.gone) {
          if (!DEFAULTS[s][id]) continue;
          delete out[s][id];
          if (DEFAULTS[s][id].kind !== 'simple') out[s][id] = { ...copy(DEFAULTS[s][id]), state: 'off' };
        } else out[s][id] = { ...(out[s][id] || {}), ...copy(v), id };
      }
    else out[s] = { ...out[s], ...copy(p) };
  }
  // another brand name: it goes into every name that carries the old one ("BUNBITE Classic", "BUNBITE New York")
  const was = DEFAULTS.shop.brand,
    now = out.shop.brand;
  if (now && now !== was) {
    const sw = (o, ...ks) =>
      ks.forEach((k) => {
        if (typeof o[k] === 'string') o[k] = o[k].split(was).join(now);
      });
    for (const p of Object.values(out.products)) sw(p, 'name', 'desc');
    sw(out.shop, 'name');
    out.ordering.locations.forEach((l) => sw(l, 'name'));
  }
  return out;
}

/** the catalogue in use */
export const CAT = mergeCatalog();
for (const m of Object.values(MENU)) m.img = CAT.products[m.pid]?.img;
const origin = { kit: copy(KIT), bases: copy(BASES), combos: copy(COMBOS) };

export function applyCatalog(patch) {
  const c = mergeCatalog(patch || {});
  for (const k of Object.keys(CAT)) delete CAT[k];
  Object.assign(CAT, c);
  // ingredients
  for (const id of Object.keys(KIT)) if (!c.ingredients[id]) delete KIT[id];
  for (const g of Object.values(c.ingredients)) {
    const own = origin.kit[g.id],
      like = own || origin.kit[g.look];
    if (!like || like.cat !== g.cat) {
      delete KIT[g.id];
      continue;
    } // something new has to borrow a 3D model of its own kind
    KIT[g.id] = {
      ...copy(like),
      ...g,
      id: g.id,
      short: g.short || g.name,
      look: own ? undefined : g.look,
      ...(!own && { tag: ['New', g.short || g.name, g.note || ''], tagTop: ['08', g.short || g.name, g.note || ''] }),
    };
  }
  VEG_ORDER.splice(
    0,
    VEG_ORDER.length,
    ...Object.values(KIT)
      .filter((k) => k.cat === 'veg')
      .map((k) => k.id),
  );
  // sizes: always at least one
  SIZES_B.splice(0, SIZES_B.length, ...(c.sizes.some((s) => s.on !== false) ? c.sizes : DEFAULTS.sizes));
  // products
  const rest = {},
    P = c.products,
    zs = (p) => Object.fromEntries(['s', 'm', 'l'].map((z) => [z, p.variants.find((v) => v.id === z)?.price ?? 0]));
  for (const id of Object.keys(BASES)) if (!P[id]) delete BASES[id];
  for (const p of Object.values(P)) {
    if (p.kind === 'burger') {
      const r = { ...(origin.bases[p.id] || {}), ...p.recipe },
        gone = !KIT[r.main] || !KIT[r.bun];
      if (gone && !origin.bases[p.id]) {
        delete BASES[p.id];
        continue;
      }
      const parts = [r.main, r.cheese, ...(r.sauces || []), ...(r.veggies || [])].filter((x) => x && KIT[x]),
        dead = !KIT[r.main] || !KIT[r.main].state || KIT[r.main].state !== 'on';
      BASES[p.id] = {
        ...(origin.bases[p.id] ? copy(origin.bases[p.id]) : { short: p.name }),
        ...r,
        veggies: (r.veggies || []).filter((x) => KIT[x]),
        sauces: (r.sauces || []).filter((x) => KIT[x]),
        cheese: KIT[r.cheese] ? r.cheese : null,
        id: p.id,
        name: p.name,
        price: Number(p.price),
        kcal: Number(p.kcal) || 0,
        desc: p.desc,
        tag: p.tag,
        img: p.img,
        diet: parts.every((x) => KIT[x].diet === 'veg') && KIT[r.bun]?.diet === 'veg' ? 'veg' : 'nonveg',
        state: p.state === 'on' && dead ? 'out' : p.state,
        isNew: !origin.bases[p.id],
      };
      if (p.name !== DEFAULTS.products[p.id]?.name) BASES[p.id].short = p.name;
    } else if (p.id === 'fries') Object.assign(FRIES, { name: p.name, state: p.state, price: zs(p) });
    else if (DRINKS[p.id]) Object.assign(DRINKS[p.id], { name: p.name, state: p.state, price: zs(p) });
    else if (SIDES[p.id]) Object.assign(SIDES[p.id], { name: p.name, state: p.state, diet: p.diet, price: zs(p) });
    else if (COMBOS[p.id])
      Object.assign(COMBOS[p.id], { name: p.name, line: p.desc, state: p.state, price: Number(p.price) });
    else if (p.id === 'bitey') Object.assign(KIDS, { name: p.name, state: p.state, price: Number(p.price) });
    else rest[p.id] = p;
  }
  // a category that is switched off takes its products with it
  const off = new Set(c.categories.filter((x) => !x.on).map((x) => x.id));
  c.categories.forEach((x) => {
    if (off.has(x.parent)) off.add(x.id);
  });
  buildMenu(rest);
  for (const m of Object.values(MENU)) {
    m.img = P[m.pid]?.img;
    if (off.has(m.cat)) m.state = 'off';
  }
  // the shop
  CURRENCY.sign = c.shop.currency || '$';
  Object.assign(
    SHOP,
    Object.fromEntries(Object.entries(c.shop).filter(([k]) => !['tax', 'currency', 'brand'].includes(k))),
  );
  SHOP.brand = c.shop.brand;
  TAX.rate = c.shop.tax / 100;
  TAX.label = `Sales tax ${c.shop.tax}%`;
  return CAT;
}

/* ------------------------------------------------------------------ extras of a burger */
export const EXTRAS = () =>
  Object.fromEntries(
    CAT.groups
      .filter((g) => g.on && g.for.includes('burgers'))
      .flatMap((g) => g.options)
      .filter((o) => o.state === 'on')
      .map((o) => [o.id, o]),
  );
/** the ones that are counted here; an extra patty or jalapeños are part of the burger itself */
const loose = (o) => !o.link || o.link === 'cheese';
export const extrasPrice = (ids = []) => {
  const X = EXTRAS();
  return cents((ids || []).reduce((a, id) => a + (X[id] && loose(X[id]) ? Number(X[id].price) : 0), 0));
};
export const extraChanges = (ids = []) => {
  const X = EXTRAS();
  return (ids || [])
    .filter((id) => X[id] && loose(X[id]))
    .map((id) => ({ kind: 'add', cat: 'extra', id, label: X[id].name }));
};

/* ------------------------------------------------------------------ choices with fries, sides and trays (seasoning, dips) */
export const groupsFor = (id) => {
  const m = MENU[id];
  return !m || m.cat === 'burgers'
    ? []
    : CAT.groups.filter(
        (g) => g.on && g.options.some((o) => o.state === 'on') && (g.for.includes(m.cat) || g.for.includes(m.pid)),
      );
};
/** opts: ['season:peri', 'dip:mayo'] -> the options, only the ones that really go with this item */
export function optionsOf(id, opts = []) {
  const out = [],
    gs = groupsFor(id);
  for (const g of gs) {
    const picked = g.options.filter((o) => o.state === 'on' && opts.includes(`${g.id}:${o.id}`));
    out.push(
      ...(g.max ? picked.slice(0, g.max) : picked).map((o) => ({ ...o, key: `${g.id}:${o.id}`, group: g.name })),
    );
  }
  return out;
}

/* ------------------------------------------------------------------ allergens
   what is in something: { contains: Map(allergen -> [where]), may: Map(allergen -> [where]) }                                  */
const parts = (line) => {
  const c = line.custom,
    out = [],
    put = (x, name) => x && out.push([name || x.name, x.contains || [], x.may || []]),
    ing = (id) => put(KIT[id], KIT[id]?.name);
  const burger = (b) => {
    [b.bun, ...(b.sauces || []), b.main, b.cheese, ...(b.veggies || [])].filter(Boolean).forEach(ing);
    const X = EXTRAS();
    (b.extras || []).forEach((e) => X[e] && put(X[e]));
  };
  if (c) {
    burger(c);
    return out;
  }
  const m = MENU[line.id];
  if (!m) return out;
  const p = CAT.products[m.pid];
  if (m.cat === 'burgers' && BASES[m.pid]) burger(BASES[m.pid]);
  else if (COMBOS[m.pid]) {
    const t = COMBOS[m.pid];
    burger(BASES[t.burger]);
    put(CAT.products.fries);
    put(CAT.products[m.drink]);
    put(CAT.products[t.side[0]]);
  } else if (m.pid === 'bitey') {
    burger(KIDS.burgers[m.kid].build);
    put(CAT.products.fries);
    put(CAT.products[m.drink]);
  } else put(p);
  optionsOf(line.id, line.opts).forEach((o) => put(o));
  return out;
};
export function allergensOf(line) {
  const contains = new Map(),
    may = new Map(),
    add = (map, a, n) => map.set(a, [...new Set([...(map.get(a) || []), n])]);
  for (const [name, c, m] of parts(line)) {
    c.forEach((a) => add(contains, a, name));
    m.forEach((a) => add(may, a, name));
  }
  for (const a of contains.keys()) may.delete(a);
  return { contains, may };
}
export const allergenName = (id) => CAT.allergens.list.find((a) => a.id === id)?.name || id;
/** the visitor's allergies that this has: { has: [{id, where}], may: [...] } */
export function clash(line, mine = []) {
  const a = allergensOf(line),
    get = (map) => mine.filter((x) => map.has(x)).map((x) => ({ id: x, name: allergenName(x), where: map.get(x) }));
  return { has: get(a.contains), may: get(a.may) };
}

/* ------------------------------------------------------------------ in the browser: the last catalogue is used at once, api.js asks for the newest */
export const CACHE = 'bb:catalog';

if (typeof localStorage !== 'undefined' && typeof document !== 'undefined') {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE));
    applyCatalog(saved?.patch || {});
  } catch (e) {
    console.warn('catalogue', e);
    applyCatalog({});
  }
}
void CATS;
void item;
