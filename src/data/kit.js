/* The ingredient kit: every bun, protein, cheese, veggie and sauce a burger can be built from.
   One list used by the homepage controls, the customization page, prices, the bag and the 3D stack.

   To add an ingredient: model it in blender/parts.py, export it (parts_bake.export('veg_x')) and add a row here.
   - diet    'veg' | 'nonveg'
   - price   what it costs in a burger ($). BASE_PRICE + its ingredients = the menu price of every burger (the kids' size has a fixed amount off),
             so the same burger costs the same whichever one you started from. kcal adds up the same way
   - h       contact thickness in 3D units: how far it lifts the layer above (same numbers as parts.py CONTACT)
   - model   [file, node, seat]: file in assets/models (no extension), node inside it, and the height the node
             was modelled at (0 for the separate parts; the Classic's sauce, patty and cheddar live in classic.glb, already assembled).
             Veggies, paneer and halloumi are made of loose pieces that fall one by one (blender/pieces.py)
   - tag     the little spec on the homepage label: [big number, name, small note]                              */

export const CATS = [
  { id: 'bun', label: 'Bun', word: 'Bun', title: 'Pick your bun', hint: 'One bun. It holds everything together.' },
  {
    id: 'veg',
    label: 'Veggies',
    word: 'Fresh',
    title: 'Pile on the greens',
    hint: 'Up to six. Tap again to take one off.',
  },
  {
    id: 'sauce',
    label: 'Sauce',
    word: 'Sauce',
    title: 'Get saucy',
    hint: 'Up to two: one on the base, one under the lid.',
  },
  {
    id: 'main',
    label: 'Protein',
    word: 'Fire',
    title: 'The main event',
    hint: 'One protein. Stack it single or double.',
  },
];
/** money without the rounding noise of adding fractions */
export const cents = (n) => Math.round(n * 100) / 100;
export const MAX_VEG = 6,
  MAX_SAUCE = 2,
  BASE_PRICE = 2.99;

const C = 'classic'; // classic.glb: the Classic's sauce, patty, cheddar and the plate
const P = (f) => `parts/${f}`;

/* overall burger size. Price, energy and how big it is drawn. Changed in the admin panel (catalog.js puts the saved ones in here) */
export const SIZES_B = [
  { id: 'regular', name: 'Regular', note: 'The size it was made for', price: 0, kcal: 1, scale: 1, on: true },
  { id: 'large', name: 'Large', note: 'About a third more', price: 2.5, kcal: 1.35, scale: 1.09, on: true },
  { id: 'xl', name: 'Extra Large', note: 'Bring both hands', price: 4.5, kcal: 1.7, scale: 1.18, on: true },
];

export const KIT = {
  // ------------------------------------------------------------------ buns
  brioche: {
    cat: 'bun',
    name: 'Sesame brioche',
    short: 'Brioche',
    note: 'Butter-toasted, soft crumb',
    diet: 'veg',
    price: 1,
    kcal: 200,
    h: 0.44,
    heel: [P('bun_brioche'), 'heel', 0, 'bun_bottom'],
    crown: [P('bun_brioche'), 'crown', 0, 'bun_top'],
    dot: '#c98a45',
    tag: ['01', 'Brioche heel', 'Butter-toasted · 2 min'],
    tagTop: ['08', 'Sesame crown', 'Butter-glazed brioche'],
  },
  charcoal: {
    cat: 'bun',
    name: 'Charcoal brioche',
    short: 'Charcoal',
    note: 'Smoky-dark, white sesame',
    diet: 'veg',
    price: 1.75,
    kcal: 210,
    h: 0.44,
    heel: [P('bun_charcoal'), 'heel', 0, 'charcoal'],
    crown: [P('bun_charcoal'), 'crown', 0, 'charcoal'],
    dot: '#2b2522',
    tag: ['02', 'Charcoal heel', 'Activated charcoal'],
    tagTop: ['08', 'Charcoal crown', 'White sesame'],
  },
  pretzel: {
    cat: 'bun',
    name: 'Pretzel bun',
    short: 'Pretzel',
    note: 'Deep-baked, hand-scored, sea salt',
    diet: 'veg',
    price: 1.75,
    kcal: 230,
    h: 0.44,
    heel: [P('bun_pretzel'), 'heel', 0, 'bun_bottom'],
    crown: [P('bun_pretzel'), 'crown', 0, 'pretzel_top'],
    dot: '#6d300f',
    tag: ['03', 'Pretzel heel', 'Dark-baked · chewy'],
    tagTop: ['08', 'Pretzel crown', 'Hand-scored · sea salt'],
  },
  multigrain: {
    cat: 'bun',
    name: 'Seeded multigrain',
    short: 'Multigrain',
    note: 'Oats, pumpkin and sunflower seeds',
    diet: 'veg',
    price: 1.5,
    kcal: 190,
    h: 0.44,
    heel: [P('bun_multigrain'), 'heel', 0, 'bun_matte'],
    crown: [P('bun_multigrain'), 'crown', 0, 'bun_matte'],
    dot: '#9a6a38',
    tag: ['04', 'Multigrain heel', 'Stone-ground'],
    tagTop: ['08', 'Seeded crown', 'Oats · pumpkin seeds'],
  },

  // ------------------------------------------------------------------ veggies (listed in stacking order, bottom to top)
  lettuce: {
    cat: 'veg',
    name: 'Butterhead lettuce',
    short: 'Butterhead',
    note: 'Hand-torn, cold and crisp',
    diet: 'veg',
    price: 0.5,
    kcal: 5,
    h: 0.085,
    model: [P('veg_lettuce'), 'part', 0, 'lettuce'],
    dot: '#8fbf45',
    leaf: true,
    tag: ['03', 'Butterhead', 'Hand-torn'],
  },
  rocket: {
    cat: 'veg',
    name: 'Wild rocket',
    short: 'Rocket',
    note: 'Peppery leaves',
    diet: 'veg',
    price: 0.75,
    kcal: 5,
    h: 0.06,
    model: [P('veg_rocket'), 'part', 0, 'rocket'],
    dot: '#3f7a2a',
    leaf: true,
    tag: ['20g', 'Wild rocket', 'Peppery'],
  },
  pickles: {
    cat: 'veg',
    name: 'House pickles',
    short: 'Pickles',
    note: 'Crinkle-cut, dill brine',
    diet: 'veg',
    price: 0.5,
    kcal: 5,
    h: 0.07,
    model: [P('veg_pickles'), 'part', 0, 'pickles'],
    dot: '#8c9a3a',
    tag: ['3d', 'House pickles', 'Dill brine'],
  },
  mushroom: {
    cat: 'veg',
    name: 'Seared mushrooms',
    short: 'Mushroom',
    note: 'Browned in butter',
    diet: 'veg',
    price: 1,
    kcal: 30,
    h: 0.075,
    model: [P('veg_mushroom'), 'part', 0, 'mushroom'],
    dot: '#b98447',
    tag: ['4mm', 'Seared mushroom', 'Browned in butter'],
  },
  pepper: {
    cat: 'veg',
    name: 'Roast red pepper',
    short: 'Red pepper',
    note: 'Fire-blistered strips',
    diet: 'veg',
    price: 0.75,
    kcal: 22,
    h: 0.085,
    model: [P('veg_pepper'), 'part', 0, 'roast_pepper'],
    dot: '#c62d10',
    tag: ['300°', 'Roast red pepper', 'Fire-blistered'],
  },
  tomato: {
    cat: 'veg',
    name: 'Vine tomato',
    short: 'Tomato',
    note: 'Sliced to order, sea salt',
    diet: 'veg',
    price: 0.5,
    kcal: 8,
    h: 0.12,
    model: [P('veg_tomato'), 'part', 0, 'tomato'],
    dot: '#d4301f',
    tag: ['5mm', 'Vine tomato', 'Sea salt'],
  },
  onion: {
    cat: 'veg',
    name: 'Red onion',
    short: 'Red onion',
    note: 'Shaved thin, raw',
    diet: 'veg',
    price: 0.5,
    kcal: 12,
    h: 0.075,
    model: [P('veg_onion'), 'part', 0, 'onion_ring'],
    dot: '#9a4a86',
    tag: ['Raw', 'Red onion', 'Shaved thin'],
  },
  jalapeno: {
    cat: 'veg',
    name: 'Charred jalapeño',
    short: 'Jalapeño',
    note: 'Proper heat',
    diet: 'veg',
    price: 0.5,
    kcal: 10,
    h: 0.06,
    model: [P('veg_jalapeno'), 'part', 0, 'jalapeno'],
    dot: '#4d8a2c',
    tag: ['Hot', 'Jalapeño', 'Charred'],
  },
  avocado: {
    cat: 'veg',
    name: 'Ripe avocado',
    short: 'Avocado',
    note: 'Fanned, lime and salt',
    diet: 'veg',
    price: 2,
    kcal: 90,
    h: 0.1,
    model: [P('veg_avocado'), 'part', 0, 'avocado'],
    dot: '#b7c653',
    tag: ['Half', 'Ripe avocado', 'Lime · salt'],
  },
  shallots: {
    cat: 'veg',
    name: 'Crispy shallots',
    short: 'Shallots',
    note: 'Fried golden',
    diet: 'veg',
    price: 1,
    kcal: 90,
    h: 0.1,
    model: [P('veg_shallots'), 'part', 0, 'shallots'],
    dot: '#cf8f35',
    tag: ['Crisp', 'Crispy shallots', 'Fried golden'],
  },
  caramel: {
    cat: 'veg',
    name: 'Caramelized onions',
    short: 'Sweet onions',
    note: 'Cooked slow, dark and sweet',
    diet: 'veg',
    price: 1,
    kcal: 45,
    h: 0.08,
    model: [P('veg_caramel'), 'part', 0, 'shallots'],
    dot: '#8a4a1c',
    tag: ['45m', 'Caramelized onions', 'Slow and sweet'],
  },

  // ------------------------------------------------------------------ sauces
  smoke: {
    cat: 'sauce',
    name: 'House smoke sauce',
    short: 'Smoke sauce',
    note: 'Charred tomato, smoked paprika',
    diet: 'veg',
    price: 0.5,
    kcal: 45,
    h: 0.045,
    model: [C, 'layer_sauce', 0.44, 'sauce'],
    dot: '#c9461a',
    tag: ['30ml', 'Smoke sauce', 'Charred tomato'],
  },
  aioli: {
    cat: 'sauce',
    name: 'Basil aioli',
    short: 'Basil aioli',
    note: 'Basil, lemon, garlic',
    diet: 'veg',
    price: 0.5,
    kcal: 90,
    h: 0.045,
    model: [P('sauce_aioli'), 'part', 0, 'aioli'],
    dot: '#c3cf7a',
    tag: ['30ml', 'Basil aioli', 'Basil · lemon'],
  },
  chipotle: {
    cat: 'sauce',
    name: 'Chipotle',
    short: 'Chipotle',
    note: 'Smoked chilli, slow burn',
    diet: 'veg',
    price: 0.5,
    kcal: 85,
    h: 0.045,
    model: [P('sauce_chipotle'), 'part', 0, 'sauce'],
    dot: '#8f2c10',
    tag: ['30ml', 'Chipotle', 'Slow burn'],
  },
  mustard: {
    cat: 'sauce',
    name: 'Wholegrain mustard',
    short: 'Mustard',
    note: 'Honeyed, squeezed in a zigzag',
    diet: 'veg',
    price: 0.5,
    kcal: 25,
    h: 0.055,
    model: [P('sauce_mustard'), 'part', 0, 'mustard'],
    dot: '#dd9f17',
    tag: ['20ml', 'Grain mustard', 'Honeyed'],
  },
  garlic: {
    cat: 'sauce',
    name: 'Roast garlic cream',
    short: 'Garlic cream',
    note: 'Slow-roast garlic, parsley',
    diet: 'veg',
    price: 0.75,
    kcal: 95,
    h: 0.055,
    model: [P('sauce_garlic'), 'part', 0, 'aioli'],
    dot: '#f1e6cb',
    tag: ['35ml', 'Garlic cream', 'Slow-roasted'],
  },

  // ------------------------------------------------------------------ proteins
  beef: {
    cat: 'main',
    name: 'Dry-aged chuck',
    short: 'Dry-aged chuck',
    note: '180 g, aged 28 days, hard sear',
    diet: 'nonveg',
    price: 5,
    kcal: 270,
    h: 0.42,
    model: [C, 'layer_patty', 0.485, 'patty'],
    dot: '#5c3420',
    tag: ['180g', 'Dry-aged chuck', '28 days'],
  },
  chicken: {
    cat: 'main',
    name: 'Crispy chicken',
    short: 'Crispy chicken',
    note: 'Buttermilk brined, shaggy crust',
    diet: 'nonveg',
    price: 4.5,
    kcal: 310,
    h: 0.43,
    model: [P('protein_chicken'), 'part', 0, 'chicken'],
    dot: '#c9862f',
    tag: ['150g', 'Crispy chicken', '12 h buttermilk'],
  },
  smash: {
    cat: 'main',
    name: 'Smashed patty',
    short: 'Smashed patty',
    note: '120 g, lacy crunchy edges',
    diet: 'nonveg',
    price: 3.25,
    kcal: 234,
    h: 0.24,
    model: [P('protein_smash'), 'part', 0, 'patty'],
    dot: '#7a4a2e',
    tag: ['120g', 'Smashed patty', 'Lacy edges'],
  },
  paneer: {
    cat: 'main',
    name: 'Tandoori paneer',
    short: 'Paneer',
    note: 'Turmeric-chilli marinade, charred',
    diet: 'veg',
    price: 4,
    kcal: 225,
    h: 0.385,
    model: [P('protein_paneer'), 'part', 0, 'paneer'],
    dot: '#dd8d14',
    tag: ['140g', 'Tandoori paneer', 'Charred edges'],
  },
  halloumi: {
    cat: 'main',
    name: 'Grilled halloumi',
    short: 'Halloumi',
    note: 'Thick-cut, seared golden',
    diet: 'veg',
    price: 4.5,
    kcal: 215,
    h: 0.34,
    model: [P('protein_halloumi'), 'part', 0, 'halloumi'],
    dot: '#ead3a0',
    tag: ['130g', 'Grilled halloumi', 'Seared golden'],
  },
  aloo: {
    cat: 'main',
    name: 'Crispy aloo patty',
    short: 'Aloo patty',
    note: 'Potato, peas, golden crumb',
    diet: 'veg',
    price: 3,
    kcal: 230,
    h: 0.37,
    model: [P('protein_aloo'), 'part', 0, 'aloo'],
    dot: '#df9e35',
    tag: ['150g', 'Crispy aloo patty', 'Golden crumb'],
  },

  // ------------------------------------------------------------------ cheese (draped over the protein it sits on)
  cheddar: {
    cat: 'cheese',
    name: 'Aged cheddar',
    short: 'Cheddar',
    note: '12 months, melted to drape',
    diet: 'veg',
    price: 1,
    kcal: 80,
    h: 0.05,
    dot: '#f2a62c',
    tag: ['12mo', 'Aged cheddar', 'Melted to drape'],
  },
  jack: {
    cat: 'cheese',
    name: 'Pepper jack',
    short: 'Pepper jack',
    note: 'Creamy, chilli flecks',
    diet: 'veg',
    price: 1.25,
    kcal: 90,
    h: 0.05,
    dot: '#f1e0b0',
    tag: ['6wk', 'Pepper jack', 'Chilli flecks'],
  },
};
for (const [id, k] of Object.entries(KIT)) k.id = id;
export const part = (id) => KIT[id];
/** what can be chosen now: ingredients that are sold out or hidden (admin panel) are left out */
export const byCat = (cat) => Object.values(KIT).filter((k) => k.cat === cat && k.state !== 'out' && k.state !== 'off');
export const VEG_ORDER = byCat('veg').map((k) => k.id);

/** the 3D source of a cheese slice: it is shaped to the protein underneath */
const like = (id) => KIT[id]?.look || id; // an ingredient added in the admin panel borrows the 3D model of another one
export const cheeseModel = (c, m) => shaped(like(c), like(m));
const shaped = (cheese, main) =>
  cheese === 'cheddar' && main === 'beef'
    ? [C, 'layer_cheese', 0.485, 'cheese']
    : [P(`cheese_${cheese}_${main}`), 'part', 0, cheese === 'cheddar' ? 'cheese' : 'jack'];

/* ------------------------------------------------------------------ the burgers, as starting points
   `bed`: leafy greens go under the protein (Smoke & Fire, Garden) instead of on top
   `small`: a kids' size. Same ingredients, smaller: { scale: how big it is drawn, off: taken off the price, kcal: share of the energy }
   desc / tag / word / bg: how the burgers page and the menu introduce it (one place, so both always agree)              */
export const BASES = {
  classic: {
    id: 'classic',
    name: 'BUNBITE Classic',
    short: 'Classic',
    price: 11.99,
    kcal: 620,
    diet: 'nonveg',
    bun: 'brioche',
    sauces: ['smoke'],
    main: 'beef',
    qty: 1,
    cheese: 'cheddar',
    veggies: ['lettuce', 'tomato', 'onion'],
    bed: false,
  },
  garden: {
    id: 'garden',
    name: 'Garden Stack',
    short: 'Garden Stack',
    price: 10.99,
    kcal: 540,
    diet: 'veg',
    bun: 'brioche',
    sauces: ['aioli'],
    main: 'halloumi',
    qty: 1,
    cheese: null,
    veggies: ['rocket', 'pepper', 'tomato'],
    bed: true,
  },
  double: {
    id: 'double',
    name: 'Double Smash',
    short: 'Double Smash',
    price: 13.99,
    kcal: 890,
    diet: 'nonveg',
    bun: 'brioche',
    sauces: ['smoke'],
    main: 'smash',
    qty: 2,
    cheese: 'cheddar',
    veggies: ['pickles', 'onion'],
    bed: false,
  },
  paneer: {
    id: 'paneer',
    name: 'Tandoori Stack',
    short: 'Tandoori Stack',
    price: 11.49,
    kcal: 560,
    diet: 'veg',
    bun: 'multigrain',
    sauces: ['garlic'],
    main: 'paneer',
    qty: 1,
    cheese: null,
    veggies: ['lettuce', 'pepper', 'onion', 'jalapeno'],
    bed: true,
  },
  fire: {
    id: 'fire',
    name: 'Smoke & Fire',
    short: 'Smoke & Fire',
    price: 13.49,
    kcal: 760,
    diet: 'nonveg',
    bun: 'charcoal',
    sauces: ['chipotle'],
    main: 'beef',
    qty: 1,
    cheese: 'jack',
    veggies: ['lettuce', 'jalapeno', 'shallots'],
    bed: true,
  },
  aloo: {
    id: 'aloo',
    name: 'Bombay Crunch',
    short: 'Bombay Crunch',
    price: 9.99,
    kcal: 620,
    diet: 'veg',
    bun: 'brioche',
    sauces: ['chipotle'],
    main: 'aloo',
    qty: 1,
    cheese: 'cheddar',
    veggies: ['lettuce', 'tomato', 'onion'],
    bed: false,
  },
  forest: {
    id: 'forest',
    name: 'Forest Melt',
    short: 'Forest Melt',
    price: 12.99,
    kcal: 665,
    diet: 'veg',
    bun: 'pretzel',
    sauces: ['garlic'],
    main: 'halloumi',
    qty: 1,
    cheese: 'jack',
    veggies: ['rocket', 'mushroom'],
    bed: true,
  },
  little: {
    id: 'little',
    name: 'Little Stack',
    short: 'Little Stack',
    price: 6.99,
    kcal: 390,
    diet: 'nonveg',
    small: { scale: 0.8, off: 1.75, kcal: 0.7 },
    bun: 'brioche',
    sauces: ['smoke'],
    main: 'smash',
    qty: 1,
    cheese: 'cheddar',
    veggies: [],
    bed: false,
  },
};
/** the green dot / brown triangle every food card carries */
export const DIET = { veg: 'Veg', nonveg: 'Non-Veg' };
export const dietMark = (diet, cls = 'size-[18px]') =>
  diet === 'veg'
    ? `<svg viewBox="0 0 20 20" class="${cls} shrink-0" role="img" aria-label="Veg"><rect x="1.2" y="1.2" width="17.6" height="17.6" rx="3" fill="#f4ecdd" stroke="#1d7a3c" stroke-width="2.2"/><circle cx="10" cy="10" r="4.4" fill="#1d7a3c"/></svg>`
    : `<svg viewBox="0 0 20 20" class="${cls} shrink-0" role="img" aria-label="Non-Veg"><rect x="1.2" y="1.2" width="17.6" height="17.6" rx="3" fill="#f4ecdd" stroke="#a3271b" stroke-width="2.2"/><path d="M10 5.2l5 8.8H5z" fill="#a3271b"/></svg>`;

/* ------------------------------------------------------------------ the stack: a build -> its layers, bottom to top
   key: stays the same while a layer stays the same (the 3D engine animates only what changed)
   group: which homepage section drops it (heel, sauce, main, veg, crown)                                  */
export function layersOf(b) {
  const out = [];
  let y = 0;
  const add = (key, group, id, model, h) => {
    out.push({ key, group, id, model, y, h });
    y += h;
  };
  const bun = KIT[b.bun],
    greens = VEG_ORDER.filter((v) => b.veggies.includes(v));
  add(`heel:${b.bun}`, 'heel', b.bun, bun.heel, bun.h);
  if (b.sauces[0]) add(`sauce:${b.sauces[0]}`, 'sauce', b.sauces[0], KIT[b.sauces[0]].model, KIT[b.sauces[0]].h);
  const under = b.bed ? greens.filter((v) => KIT[v].leaf) : [];
  under.forEach((v) => add(`veg:${v}`, 'main', v, KIT[v].model, KIT[v].h));
  for (let i = 0; i < b.qty; i++) {
    const m = KIT[b.main];
    add(`main${i}:${b.main}`, 'main', b.main, m.model, 0); // the cheese is modelled on the protein's own seat
    if (b.cheese) {
      add(`cheese${i}:${b.cheese}:${b.main}`, 'main', b.cheese, cheeseModel(b.cheese, b.main), 0);
      if (!i && b.extras?.includes('xcheese')) {
        y += 0.055;
        add(`more${i}:${b.cheese}:${b.main}`, 'main', b.cheese, cheeseModel(b.cheese, b.main), 0);
      }
      y += m.h + KIT[b.cheese].h;
    } else y += m.h + 0.012;
  }
  greens.filter((v) => !under.includes(v)).forEach((v) => add(`veg:${v}`, 'veg', v, KIT[v].model, KIT[v].h));
  if (b.sauces[1]) add(`lid:${b.sauces[1]}`, 'crown', b.sauces[1], KIT[b.sauces[1]].model, KIT[b.sauces[1]].h);
  add(`crown:${b.bun}`, 'crown', b.bun, bun.crown, 0);
  out.height = y; // where the crown sits
  return out;
}
