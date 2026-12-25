/* The Veg / Non-Veg switch in the header, and what it changes on every page.
   - food that is marked data-for-diet="nonveg" (or "veg") in the HTML is shown or hidden by the CSS, from <html data-diet>
   - a text with a second version for Veg carries it in data-veg-html
   - pages with their own 3D or lists listen to 'diet:change' themselves (slider, menu, combos, kids, builder)              */
import { icon } from '@/engine/core/icon';
import { getDiet, isVeg, allows } from '@/state/diet';
import { switchDiet } from '@/state/build';
import { KIT } from '@/data/kit';
import { item } from '@/data/menu';
import { getCart } from '@/services/shop';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (el, html) => {
  el._split?.revert();
  el._split = null;
  el.innerHTML = html;
};

/** the texts and the row numbers of a page, for the side that is on. Called before a page is shown, and again after a switch */
export function dietTexts(scope) {
  const veg = isVeg();
  scope.querySelectorAll('[data-veg-html]').forEach((el) => {
    if ((el.dataset.shown === 'veg') === veg) return;
    if (veg) {
      el._split?.revert();
      el._split = null;
      el._nonveg = el.innerHTML;
      put(el, el.dataset.vegHtml);
      el.dataset.shown = 'veg';
    } else {
      put(el, el._nonveg);
      delete el.dataset.shown;
    }
  });
  let n = 0;
  scope.querySelectorAll('.menu-row').forEach((r) => {
    if (veg && r.dataset.forDiet === 'nonveg') return;
    const no = String(++n).padStart(2, '0'),
      el = r.querySelector('[data-split=line]');
    if (el.textContent.trim() !== no) put(el, no);
  });
}

/** meat that is still in the bag from before */
export const meatInBag = () => (isVeg() ? getCart().filter((l) => !allows(l.custom ? l.custom.diet : item(l.id))) : []);

let toast = null,
  tl = null;
/** one short line under the header, with an optional button */
export function tell(text, act) {
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'diet-toast';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.innerHTML = `${icon('check', 'size-5 text-mustard')}<span></span>${act ? '<button type="button"></button>' : ''}`;
  toast.querySelector('span').textContent = text;
  tl?.kill();
  if (act) {
    const b = toast.querySelector('button');
    b.textContent = act.label;
    b.addEventListener('click', () => {
      hide();
      act.run();
    });
  }
  tl = gsap
    .timeline()
    .fromTo(toast, { autoAlpha: 0, y: REDUCED ? 0 : -14 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' })
    .to(toast, { autoAlpha: 0, duration: 0.3 }, act ? 6.5 : 3.6);
}
const hide = () => {
  if (!toast) return;
  tl?.kill();
  gsap.to(toast, { autoAlpha: 0, duration: 0.2 });
};

const small = (id) => KIT[id].name.charAt(0).toLowerCase() + KIT[id].name.slice(1);
function change(to) {
  const r = switchDiet(to);
  if (!r) return;
  const s = r.swapped,
    left = meatInBag().length;
  let text = to === 'veg' ? 'Veg is on.' : 'Non-Veg is on.';
  if (s)
    text +=
      to === 'veg'
        ? ` In your burger, ${small(s.from)} became ${small(s.to)}.`
        : ` The ${small(s.to)} is back in your burger.`;
  else text += to === 'veg' ? ' You only see veg food now.' : ' You see the whole menu now.';
  if (left) text += ` Your bag still has ${left} non-veg ${left === 1 ? 'item' : 'items'}.`;
  tell(text, s ? { label: 'Undo', run: r.undo } : null);
}

export function setupDiet() {
  const buttons = [...document.querySelectorAll('[data-set-diet]')];
  const paint = () =>
    buttons.forEach((b) => {
      const on = b.dataset.setDiet === getDiet();
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  buttons.forEach((b) => {
    b.addEventListener('click', () => change(b.dataset.setDiet));
    b.addEventListener('keydown', (e) => {
      if (!/^Arrow/.test(e.key)) return;
      e.preventDefault();
      const o = buttons.find((x) => x !== b);
      o.click();
      o.focus();
    });
  });
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('.js-bag-open, #menu-btn, [data-order], [data-page] a[href], #nav a[href]')) hide();
    },
    true,
  ); // never over the bag, the menu or the next page
  document.addEventListener('diet:change', () => {
    paint();
    const page = document.querySelector('[data-page]');
    dietTexts(page);
    const fresh = [...page.querySelectorAll('[data-for-diet]')].filter((el) => el.offsetParent);
    if (fresh.length && !REDUCED)
      gsap.fromTo(fresh, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out', clearProps: 'opacity' });
    ScrollTrigger.refresh();
  });
  paint();
}
