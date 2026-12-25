/* What a burger is worth and what was changed on it. Pure functions: the browser and the server (backend/handle.js) use the same ones,
   so the price on the page and the price that is charged can never differ. The state itself lives in build.js.              */
import { KIT, BASES, VEG_ORDER, MAX_VEG, MAX_SAUCE, BASE_PRICE, SIZES_B, cents } from './kit.js';

const uniq = (a) => [...new Set(a)];
export const sizeOf = (id) => SIZES_B.find((s) => s.id === id && s.on !== false) || SIZES_B[0];
/** may this ingredient be used? Sold out ones (admin) are left out everywhere */
export const fits = (id, cat, diet) => {
  const k = KIT[id];
  return !!k && k.cat === cat && k.state !== 'out' && k.state !== 'off' && (diet !== 'veg' || k.diet === 'veg');
};
const first = (cat, diet) => Object.values(KIT).find((k) => fits(k.id, cat, diet))?.id;

/* what takes the place of a meat when somebody switches to Veg: a patty for a patty, charred for crispy */
export const VEG_FOR = { beef: 'aloo', smash: 'aloo', chicken: 'paneer' };
/** the veg burger that is most like this build: a veg build always starts from a veg burger, never from "Classic without meat" */
function nearest(b) {
  const far = (a, c) => a.filter((x) => !c.includes(x)).length + c.filter((x) => !a.includes(x)).length;
  const off = (r) =>
    (r.main !== b.main) * 2 +
    (r.bun !== b.bun) +
    (r.cheese !== b.cheese) +
    far(r.sauces, b.sauces || []) +
    far(r.veggies, b.veggies || []);
  return Object.values(BASES)
    .filter((r) => r.diet === 'veg')
    .sort((x, y) => off(x) - off(y))[0];
}
/** extras that are not on the 3D burger ("Extra sauce on the side"): ids of options in the burger group of the catalogue */
const cleanExtras = (x) =>
  Array.isArray(x)
    ? uniq(x.filter((e) => typeof e === 'string'))
        .slice(0, 12)
        .sort()
    : [];
/** a complete, valid build from anything (an old save, a partial change, something sent to the server) */
export function clean(b, diet, start) {
  let base = BASES[b?.base] || BASES[start];
  const any = (id) => (fits(id, 'main', diet) ? id : first('main', diet));
  const main = fits(b?.main, 'main', diet)
    ? b.main
    : b?.main && diet === 'veg' && KIT[b.main]
      ? any(VEG_FOR[b.main])
      : fits(base.main, 'main', diet)
        ? base.main
        : any(VEG_FOR[base.main]);
  if (diet === 'veg' && base.diet !== 'veg') base = nearest({ ...base, ...b, main });
  const pick = (id, cat, fallback) =>
    fits(id, cat, diet) ? id : fits(fallback, cat, diet) ? fallback : cat === 'bun' ? first('bun', diet) : null;
  const cheese = b?.cheese === null ? null : pick(b?.cheese, 'cheese', base.cheese);
  return {
    v: 1,
    base: base.id,
    diet,
    bun: pick(b?.bun, 'bun', base.bun),
    main,
    qty: (b?.qty ?? base.qty) === 2 ? 2 : 1,
    cheese,
    veggies: uniq(Array.isArray(b?.veggies) ? b.veggies : base.veggies)
      .filter((v) => fits(v, 'veg', diet))
      .slice(0, MAX_VEG),
    sauces: uniq(Array.isArray(b?.sauces) ? b.sauces : base.sauces)
      .filter((s) => fits(s, 'sauce', diet))
      .slice(0, MAX_SAUCE),
    size: sizeOf(b?.size).id,
    extras: cleanExtras(b?.extras).filter((x) => x !== 'xcheese' || cheese),
    bed: !!(b?.bed ?? base.bed),
    back: b?.back || null,
    touched: !!b?.touched,
  };
}
export const fromBase = (id, diet, start) => clean({ ...BASES[id], base: id, size: null, extras: [] }, diet, start);

/* ------------------------------------------------------------------ what it is worth */
const value = (b, k) =>
  (KIT[b.bun]?.[k] || 0) +
  b.qty * ((KIT[b.main]?.[k] || 0) + (b.cheese ? KIT[b.cheese][k] : 0)) +
  [...b.veggies, ...b.sauces].reduce((a, id) => a + (KIT[id]?.[k] || 0), 0);
const small = (b) => BASES[b.base]?.small;
/** the burger's own price is what the menu says; what is added or taken off changes it from there */
const own = (base) => cents(base.price - BASE_PRICE - value(base, 'price'));
export const priceRecipe = (b) => cents(BASE_PRICE + value(b, 'price') + own(BASES[b.base]) + sizeOf(b.size).price);
const energy = (b) => value(b, 'kcal') * (small(b)?.kcal || 1);
export const kcalRecipe = (b) => {
  const base = BASES[b.base];
  return (
    Math.round(
      ((energy(b) + base.kcal - Math.round(energy({ ...base, base: base.id }) / 5) * 5) * sizeOf(b.size).kcal) / 5,
    ) * 5
  );
};
export const scaleRecipe = (b) => (small(b)?.scale || 1) * sizeOf(b.size).scale;

/** every difference from the recipe it started from: [{ kind: 'swap'|'add'|'remove', cat, id, was, label }] */
export function diff(b, d) {
  const out = [];
  if (sizeOf(b.size).id !== sizeOf(d.size).id)
    out.push({ kind: 'swap', cat: 'size', id: b.size, was: d.size, label: sizeOf(b.size).name });
  if (b.bun !== d.bun) out.push({ kind: 'swap', cat: 'bun', id: b.bun, was: d.bun, label: KIT[b.bun].short });
  if (b.main !== d.main) out.push({ kind: 'swap', cat: 'main', id: b.main, was: d.main, label: KIT[b.main].short });
  if (b.qty !== d.qty)
    out.push({
      kind: b.qty > d.qty ? 'add' : 'remove',
      cat: 'qty',
      id: 'qty',
      label: b.qty > d.qty ? 'Double stack' : 'Single stack',
    });
  if (b.cheese !== d.cheese)
    out.push(
      b.cheese
        ? { kind: d.cheese ? 'swap' : 'add', cat: 'cheese', id: b.cheese, was: d.cheese, label: KIT[b.cheese].short }
        : { kind: 'remove', cat: 'cheese', id: d.cheese, label: KIT[d.cheese].short },
    );
  for (const [cat, key] of [
    ['sauce', 'sauces'],
    ['veg', 'veggies'],
  ]) {
    const added = b[key].filter((x) => !d[key].includes(x)),
      gone = d[key].filter((x) => !b[key].includes(x));
    // another sauce in place of the original is one change, not two
    if (cat === 'sauce')
      while (added.length && gone.length) {
        const id = added.shift();
        out.push({ kind: 'swap', cat, id, was: gone.shift(), label: KIT[id].short });
      }
    added.forEach((id) => out.push({ kind: 'add', cat, id, label: KIT[id].short }));
    gone.forEach((id) => out.push({ kind: 'remove', cat, id, label: KIT[id].short }));
  }
  return out;
}
export { uniq, VEG_ORDER };
