/* Allergens: what is in something, the visitor's own allergies, and the warnings. Used on the menu, the product sheet, the builder and in the bag.
   Nothing here ever says that food is free of something: the kitchen is shared, and the lists are only as good as what the restaurant entered.   */
import { icon } from '@/engine/core/icon';
import { CAT, allergensOf, allergenName, clash } from '@/data/catalog';
import { myAllergies, setAllergies } from '@/services/shop';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const join = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

/** the buttons to choose your own allergies */
export const picker = () => {
  const mine = myAllergies();
  return `<div class="js-alg-pick flex flex-wrap gap-1.5" role="group" aria-label="My allergies">${CAT.allergens.list.map((a) => `<button type="button" class="chip" data-alg="${esc(a.id)}" aria-pressed="${mine.includes(a.id)}">${esc(a.name)}</button>`).join('')}</div>`;
};
export function bindPicker(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-alg]');
    if (!b) return;
    const mine = myAllergies(),
      id = b.dataset.alg;
    setAllergies(mine.includes(id) ? mine.filter((x) => x !== id) : [...mine, id]);
  });
}
export const paintPicker = (root) => {
  const mine = myAllergies();
  root
    .querySelectorAll('[data-alg]')
    .forEach((b) => b.setAttribute('aria-pressed', String(mine.includes(b.dataset.alg))));
};

/** the warning for this visitor, or '' */
export function warning(line) {
  const { has, may } = clash(line, myAllergies());
  if (!has.length && !may.length) return '';
  const say = (l) =>
    l.map((x) => `<li><b class="font-semibold">${esc(x.name)}</b> in ${esc(join(x.where))}</li>`).join('');
  return `<div class="flex gap-3 rounded-2xl ${has.length ? 'bg-ketchup text-paper' : 'bg-mustard text-ink'} px-4 py-3 font-sans text-[14px] leading-snug" role="alert">${icon('warning-fill', 'mt-0.5 size-5')}<div>${has.length ? `<p class="font-semibold">Contains something you’re allergic to</p><ul>${say(has)}</ul>` : ''}${may.length ? `<p class="${has.length ? 'mt-1.5' : ''} font-semibold">May contain</p><ul>${say(may)}</ul>` : ''}</div></div>`;
}
/** one line, for small places. It leads to the full list */
export function shortWarning(line) {
  const { has, may } = clash(line, myAllergies()),
    l = has.length ? has : may;
  if (!l.length) return '';
  return `<a href="#inside" class="flex w-fit max-w-full items-center gap-2 rounded-full ${has.length ? 'bg-ink text-paper' : 'bg-mustard text-ink'} py-2 pr-4 pl-3 font-sans text-[14px] leading-tight font-semibold" role="alert">${icon('warning-fill', 'size-[18px]')}<span class="truncate">${has.length ? 'Contains' : 'May contain'} ${esc(join(l.map((x) => x.name.split(' /')[0].toLowerCase())))}</span></a>`;
}
/** everything that is known about the allergens of a line */
export function facts(line) {
  if (!CAT.allergens.on) return '';
  const { contains, may } = allergensOf(line),
    mine = myAllergies();
  const row = (map) =>
    [...map]
      .map(
        ([a, where]) =>
          `<li class="flex items-baseline justify-between gap-4 border-b border-current/12 py-1.5"><span class="font-semibold ${mine.includes(a) ? 'text-ketchup' : ''}">${esc(allergenName(a))}</span><span class="text-right text-[13px] opacity-70">${esc(where.join(', '))}</span></li>`,
      )
      .join('');
  return `<div class="js-alg-facts grid gap-3 font-sans text-[15px] leading-snug">
    <div><p class="mb-1 font-mono text-[11px] tracking-[.14em] uppercase opacity-70">Contains</p>${contains.size ? `<ul>${row(contains)}</ul>` : '<p class="opacity-75">None of the allergens on our list are part of the recipe. That is not a guarantee.</p>'}</div>
    ${may.size ? `<div><p class="mb-1 font-mono text-[11px] tracking-[.14em] uppercase opacity-70">May contain</p><ul>${row(may)}</ul></div>` : ''}
    <p class="flex gap-2 text-[13px] leading-snug opacity-80">${icon('info', 'size-[18px]')}<span>${esc(CAT.allergens.note)}</span></p></div>`;
}
/** small tags on the cards of a page: only for somebody who told us about an allergy */
export function tagCards(root) {
  const mine = myAllergies();
  root.querySelectorAll('[data-item]').forEach((el) => {
    const id = el.dataset.var ? `${el.dataset.item}-${el.dataset.var}` : el.dataset.line || el.dataset.item,
      { has, may } = mine.length ? clash({ id }, mine) : { has: [], may: [] };
    let t = el.querySelector(':scope .js-alg-tag');
    if (!has.length && !may.length) {
      t?.remove();
      return;
    }
    if (!t) {
      t = document.createElement('p');
      t.className = 'js-alg-tag alg-tag';
      (el.querySelector('.js-tag-spot') || el).append(t);
    }
    t.dataset.level = has.length ? 'has' : 'may';
    t.innerHTML = `${icon('warning-fill', 'size-4')}<span>${has.length ? 'Contains' : 'May contain'} ${esc(join((has.length ? has : may).map((x) => x.name.split(' /')[0].toLowerCase())))}</span>`;
  });
}
