/* The product sheet: everything about one product that is not a customised burger. Picture, sizes, choices (toppings, seasoning, dips), allergens,
   a note for the kitchen, how many. openSheet('soft-vanilla', { size, canvas })                                                               */
import { icon } from '@/engine/core/icon';
import { modal } from '@/engine/core/modal';
import { CAT, groupsFor } from '@/data/catalog';
import { MENU, money } from '@/data/menu';
import { dietMark } from '@/data/kit';
import { priceLine } from '@/data/price';
import { allows } from '@/state/diet';
import { addToCart } from '@/services/shop';
import { esc, facts, warning, picker, bindPicker, paintPicker } from '@/engine/shop/allergy';

const lineOf = (p, v) => (v ? `${p.id}-${v}` : MENU[p.id] ? p.id : Object.values(MENU).find((m) => m.pid === p.id)?.id);
export function openSheet(pid, { size = null, canvas = null } = {}) {
  const p = CAT.products[pid];
  if (!p) return;
  const vs = p.variants || [],
    s = {
      v: vs.length ? (vs.find((x) => x.id === size) || vs[pid === 'fries' ? 1 : 0]).id : null,
      opts: [],
      qty: 1,
      note: '',
    },
    id = () => lineOf(p, s.v),
    groups = () => groupsFor(id());
  const pic = p.img
    ? `<img src="${esc(p.img)}" alt="" class="relative mx-auto block size-full max-h-[380px] object-contain max-sm:max-h-[210px]">`
    : canvas
      ? '<canvas class="js-copy relative mx-auto block max-h-[380px] max-w-full object-contain max-sm:max-h-[200px]"></canvas>'
      : `<span class="relative font-display text-[clamp(60px,9vw,120px)] leading-[.84] uppercase opacity-90">${esc(p.name)}</span>`;
  const m = modal({
    label: p.name,
    wide: true,
    body: `
    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain sm:grid sm:grid-cols-[.8fr_1fr]">
      <div class="relative grid place-items-center overflow-hidden ${canvas && !p.img ? 'bg-char text-paper' : 'bg-paper-2'} p-6 max-sm:h-[230px] max-sm:p-3"><div class="halftone pointer-events-none absolute inset-0 opacity-[.07]" aria-hidden="true"></div>${pic}</div>
      <div class="flex flex-col gap-5 p-[clamp(20px,2.6vw,32px)]">
        <div class="pr-10"><p class="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-75">${dietMark(p.diet, 'size-[17px]')}${esc(p.tag || CAT.categories.find((c) => c.id === p.cat)?.name || '')}</p>
          <h2 class="font-display text-[clamp(36px,3.6vw,52px)] leading-[.9] uppercase">${esc(p.name)}</h2><p class="mt-2 font-sans text-[16px] leading-snug text-ink/75">${esc(p.desc || '')}</p></div>
        ${vs.length ? `<div class="flex rounded-full bg-ink/8 p-1" role="radiogroup" aria-label="Size">${vs.map((v) => `<button type="button" role="radio" class="js-v seg" data-v="${esc(v.id)}">${esc(v.name)}</button>`).join('')}</div>` : ''}
        <div class="js-groups grid gap-5"></div>
        <div class="js-warn empty:hidden"></div>
        ${CAT.allergens.on ? `<details class="fold"><summary>Allergens</summary><div class="js-facts pt-3"></div><p class="mt-4 mb-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-70">I’m allergic to</p>${picker()}</details>` : ''}
        <details class="fold"><summary>Note for the kitchen</summary><textarea class="js-note field mt-3 min-h-[76px]" maxlength="160" placeholder="For example: sauce on the side, please" aria-label="Note for the kitchen"></textarea></details>
      </div></div>
    <div class="flex items-center gap-4 border-t-2 border-ink/10 bg-paper px-[clamp(16px,2.6vw,32px)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div class="flex items-center rounded-full border-2 border-ink/15"><button type="button" class="js-less grid size-11 place-items-center rounded-full hover:bg-ink/10" aria-label="One less">${icon('remove', 'size-5')}</button><span class="js-qty w-6 text-center font-sans text-[17px] font-semibold tabular-nums">1</span><button type="button" class="js-more grid size-11 place-items-center rounded-full hover:bg-ink/10" aria-label="One more">${icon('add', 'size-5')}</button></div>
      <button type="button" class="js-put btn-red h-13 flex-1 justify-center px-4 text-[15px]"><span></span></button></div>`,
  });
  const q = (x) => m.root.querySelector(x);
  if (canvas && !p.img) {
    const c = q('.js-copy');
    c.width = canvas.width || 10;
    c.height = canvas.height || 10;
    try {
      c.getContext('2d').drawImage(canvas, 0, 0);
    } catch {
      /* not painted yet */
    }
  }
  const paint = () => {
    s.opts = s.opts.filter((o) => groups().some((g) => o.startsWith(`${g.id}:`)));
    const line = { id: id(), qty: s.qty, opts: s.opts },
      l = priceLine(line),
      dead = MENU[line.id]?.state !== 'on';
    m.root.querySelectorAll('.js-v').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === s.v)));
    q('.js-groups').innerHTML = groups()
      .map((g) => {
        const n = s.opts.filter((o) => o.startsWith(`${g.id}:`)).length;
        return `<fieldset><legend class="mb-2 flex w-full items-baseline justify-between gap-3 font-display text-[24px] leading-none uppercase"><span>${esc(g.title || g.name)}</span><span class="font-mono text-[11px] tracking-[.06em] normal-case opacity-65">${g.max ? `${n} of ${g.max}` : n || ''}</span></legend><div class="flex flex-wrap gap-1.5">${g.options
          .filter((o) => o.state === 'on' && allows(o))
          .map((o) => {
            const k = `${g.id}:${o.id}`;
            return `<button type="button" class="chip" data-opt="${esc(k)}" aria-pressed="${s.opts.includes(k)}">${esc(o.name)} <small>${Number(o.price) ? `+${money(o.price)}` : 'Free'}</small></button>`;
          })
          .join('')}</div></fieldset>`;
      })
      .join('');
    q('.js-warn').innerHTML = warning(line);
    if (q('.js-facts')) q('.js-facts').innerHTML = facts(line);
    paintPicker(m.root);
    q('.js-qty').textContent = s.qty;
    q('.js-put').disabled = dead;
    q('.js-put span').textContent = dead ? 'Sold out' : `Add to bag · ${money(l.amount)}`;
  };
  bindPicker(m.root);
  const again = () => m.root.isConnected && paint();
  document.addEventListener('allergies:change', again);
  m.root.addEventListener('click', async (e) => {
    const v = e.target.closest('.js-v'),
      o = e.target.closest('[data-opt]');
    if (v) s.v = v.dataset.v;
    else if (o) {
      const k = o.dataset.opt,
        g = groups().find((x) => k.startsWith(`${x.id}:`));
      if (s.opts.includes(k)) s.opts = s.opts.filter((x) => x !== k);
      else {
        const same = s.opts.filter((x) => x.startsWith(`${g.id}:`));
        if (g.max && same.length >= g.max) s.opts = s.opts.filter((x) => x !== same[0]);
        s.opts.push(k);
      }
    } else if (e.target.closest('.js-less')) s.qty = Math.max(1, s.qty - 1);
    else if (e.target.closest('.js-more')) s.qty = Math.min(20, s.qty + 1);
    else if (e.target.closest('.js-put')) {
      const key = addToCart(id(), s.qty, null, { opts: s.opts, note: q('.js-note').value.trim() });
      document.removeEventListener('allergies:change', again);
      m.close(true);
      const { openBag, pop } = await import('@/engine/shop/bag');
      pop();
      openBag(key);
      return;
    } else return;
    const f = document.activeElement?.dataset;
    paint();
    if (f?.opt) m.root.querySelector(`[data-opt="${CSS.escape(f.opt)}"]`)?.focus();
  });
  paint();
}
/** the visitor's allergies, from the button on the menu and in the bag */
export function openAllergies() {
  const m = modal({
    label: 'My allergies',
    body: `<div class="overflow-y-auto p-[clamp(22px,3vw,34px)]"><h2 class="pr-12 font-display text-[clamp(38px,4vw,52px)] leading-[.9] uppercase">Any allergies<span class="dot">?</span></h2><p class="mt-2 mb-5 font-sans text-[16px] leading-snug text-ink/75">Tap what you can’t eat. We mark it on the menu, and the kitchen sees it with your order.</p>${picker()}<p class="mt-5 flex gap-2 font-sans text-[14px] leading-snug text-ink/75">${icon('info', 'size-[19px]')}<span>${esc(CAT.allergens.note)}</span></p><button type="button" class="m-close-btn btn-red mt-6 h-12 w-full justify-center">Done</button></div>`,
  });
  bindPicker(m.root);
  const f = () => (m.root.isConnected ? paintPicker(m.root) : document.removeEventListener('allergies:change', f));
  document.addEventListener('allergies:change', f);
  m.root.querySelector('.m-close-btn').addEventListener('click', () => m.close());
}
