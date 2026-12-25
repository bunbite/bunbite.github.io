/* What is chosen on the Stack Tray and Bitey pages. No 3D in here, so choosing, the price and "Add to bag" are right from the first
   moment, also while the 3D is still loading. Every choice is announced with 'choice' on document; the 3D follows.            */
import { BASES, dietMark } from '@/data/kit';
import { COMBOS, DRINKS, SIDES, SIZES, TOYS, KIDS, comboId, comboWorth, comboDiet, kidsId, money } from '@/data/menu';
import { allows, isVeg } from '@/state/diet';
import { gsap } from '@/engine/core/gsap';
import { shared } from '@/engine/core/shared';
const say = (what, value) => document.dispatchEvent(new CustomEvent('choice', { detail: { what, value } }));
let root = null,
  off = [];
const bind = (container, onClick) => {
  const on = (e, f) => {
    container.addEventListener(e, f);
    off.push(() => container.removeEventListener(e, f));
  };
  on('click', onClick);
  // arrow keys inside a group of choices
  on('keydown', (e) => {
    const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      el = e.target.closest('[role=radio]');
    if (!s || !el) return;
    const all = [...el.parentElement.querySelectorAll('[role=radio]')].filter((x) => x.offsetParent);
    e.preventDefault();
    const n = all[(all.indexOf(el) + s + all.length) % all.length];
    n.click();
    n.focus();
  });
};
const onDiet = (f) => {
  document.addEventListener('diet:change', f);
  off.push(() => document.removeEventListener('diet:change', f));
};
const start = (container) => {
  if (root === container) return false;
  off.forEach((f) => f());
  off = [];
  root = container;
  return true;
};
const check = (els, on) => els.forEach((b) => b.setAttribute('aria-checked', String(on(b))));

/* ------------------------------------------------------------------ Stack Trays */
export const tray = { id: 'combo-classic', drink: 'cola' };
export function mountTrays(container) {
  if (!start(container)) return;
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)],
    section = q('.js-combo'),
    picks = qa('[data-combo]'),
    drinks = qa('[data-drink]');
  const row = (d, a, n) =>
    `<li class="flex items-center gap-3 border-b border-ink/10 py-[9px]">${dietMark(d, 'size-[16px]')}<span class="min-w-0 flex-1 truncate font-sans text-[16px] font-medium">${a}</span><span class="shrink-0 font-mono text-[11px] tracking-[.06em] uppercase opacity-65">${n}</span></li>`;
  const paint = (animate) => {
    const c = COMBOS[tray.id],
      s = SIDES[c.side[0]],
      b = BASES[c.burger],
      worth = comboWorth(c);
    check(picks, (x) => x.dataset.combo === tray.id);
    check(drinks, (x) => x.dataset.drink === tray.drink);
    q('.js-inside').innerHTML =
      row(b.diet, b.name.replace('&', '&amp;'), `${b.kcal} kcal`) +
      row('veg', 'Hand-cut fries', SIZES[c.fries]) +
      row('veg', DRINKS[tray.drink].name, SIZES[c.drink[1]]) +
      row(s.diet, s.name, `${s.pcs[c.side[1]]} pcs`) +
      row('veg', `${s.dip} dip`, '1 cup');
    q('.js-combo-name').innerHTML = `${dietMark(comboDiet(c), 'size-[22px]')}<span>${c.name}</span>`;
    q('.js-combo-line').textContent = c.line;
    q('.js-price').textContent = money(c.price);
    q('.js-was').textContent = money(worth);
    q('.js-save').textContent = `Save ${money(worth - c.price)}`;
    q('.js-add').dataset.order = comboId(c, tray.drink);
    if (section.dataset.bg !== c.bg || !animate) {
      section.dataset.bg = c.bg;
      section.dataset.theme = c.theme;
      gsap.to(section, {
        backgroundColor: c.bg,
        color: c.theme === 'dark' ? '#f4ecdd' : '#141110',
        duration: animate ? 0.8 : 0,
        ease: 'power2.inOut',
      });
      if (animate) document.dispatchEvent(new CustomEvent('nav:color', { detail: { bg: c.bg, theme: c.theme } }));
    }
  };
  const first = () => (isVeg() ? 'combo-garden' : 'combo-classic'),
    wanted = `combo-${new URLSearchParams(location.search).get('tray')}`;
  tray.id = COMBOS[wanted] && allows(comboDiet(COMBOS[wanted])) ? wanted : first();
  tray.drink = COMBOS[tray.id].drink[0];
  paint(false);
  // the header's switch: a tray with meat gives way to the first veg one
  onDiet(() => {
    if (allows(comboDiet(COMBOS[tray.id])) && (isVeg() || tray.id !== 'combo-garden')) return;
    tray.id = first();
    tray.drink = COMBOS[tray.id].drink[0];
    paint(true);
    say('tray', tray.id);
  });
  bind(container, (e) => {
    const c = e.target.closest('[data-combo]'),
      d = e.target.closest('[data-drink]');
    if (c && c.dataset.combo !== tray.id) {
      tray.id = c.dataset.combo;
      tray.drink = COMBOS[tray.id].drink[0];
      paint(true);
      say('tray', tray.id);
    }
    if (d && d.dataset.drink !== tray.drink) {
      tray.drink = d.dataset.drink;
      paint(true);
      say('drink', tray.drink);
    }
  });
}

/* ------------------------------------------------------------------ Bitey */
export const kid = { burger: 'little', drink: 'orange', toy: 'zing' };
export function mountKids(container) {
  if (!start(container)) return;
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)],
    burgers = qa('[data-kid]'),
    drinks = qa('[data-drink]'),
    toys = qa('[data-toy]'),
    puts = qa('[data-put]');
  const paint = () => {
    const t = TOYS[kid.toy];
    check(burgers, (x) => x.dataset.kid === kid.burger);
    check(drinks, (x) => x.dataset.drink === kid.drink);
    toys.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.toy === kid.toy)));
    puts.forEach((x) => {
      const on = x.dataset.put === kid.toy;
      x.setAttribute('aria-pressed', String(on));
      x.querySelector('span').textContent = on ? 'In your box' : 'Put it in the box';
    });
    q('.js-toy-name').textContent = t.name;
    q('.js-toy-line').textContent = t.line;
    q('.js-add').dataset.order = kidsId(kid.burger, kid.drink, kid.toy);
    q('.js-price').textContent = money(KIDS.price);
  };
  const mine = () => (isVeg() ? 'aloo' : 'little');
  onDiet(() => {
    if (kid.burger === mine()) return;
    kid.burger = mine();
    paint();
    say('burger', kid.burger);
  });
  Object.assign(kid, { burger: mine(), drink: 'orange', toy: 'zing' });
  paint();
  bind(container, (e) => {
    const k = e.target.closest('[data-kid]'),
      d = e.target.closest('[data-drink]'),
      t = e.target.closest('[data-toy]'),
      p = e.target.closest('[data-put]');
    if (k && k.dataset.kid !== kid.burger) {
      kid.burger = k.dataset.kid;
      paint();
      say('burger', kid.burger);
    }
    if (d && d.dataset.drink !== kid.drink) {
      kid.drink = d.dataset.drink;
      paint();
      say('drink', kid.drink);
    }
    if (t) {
      kid.toy = t.dataset.toy;
      paint();
      say('toy', kid.toy);
    }
    if (p) {
      kid.toy = p.dataset.put;
      paint();
      say('toy', kid.toy);
      const l = shared.lenis;
      l ? l.scrollTo(0, { duration: 1.1 }) : scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}
export const unmount = () => {
  off.forEach((f) => f());
  off = [];
  root = null;
};
/** buttons handled here work without the 3D: nobody has to replay them later */
export const OWN = '[data-combo], [data-drink], [data-kid], [data-toy], [data-put]';
