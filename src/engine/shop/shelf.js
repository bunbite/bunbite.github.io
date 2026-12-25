/* The parts of the menu page that come from the catalogue: seasonings and dips under Sides, desserts with the soft serve bowls, and every category, product
   or burger that is added in the admin panel. Written into the page before it is shown, in the site's own cards.
     <div data-shelf="sides"></div>   what belongs under a section that is already there        <div data-shelf="rest"></div>   categories of their own    */
import { icon } from '@/engine/core/icon';
import { CAT, groupsFor } from '@/data/catalog';
import { MENU, money } from '@/data/menu';
import { BASES, dietMark } from '@/data/kit';
import { esc } from '@/engine/shop/allergy';

const LOOK = [
  { bg: '#f4ecdd', cls: 'bg-paper text-ink', theme: 'light' },
  { bg: '#1f4a33', cls: 'bg-pickle text-paper', theme: 'dark' },
  { bg: '#f2b32a', cls: 'bg-mustard text-ink', theme: 'light' },
];
const SMALL = ['seasonings', 'dips'];
const shown = (p) => p.state !== 'off',
  forDiet = (p) => (p.diet === 'nonveg' ? 'data-for-diet="nonveg"' : '');
const lineOf = (p, v) => (p.variants?.length ? `${p.id}-${v || p.variants[0].id}` : p.id);
const asks = (id) => groupsFor(id).some((g) => g.ask);
const pic = (p, cls) =>
  p.img
    ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" width="560" height="560" loading="lazy" decoding="async" class="${cls}">`
    : `<span class="${cls} grid place-items-center p-4 text-center font-display text-[clamp(28px,3vw,44px)] leading-[.9] uppercase opacity-25" aria-hidden="true">${esc(p.name)}</span>`;

function card(p, small, v, dark) {
  const id = lineOf(p, v),
    m = MENU[id],
    own = p.variants?.length > 1 && !v,
    add = asks(id) ? `data-open="${esc(p.id)}"` : `data-order="${esc(id)}"`;
  return `<li ${forDiet(p)} data-item="${esc(p.id)}" ${p.variants?.length ? `data-var="${esc(v || p.variants[0].id)}"` : ''} data-kind="shelf" class="shelf-card ${small ? 'is-small' : ''} group relative flex flex-col overflow-hidden rounded-[26px] ${dark ? 'border-2 border-paper/14 bg-[#211a17]' : 'bg-paper-2'}">
    <button type="button" data-open="${esc(p.id)}" class="relative block w-full" aria-label="${esc(p.name)}: details and allergens">${pic(p, `shelf-pic mx-auto block w-full object-contain transition-transform duration-700 ease-expo group-hover:scale-[1.05] ${small ? 'aspect-[1.25] p-1' : 'aspect-[1.02]'}`)}</button>
    <div class="flex flex-1 flex-col ${small ? 'px-4 pb-4' : 'px-5 pb-5 max-sm:px-3.5 max-sm:pb-3.5'}">
      ${small ? '' : `<p class="shelf-tag mb-1.5 flex items-center gap-2 font-mono text-[11px] tracking-[.1em] uppercase opacity-75">${dietMark(p.diet, 'size-[16px]')}${esc(p.tag || '')}</p>`}
      <h3 class="font-display ${small ? 'text-[25px]' : 'text-[clamp(28px,2.4vw,38px)]'} leading-[.94] uppercase">${esc(p.name.replace(/ (seasoning|soft serve)$/i, ''))}</h3>
      ${small ? '' : `<p class="shelf-desc mt-1.5 font-sans text-[15px] leading-[1.4] opacity-80">${esc(p.desc || '')}</p>`}
      <span class="js-tag-spot"></span>
      ${own ? `<div role="radiogroup" aria-label="${esc(p.name)}: size" class="mt-3 flex rounded-full bg-current/10 p-1">${p.variants.map((x, i) => `<button type="button" role="radio" data-variant="${esc(x.id)}" aria-checked="${i === 0}" class="seg">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <div class="mt-auto flex items-center justify-between gap-2 pt-3"><span class="js-price font-display ${small ? 'text-[27px]' : 'text-[34px] max-sm:text-[29px]'} leading-none">${money(m?.price ?? 0)}</span><button type="button" ${add} class="shelf-add btn h-11 ${dark ? 'bg-mustard text-ink hover:bg-paper' : 'bg-ketchup text-paper hover:bg-ink'} ${small ? 'w-11 justify-center px-0' : 'gap-1.5 pr-3 pl-4 text-[13px] max-sm:w-11 max-sm:justify-center max-sm:px-0'}" aria-label="Add ${esc(p.name)}"><span class="${small ? 'hidden' : 'max-sm:hidden'}">Add</span>${icon('add', 'size-5')}</button></div>
    </div></li>`;
}
/** when every product of a category comes in the same sizes, one switch for all of them is enough */
const sameSizes = (list) => {
  const k = (p) => (p.variants || []).map((v) => v.id).join();
  return list.length > 1 && list[0].variants?.length > 1 && list.every((p) => k(p) === k(list[0]))
    ? list[0].variants
    : null;
};
function block(cat, list, { dark = false, panel = false } = {}) {
  if (!list.length) return '';
  const small = cat.look ? cat.look === 'small' : SMALL.includes(cat.id),
    same = sameSizes(list),
    n = list.length;
  return `<div id="${esc(cat.id)}" data-block="menu.${esc(cat.id)}" class="js-block scroll-mt-24 ${panel ? 'mt-10 rounded-[36px] bg-mustard p-[clamp(18px,3vw,44px)] text-ink max-sm:-mx-2 max-sm:rounded-[28px]' : 'mt-16 max-sm:mt-12'}">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div><h3 class="font-display text-[clamp(42px,5vw,84px)] leading-[.88] uppercase">${esc(cat.name)}</h3><p class="mt-2 max-w-[52ch] font-sans text-[16px] leading-snug opacity-80">${esc(cat.note || '')}</p></div>
      ${same ? `<div role="radiogroup" aria-label="Size" class="js-all flex rounded-full bg-current/10 p-1">${same.map((v, i) => `<button type="button" role="radio" data-all="${esc(v.id)}" aria-checked="${i === 0}" class="seg min-w-[104px]">${esc(v.name)}</button>`).join('')}</div>` : ''}</div>
    <ul class="grid gap-3 ${small ? 'grid-cols-4 max-lg:grid-cols-3 max-sm:grid-cols-2' : `${n % 3 === 0 && n < 7 ? 'grid-cols-3' : 'grid-cols-4'} gap-4 max-lg:grid-cols-2 max-sm:gap-2.5`}">${list.map((p) => card(p, small, same?.[0].id, dark)).join('')}</ul></div>`;
}
const of = (id) => Object.values(CAT.products).filter((p) => p.cat === id && p.kind === 'simple' && shown(p));

export function fill(container) {
  const cats = CAT.categories.filter((c) => c.on),
    top = cats.filter((c) => !c.parent),
    kids = (id) => cats.filter((c) => c.parent === id);
  container.querySelectorAll('[data-shelf]').forEach((el) => {
    const k = el.dataset.shelf;
    if (k !== 'rest') {
      const dark = el.dataset.dark === '1',
        mine = of(k);
      el.innerHTML =
        (mine.length
          ? `<ul class="mt-4 grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:gap-2.5">${mine.map((p) => card(p, false, null, dark)).join('')}</ul>`
          : '') +
        kids(k)
          .map((c) => block(c, of(c.id), { dark }))
          .join('');
      return;
    }
    let i = 0;
    el.innerHTML = top
      .filter((c) => !c.fixed)
      .map((c) => {
        const own = of(c.id),
          sub = kids(c.id).filter((x) => of(x.id).length);
        if (!own.length && !sub.length) return '';
        const L = LOOK[i++ % LOOK.length],
          title = c.title || c.name;
        return `<section id="${esc(c.id)}" data-block="menu.${esc(c.id)}" class="relative overflow-clip ${L.cls} px-pad pt-[clamp(84px,13vh,140px)] pb-[clamp(70px,11vh,120px)] max-sm:pt-14 max-sm:pb-12" data-bg="${L.bg}" data-theme="${L.theme}"><span class="ghost-word [--gc:currentColor]" aria-hidden="true">${esc(c.name.split(' ')[0])}</span>
        <div class="relative z-[3]"><p data-split="line" class="eyebrow">${esc(c.name)}</p><h2 data-split="head" class="t-sec">${title.split(' ').slice(0, -1).map(esc).join(' ')} <span class="whitespace-nowrap">${esc(title.split(' ').at(-1))}<span class="dot">.</span></span></h2><p data-split="body" class="lede opacity-85">${esc(c.note || '')}</p>
          ${own.length ? `<ul class="mt-8 grid ${own.length % 3 === 0 && own.length < 7 ? 'grid-cols-3' : 'grid-cols-4'} gap-4 max-lg:grid-cols-2 max-sm:mt-5 max-sm:gap-2.5">${own.map((p) => card(p, false, null, false)).join('')}</ul>` : ''}${sub.map((x) => block(x, of(x.id), { panel: true })).join('')}</div></section>`;
      })
      .join('');
  });
  // burgers added in the admin panel get a row like the others
  const rows = container.querySelector('#burgers > ul');
  if (rows) {
    rows.querySelectorAll('.js-new-row').forEach((r) => r.remove());
    const model = rows.querySelector('.menu-row');
    for (const b of Object.values(BASES).filter((x) => x.isNew && x.state !== 'off')) {
      const r = model.cloneNode(true),
        p = CAT.products[b.id];
      r.classList.add('js-new-row');
      r.dataset.item = b.id;
      delete r.dataset.state;
      b.diet === 'nonveg' ? (r.dataset.forDiet = 'nonveg') : r.removeAttribute('data-for-diet');
      r.querySelectorAll('[data-name],[data-desc],[data-price]').forEach((x) => {
        for (const k of ['name', 'desc', 'price']) if (x.dataset[k]) x.dataset[k] = b.id;
      });
      {
        const im = r.querySelector('.row-pic');
        if (p.img) im.src = p.img;
        else {
          im.remove();
          r.classList.add('no-pic');
        }
      }
      r.querySelector('[data-name]').textContent = b.name;
      r.querySelector('[data-desc]').textContent = p.desc || '';
      r.querySelector('.js-row-tag').textContent =
        `${b.diet === 'veg' ? 'Veg' : 'Non-Veg'}${p.tag ? ` · ${p.tag}` : ''}`;
      r.querySelector('.js-row-tag').previousElementSibling.outerHTML = dietMark(b.diet, 'size-[18px]');
      const a = r.querySelector('[data-customize]');
      a.href = `/customize?burger=${encodeURIComponent(b.id)}`;
      a.dataset.customize = b.id;
      a.setAttribute('aria-label', `Customize ${b.name}`);
      rows.append(r);
    }
  }
  // the round links at the top of the menu
  const nav = container.querySelector('.js-chips');
  if (nav) {
    nav.querySelectorAll('.js-more-chip').forEach((x) => x.remove());
    const model = nav.querySelector('a');
    for (const c of top.filter(
      (x) =>
        !x.fixed &&
        !nav.querySelector(`[data-chip="${CSS.escape(x.id)}"]`) &&
        container.querySelector(`#${CSS.escape(x.id)}`),
    )) {
      const a = model.cloneNode(true);
      a.classList.add('js-more-chip');
      a.href = `#${c.id}`;
      a.dataset.chip = c.id;
      a.innerHTML = `${icon('restaurant')}${esc(c.name)}`;
      nav.append(a);
    }
  }
}
/** size switches and the product sheet. Returns a function that takes the listeners away */
export function bind(container) {
  const setCard = (el, v) => {
    const p = CAT.products[el.dataset.item],
      id = lineOf(p, v);
    el.dataset.var = v;
    el.querySelector('.js-price').textContent = money(MENU[id]?.price ?? 0);
    const b = el.querySelector('.shelf-add');
    if (b.dataset.order) b.dataset.order = id;
    el.querySelectorAll('[data-variant]').forEach((x) =>
      x.setAttribute('aria-checked', String(x.dataset.variant === v)),
    );
  };
  const click = async (e) => {
    const all = e.target.closest('[data-all]'),
      v = e.target.closest('[data-variant]'),
      o = e.target.closest('[data-open]');
    if (all) {
      all.parentElement
        .querySelectorAll('[data-all]')
        .forEach((x) => x.setAttribute('aria-checked', String(x === all)));
      all
        .closest('.js-block')
        .querySelectorAll('.shelf-card')
        .forEach((c) => setCard(c, all.dataset.all));
    } else if (v) setCard(v.closest('.shelf-card'), v.dataset.variant);
    else if (o) {
      const c = o.closest('[data-item]'),
        { openSheet } = await import('@/engine/shop/sheet');
      openSheet(o.dataset.open, {
        size:
          o.dataset.openSize ||
          c?.querySelector('[data-size][aria-checked=true]')?.dataset.size ||
          c?.dataset.var ||
          c?.dataset.fries ||
          c?.dataset.cup ||
          null,
        canvas: c?.querySelector('canvas'),
      });
    } else if (e.target.closest('.js-allergy-open')) (await import('@/engine/shop/sheet')).openAllergies();
  };
  container.addEventListener('click', click);
  return () => container.removeEventListener('click', click);
}
