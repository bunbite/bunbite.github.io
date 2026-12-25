/* Veg or Non-Veg: the visitor's food preference. ONE value for the whole site, changed only by the switch in the header.
   - kept in localStorage ('bb:diet'), so it is the same on every page, after a refresh and in other tabs
   - <html data-diet="veg|nonveg"> says the same thing to the CSS (set by the first script of every page, before anything is drawn)
   - switchDiet() in build.js changes it, because the burger being customised has to change with it. Then 'diet:change' is sent on document
   Everything else only reads it: isVeg(), allows(food), or data-for-diet="nonveg" in the HTML.                                   */
const KEY = 'bb:diet',
  root = document.documentElement,
  ok = (d) => d === 'veg' || d === 'nonveg';
const saved = () => {
  try {
    const d = localStorage.getItem(KEY);
    return ok(d) ? d : null;
  } catch {
    return null;
  }
};
let diet = saved() || (ok(root.dataset.diet) ? root.dataset.diet : 'nonveg');
root.dataset.diet = diet;

export const getDiet = () => diet;
export const isVeg = () => diet === 'veg';
/** may this be shown and ordered now? x: 'veg' | 'nonveg', or anything with a `diet` */
export const allows = (x) => diet === 'nonveg' || (x?.diet || x) === 'veg';
/** the burger each side starts with */
export const START = { veg: 'garden', nonveg: 'classic' };

/** only for build.js */
export function putDiet(d) {
  diet = d;
  root.dataset.diet = d;
  try {
    localStorage.setItem(KEY, d);
  } catch {
    /* private window: this page only */
  }
}
export const announce = (prev, remote = false) =>
  document.dispatchEvent(new CustomEvent('diet:change', { detail: { diet, prev, remote } }));
/** another tab used its switch */
addEventListener('storage', (e) => {
  if (e.key !== KEY || !ok(e.newValue) || e.newValue === diet) return;
  const prev = diet;
  diet = e.newValue;
  root.dataset.diet = diet;
  announce(prev, true);
});
