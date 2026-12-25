/* The burger being customised: one shared state for the homepage, the burgers page and the customization page.
   - lives in memory while you move between pages and in localStorage, so it survives a refresh, the
     login page or closing the tab
   - every change goes through update(): it is cleaned up (limits, veg rules), saved, and announced with
     'build:change' on document. The 3D, the price, the labels and the buttons all listen to that one event.
   - only these ever load a burger's default recipe: Customize on the burgers page (startFrom), an explicit
     "start over" / "back to the original", and the Veg / Non-Veg switch when nothing was changed yet
   - Veg / Non-Veg is not kept here: it is the site's one preference (data/diet.js). In Veg every build is cleaned, so
     meat can never be in it, and it always starts from a veg burger                                          */
import { KIT, BASES, VEG_ORDER, MAX_VEG, MAX_SAUCE, layersOf } from '../data/kit.js';
import {
  clean as tidy,
  fromBase as baseOf,
  fits,
  uniq,
  VEG_FOR,
  priceRecipe,
  kcalRecipe,
  scaleRecipe,
  diff,
} from '../data/recipe.js';
import { extraChanges, extrasPrice, EXTRAS } from '../data/catalog.js';
import { getDiet, putDiet, announce, START } from './diet.js';

const KEY = 'bb:build',
  PREV = 'bb:build:prev';
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k);
  } catch {
    /* private mode: memory only */
  }
};

/** a complete, valid build from anything (an old save, a partial change). The rules are in recipe.js */
const clean = (b) => tidy(b, getDiet(), START[getDiet()]);
const fromBase = (id) => baseOf(id, getDiet(), START[getDiet()]);

let saved = read(KEY),
  state = saved ? clean(saved) : null;

/* ------------------------------------------------------------------ reading */
/** the current build. Until something is chosen: the Classic, or the Garden Stack in Veg */
export const getBuild = () => state || fromBase(START[getDiet()]);
/** has the visitor started a burger yet? */
export const hasBuild = () => !!state;

/* ------------------------------------------------------------------ writing */
function commit(next, detail = {}) {
  const prev = getBuild();
  state = next;
  write(KEY, state);
  document.dispatchEvent(new CustomEvent('build:change', { detail: { build: state, prev, ...detail } }));
  return state;
}
export function update(patch, detail) {
  return commit(clean({ ...getBuild(), ...patch, touched: true }), detail);
}

/** load a burger's own recipe as the starting point (burgers page). A meat burger is not opened in Veg: the Garden Stack is.
    The previous build is kept for one "undo" */
export function startFrom(id, detail = {}) {
  if (state && changesOf(state).length) write(PREV, state);
  return commit(fromBase(BASES[id] && fits(BASES[id].main, 'main', getDiet()) ? id : START[getDiet()]), {
    fresh: true,
    ...detail,
  });
}
export const undoStart = () => {
  const p = read(PREV);
  if (!p) return null;
  write(PREV, null);
  return commit(clean(p), { fresh: true });
};
export const canUndoStart = () => !!read(PREV);
/** back to the recipe this build started from */
export const resetToBase = () => commit(fromBase(getBuild().base), { fresh: true });

/** homepage "Reset": everything about the customised burger is forgotten and the original comes back (the Classic, in Veg the Garden Stack).
    Only the burger: the bag, the account, orders and game codes are not touched */
export function resetAll() {
  const prev = getBuild();
  state = null;
  write(KEY, null);
  write(PREV, null);
  document.dispatchEvent(
    new CustomEvent('build:change', { detail: { build: getBuild(), prev, fresh: true, reset: true } }),
  );
}
/** is the burger still the homepage's original, with nothing changed? */
export const isOriginal = (b = getBuild()) => b.base === START[getDiet()] && !changesOf(b).length;

export const setBun = (id) => update({ bun: id });
export const setCheese = (id) => update({ cheese: id });
export const setQty = (qty) => update({ qty });
export const setSize = (size) => update({ size });
/** an extra that is not part of the 3D burger, such as caramelized onions or a sauce on the side */
export function toggleExtra(id) {
  const x = getBuild().extras,
    on = x.includes(id);
  update({ extras: on ? x.filter((e) => e !== id) : [...x, id] });
  return { on: !on };
}
export const setMain = (id) => update({ main: id });
export function toggleVeg(id) {
  const b = getBuild(),
    on = b.veggies.includes(id);
  if (!on && b.veggies.length >= MAX_VEG) return { full: true };
  update({ veggies: on ? b.veggies.filter((v) => v !== id) : [...b.veggies, id] });
  return { on: !on };
}
/** sauces: the first goes on the base, the second under the lid; a third choice replaces the lid sauce */
export function toggleSauce(id) {
  const b = getBuild(),
    on = b.sauces.includes(id);
  const sauces = on
    ? b.sauces.filter((s) => s !== id)
    : b.sauces.length < MAX_SAUCE
      ? [...b.sauces, id]
      : [b.sauces[0], id];
  update({ sauces });
  return { on: !on };
}
/** homepage slider: swap the sauce on the base, keep the one under the lid */
export const setBaseSauce = (id) => {
  const b = getBuild();
  update({ sauces: uniq([id, ...b.sauces.slice(1).filter((s) => s !== id)]) });
};

/** "Start over": the first burger of the side that is on */
export const startOver = () => commit(fromBase(START[getDiet()]), { fresh: true });

/** The Veg / Non-Veg switch in the header, the only place where the preference changes.
    To Veg: meat is swapped for a veg protein, everything else on the burger stays. Back to Non-Veg: the meat comes back, unless another
    protein was chosen meanwhile. A burger nobody has changed simply becomes that side's own burger.
    Returns what was swapped, so the page can say so, and `undo` puts everything back.                                          */
export function switchDiet(diet) {
  const prev = getDiet();
  if (diet === prev) return null;
  const b = getBuild(),
    was = state,
    mine = !!state && changesOf(b).length > 0,
    k = b.back;
  let next = null;
  if (!mine)
    next = state && {
      ...BASES[diet === 'veg' ? (BASES[b.base].diet === 'veg' ? b.base : START.veg) : k?.base || START.nonveg],
      back: diet === 'veg' && BASES[b.base].diet !== 'veg' ? { base: b.base } : null,
    };
  else if (diet === 'veg')
    next = {
      ...b,
      back:
        BASES[b.base].diet !== 'veg' || KIT[b.main].diet !== 'veg'
          ? { base: b.base, main: b.main, to: VEG_FOR[b.main] || b.main }
          : null,
    };
  else next = k ? { ...b, base: k.base, main: b.main === k.to ? k.main : b.main, back: null } : b;
  if (next && !mine) next = { ...next, base: next.id };
  const go = (d, s) => {
    const p = getBuild(),
      from = getDiet();
    putDiet(d);
    state = s && clean(s);
    write(KEY, state);
    announce(from);
    document.dispatchEvent(
      new CustomEvent('build:change', { detail: { build: getBuild(), prev: p, fresh: !mine, diet: true } }),
    );
  };
  go(diet, next);
  const now = getBuild();
  return {
    diet,
    mine,
    swapped: mine && now.main !== b.main ? { from: b.main, to: now.main } : null,
    undo: () => go(prev, was),
  };
}
/* another tab used the switch (diet.js) */
document.addEventListener('diet:change', (e) => {
  if (!e.detail.remote) return;
  const prev = getBuild(),
    s = read(KEY);
  state = s ? clean(s) : null;
  document.dispatchEvent(
    new CustomEvent('build:change', { detail: { build: getBuild(), prev, remote: true, diet: true } }),
  );
});

/* another tab changed the build */
addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const prev = getBuild();
  state = e.newValue ? clean(read(KEY)) : null;
  document.dispatchEvent(new CustomEvent('build:change', { detail: { build: getBuild(), prev, remote: true } }));
});

/* ------------------------------------------------------------------ what it is worth */
export const priceOf = (b = getBuild()) => Math.round((priceRecipe(b) + extrasPrice(b.extras)) * 100) / 100;
export const kcalOf = (b = getBuild()) => kcalRecipe(b);
/** how big this burger is drawn (the kids' size is smaller) */
export const scaleOf = (b = getBuild()) => scaleRecipe(b);
export const layerCount = (b = getBuild()) => layersOf(b).length;

/** every difference from the recipe it started from: [{ kind: 'swap'|'add'|'remove', cat, id, was, label }] */
export const changesOf = (b = getBuild()) => [...diff(b, fromBase(b.base)), ...extraChanges(b.extras)];
/** take one change back (the × on a chip) */
export function undoChange(c) {
  const b = getBuild(),
    d = fromBase(b.base);
  if (c.cat === 'size') return update({ size: d.size });
  if (c.cat === 'extra') return update({ extras: b.extras.filter((x) => x !== c.id) });
  if (c.cat === 'bun') return update({ bun: d.bun });
  if (c.cat === 'main') return update({ main: d.main });
  if (c.cat === 'qty') return update({ qty: d.qty });
  if (c.cat === 'cheese') return update({ cheese: d.cheese });
  const key = c.cat === 'sauce' ? 'sauces' : 'veggies';
  if (c.kind === 'swap') return update({ sauces: b.sauces.map((x) => (x === c.id ? c.was : x)) });
  if (c.kind === 'add') return update({ [key]: b[key].filter((x) => x !== c.id) });
  if (key === 'sauces') return update({ sauces: uniq([...d.sauces, ...b.sauces]).slice(0, MAX_SAUCE) });
  if (b.veggies.length >= MAX_VEG) return b;
  return update({ veggies: [...b.veggies, c.id].sort((x, y) => VEG_ORDER.indexOf(x) - VEG_ORDER.indexOf(y)) });
}

/* ------------------------------------------------------------------ as an order line */
const sign = { swap: '', add: '+ ', remove: '− ' };
/** the bag/receipt/order version of a build. An untouched recipe is just the normal burger */
export function asLine(b = getBuild()) {
  const ch = changesOf(b);
  if (!ch.length) return { id: b.base };
  const { base, bun, main, qty, cheese, veggies, sauces, bed, size, extras } = b,
    recipe = {
      base,
      diet: KIT[main].diet === 'veg' && !extras.some((x) => EXTRAS()[x]?.diet === 'nonveg') ? 'veg' : 'nonveg',
      bun,
      main,
      qty,
      cheese,
      veggies: [...veggies].sort(),
      sauces,
      bed,
      size,
      extras,
    };
  let h = 5381;
  for (const c of JSON.stringify(recipe)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return {
    id: `c-${h.toString(36)}`,
    custom: {
      ...recipe,
      name: `Your ${BASES[base].short}`,
      price: priceOf(b),
      notes: ch.map((c) => sign[c.kind] + c.label),
    },
  };
}
