/* Tip the rider from the tracking page, also after paying. Never chosen in advance. mountTip(box, order, onChange) */
import { icon } from '@/engine/core/icon';
import { addTip } from '@/services/shop';
import { CAT } from '@/data/catalog';
import { money } from '@/data/menu';
import { esc } from '@/engine/shop/allergy';
export function mountTip(box, order, onChange) {
  if (!box || !CAT.tips.on || order.old || !order.rider) {
    if (box) box.hidden = true;
    return null;
  }
  let own = false,
    pick = 0,
    busy = false,
    msg = '',
    shown = null;
  const paint = () => {
    const given = order.totals?.tip || 0,
      name = esc(order.rider.name);
    box.hidden = false;
    box.innerHTML = `<p class="flex items-center gap-2 font-sans text-[16px] font-semibold">${icon(given ? 'favorite-fill' : 'volunteer_activism', 'size-5 text-ketchup')}${given ? `You tipped ${name} ${money(given)}. Thank you!` : `Tip ${name}?`}</p>
      <div class="mt-2 flex flex-wrap gap-1.5">${CAT.tips.amounts.map((a) => `<button type="button" class="chip" data-t="${a}" aria-pressed="${pick === a && !own}">${given ? '+' : ''}${money(a).replace(/\.00$/, '')}</button>`).join('')}<button type="button" class="chip js-own" aria-pressed="${own}">Custom</button></div>
      ${own ? `<input class="field mt-2 w-36" type="number" inputmode="decimal" min="0" max="${CAT.tips.max}" step="0.5" placeholder="0.00" aria-label="Your tip" value="${pick || ''}">` : ''}
      ${pick || own ? `<button type="button" class="js-give btn-red mt-3 h-11 px-5 text-[14px]" ${busy || !pick ? 'disabled' : ''}>${busy ? 'Sending…' : `Give ${pick ? money(pick) : 'a tip'}`}</button><p class="mt-1.5 font-sans text-[13px] opacity-70">Demo payment: no card is charged.</p>` : ''}
      <p class="font-sans text-[13.5px] text-ketchup empty:hidden" role="status">${esc(msg)}</p>`;
  };
  box.onclick = async (e) => {
    const t = e.target.closest('[data-t]');
    if (t) {
      own = false;
      pick = pick === Number(t.dataset.t) ? 0 : Number(t.dataset.t);
      msg = '';
      paint();
      box.querySelector(`[data-t="${t.dataset.t}"]`)?.focus();
      return;
    }
    if (e.target.closest('.js-own')) {
      own = !own;
      pick = 0;
      msg = '';
      paint();
      box.querySelector('input')?.focus();
      return;
    }
    if (e.target.closest('.js-give') && pick && !busy) {
      busy = true;
      paint();
      try {
        onChange(await addTip(order, pick));
        pick = 0;
        own = false;
        msg = '';
      } catch (x) {
        msg = x.message;
      }
      busy = false;
      paint();
    }
  };
  box.oninput = (e) => {
    pick = Math.max(0, Math.min(Number(CAT.tips.max), Math.round((Number(e.target.value) || 0) * 100) / 100));
    const b = box.querySelector('.js-give');
    b.disabled = !pick;
    b.textContent = `Give ${pick ? money(pick) : 'a tip'}`;
  };
  paint();
  return {
    update(st) {
      const no = st.status === 'cancelled';
      if (no !== shown) {
        shown = no;
        box.hidden = no;
      }
    },
  };
}
