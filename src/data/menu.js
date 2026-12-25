/* The menu: one list used by the menu pages, the bag, the receipt, the order page and tracking.
   The numbers here are the starting point. What the restaurant changes in the admin panel comes on top of it (catalog.js).
   Burgers come from kit.js. Fries, drinks and sides have three sizes; every size is its own item: "fries-m", "cola-l", "onion-s".
   diet: 'veg' | 'nonveg'. extras: lines printed under the item on the receipt (free). incl: what is inside a meal            */
import { BASES, cents } from './kit.js';

export const SIZES = { s: 'Small', m: 'Medium', l: 'Large' };
export const FRIES = {
  id: 'fries',
  name: 'Hand-cut fries',
  diet: 'veg',
  price: { s: 3.99, m: 4.99, l: 5.99 },
  kcal: { s: 230, m: 340, l: 470 },
  note: { s: 'One layer of hungry', m: 'Two layers. Sharing is optional', l: 'Three layers. Bring a friend' },
};
export const DRINKS = {
  cola: { id: 'cola', name: 'Cola', diet: 'veg', bg: '#f2b32a', theme: 'light' },
  lime: { id: 'lime', name: 'Fresh lime soda', diet: 'veg', bg: '#c8231b', theme: 'dark' },
  orange: { id: 'orange', name: 'Orange fizz', diet: 'veg', bg: '#1f4a33', theme: 'dark' },
};
export const DRINK_PRICE = { s: 2.49, m: 2.99, l: 3.49 },
  DRINK_ML = { s: 300, m: 450, l: 600 };
/* pcs: pieces per size (the 3D model shows exactly that many) */
export const SIDES = {
  onion: {
    id: 'onion',
    name: 'Onion rings',
    diet: 'veg',
    price: { s: 4.49, m: 5.99, l: 7.99 },
    pcs: { s: 4, m: 6, l: 9 },
    kcal: 62,
    dip: 'Garlic cream',
    note: 'Thick-cut onion in a craggy crumb',
  },
  moz: {
    id: 'moz',
    name: 'Mozzarella sticks',
    diet: 'veg',
    price: { s: 5.49, m: 7.49, l: 9.99 },
    pcs: { s: 4, m: 6, l: 9 },
    kcal: 85,
    dip: 'Smoke sauce',
    note: 'Herb crumb outside, a long pull inside',
  },
  jalapeno: {
    id: 'jalapeno',
    name: 'Jalapeño cheese bites',
    diet: 'veg',
    price: { s: 4.99, m: 6.99, l: 9.49 },
    pcs: { s: 4, m: 6, l: 9 },
    kcal: 58,
    dip: 'Garlic cream',
    note: 'Molten cheddar, green heat',
  },
  nuggets: {
    id: 'nuggets',
    name: 'Chicken nuggets',
    diet: 'nonveg',
    price: { s: 4.99, m: 7.49, l: 9.99 },
    pcs: { s: 4, m: 6, l: 9 },
    kcal: 48,
    dip: 'Honey mustard',
    note: 'Tender chicken, golden batter',
  },
  popcorn: {
    id: 'popcorn',
    name: 'Popcorn chicken',
    diet: 'nonveg',
    price: { s: 5.49, m: 7.49, l: 9.99 },
    pcs: { s: 9, m: 14, l: 20 },
    kcal: 24,
    dip: 'Chipotle',
    note: 'Bite-size, extra crunchy',
  },
  strips: {
    id: 'strips',
    name: 'Chicken strips',
    diet: 'nonveg',
    price: { s: 5.99, m: 7.99, l: 10.99 },
    pcs: { s: 3, m: 4, l: 6 },
    kcal: 118,
    dip: 'Smoke sauce',
    note: 'Whole fillet strips, shaggy crust',
  },
};
/* Stack Trays: burger + fries + drink + side + dip in one box */
export const COMBOS = {
  'combo-classic': {
    id: 'combo-classic',
    name: 'Classic Tray',
    burger: 'classic',
    fries: 'm',
    drink: ['cola', 'm'],
    side: ['nuggets', 's'],
    price: 20.99,
    bg: '#f2b32a',
    theme: 'light',
    line: 'The one that started it all, with everything it asks for.',
  },
  'combo-garden': {
    id: 'combo-garden',
    name: 'Garden Tray',
    burger: 'garden',
    fries: 'm',
    drink: ['lime', 'm'],
    side: ['jalapeno', 's'],
    price: 19.99,
    bg: '#1f4a33',
    theme: 'dark',
    line: 'Grilled halloumi, green heat and a sharp lime soda.',
  },
  'combo-fire': {
    id: 'combo-fire',
    name: 'Fire Tray',
    burger: 'fire',
    fries: 'l',
    drink: ['cola', 'l'],
    side: ['popcorn', 's'],
    price: 23.99,
    bg: '#151110',
    theme: 'dark',
    line: 'Charcoal bun, large everything. For people who skip lunch.',
  },
  'combo-bombay': {
    id: 'combo-bombay',
    name: 'Bombay Tray',
    burger: 'aloo',
    fries: 'm',
    drink: ['orange', 'm'],
    side: ['onion', 's'],
    price: 18.99,
    bg: '#f2b32a',
    theme: 'light',
    line: 'Crispy aloo, onion rings and orange fizz. All veg.',
  },
};
/* Bitey, the kids' box: one little burger, small fries, small drink, one toy */
export const TOYS = {
  zing: {
    id: 'zing',
    name: 'Zing',
    kind: 'Creature 01',
    line: 'Hatched from a jalapeño. Mostly polite.',
    tag: 'Fantasy creature',
  },
  buggy: {
    id: 'buggy',
    name: 'Bun Buggy',
    kind: 'Racer',
    line: 'Tomato wheels, lettuce suspension. Goes zoom.',
    tag: 'Mini car',
  },
  fizz: {
    id: 'fizz',
    name: 'Fizz',
    kind: 'Creature 02',
    line: 'A soda octopus. Wears a lid so the bubbles stay in.',
    tag: 'Fantasy creature',
  },
  sir: {
    id: 'sir',
    name: 'Sir Stacks',
    kind: 'Hero',
    line: 'Knight of the Round Bun. Cheese shield, olive lance.',
    tag: 'Action figure',
  },
  snail: {
    id: 'snail',
    name: 'Wedge',
    kind: 'Creature 03',
    line: 'A snail who moved into a wheel of cheese.',
    tag: 'Fantasy creature',
  },
  seed: {
    id: 'seed',
    name: 'Mystery Seed',
    kind: 'Surprise',
    line: 'Pop the capsule. Somebody is inside.',
    tag: 'Surprise toy',
  },
};
export const KIDS = {
  price: 8.99,
  burgers: {
    little: {
      id: 'little',
      name: 'Little Stack',
      diet: 'nonveg',
      line: 'Smashed patty, cheddar, soft bun',
      build: BASES.little,
    },
    aloo: {
      id: 'aloo',
      name: 'Little Aloo',
      diet: 'veg',
      line: 'Crispy aloo patty, cheddar, soft bun',
      build: { ...BASES.little, id: 'littlealoo', diet: 'veg', main: 'aloo' },
    },
  },
};

/* ------------------------------------------------------------------ every orderable item, by id
   Filled by buildMenu(), again whenever the catalogue changes (catalog.js). pid: the product it belongs to, cat: its category   */
export const MENU = {};
const add = (o) => {
  MENU[o.id] = { extras: [], state: 'on', pid: o.id, ...o };
};
const FREE = {
  classic: ['Smoke sauce', 'House pickles'],
  double: ['Double cheddar', 'Smoke sauce'],
  fire: ['Charred jalapeño', 'Chipotle'],
  garden: ['Basil aioli', 'Rocket'],
  paneer: ['Garlic cream', 'Lime wedge'],
  aloo: ['Chipotle', 'House pickles'],
  forest: ['Garlic cream', 'Rocket'],
  little: ['Smoke sauce'],
};
const inside = (c, drink) => [
  BASES[c.burger].name,
  `Fries · ${SIZES[c.fries]}`,
  `${DRINKS[drink].name} · ${SIZES[c.drink[1]]}`,
  `${SIDES[c.side[0]].name} · ${SIDES[c.side[0]].pcs[c.side[1]]} pcs`,
  `${SIDES[c.side[0]].dip} dip`,
];
/** what the parts of a tray cost one by one */
export const comboWorth = (c) =>
  cents(
    BASES[c.burger].price +
      FRIES.price[c.fries] +
      (DRINKS[c.drink[0]].price || DRINK_PRICE)[c.drink[1]] +
      SIDES[c.side[0]].price[c.side[1]],
  );
export const comboDiet = (c) => (BASES[c.burger].diet === 'veg' && SIDES[c.side[0]].diet === 'veg' ? 'veg' : 'nonveg');
export const comboParts = inside;
export const comboId = (c, drink) => (drink === c.drink[0] ? c.id : `${c.id}-${drink}`);
export const kidsId = (burger, drink, toy) => `bitey-${burger}-${drink}-${toy}`;
/** a sold out part makes the whole meal sold out */
const worst = (...x) => (x.includes('off') || x.includes('out') ? 'out' : 'on');
/** simple: the products that are not 3D models with their own code (desserts, dips, seasonings, everything added in the admin panel) */
export function buildMenu(simple = {}) {
  for (const k of Object.keys(MENU)) delete MENU[k];
  for (const b of Object.values(BASES))
    add({
      id: b.id,
      name: b.name,
      price: b.price,
      diet: b.diet,
      extras: FREE[b.id] || [],
      cat: 'burgers',
      state: b.state || 'on',
    });
  for (const z of ['s', 'm', 'l']) {
    add({
      id: `fries-${z}`,
      pid: 'fries',
      cat: 'fries',
      name: `${FRIES.short || 'Fries'} · ${SIZES[z]}`,
      price: FRIES.price[z],
      diet: 'veg',
      state: FRIES.state,
    });
    for (const d of Object.values(DRINKS))
      add({
        id: `${d.id}-${z}`,
        pid: d.id,
        cat: 'drinks',
        name: `${d.name} · ${SIZES[z]}`,
        price: (d.price || DRINK_PRICE)[z],
        diet: 'veg',
        state: d.state,
      });
    for (const s of Object.values(SIDES))
      add({
        id: `${s.id}-${z}`,
        pid: s.id,
        cat: 'sides',
        name: `${s.name} · ${s.pcs[z]} pcs`,
        price: s.price[z],
        diet: s.diet,
        extras: [`${s.dip} dip`],
        state: s.state,
      });
  }
  for (const c of Object.values(COMBOS))
    for (const d of Object.keys(DRINKS))
      add({
        id: comboId(c, d),
        pid: c.id,
        cat: 'combos',
        name: c.name,
        price: c.price,
        diet: comboDiet(c),
        extras: inside(c, d),
        incl: true,
        drink: d,
        state:
          c.state && c.state !== 'on'
            ? c.state
            : worst(BASES[c.burger].state, FRIES.state, DRINKS[d].state, SIDES[c.side[0]].state),
      });
  for (const b of Object.values(KIDS.burgers))
    for (const d of Object.keys(DRINKS))
      for (const t of Object.values(TOYS))
        add({
          id: kidsId(b.id, d, t.id),
          pid: 'bitey',
          cat: 'kids',
          name: KIDS.name || 'Bitey Box',
          price: KIDS.price,
          diet: b.diet,
          extras: [b.name, 'Fries · Small', `${DRINKS[d].name} · Small`, `Toy: ${t.name}`],
          incl: true,
          kid: b.id,
          drink: d,
          state: KIDS.state && KIDS.state !== 'on' ? KIDS.state : worst(FRIES.state, DRINKS[d].state),
        });
  for (const p of Object.values(simple)) {
    const base = {
      pid: p.id,
      cat: p.cat,
      diet: p.diet || 'veg',
      state: p.state,
      img: p.img,
      desc: p.desc,
      simple: true,
    };
    if (p.variants?.length)
      for (const v of p.variants)
        add({ ...base, id: `${p.id}-${v.id}`, name: `${p.name} · ${v.name}`, price: v.price });
    else add({ ...base, id: p.id, name: p.name, price: p.price });
  }
}
buildMenu();

export const item = (id) => MENU[id] || MENU.classic;
export const CURRENCY = { sign: '$' };
export const money = (n) =>
  `${CURRENCY.sign}${(Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
