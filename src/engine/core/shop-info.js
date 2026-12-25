/* Fills the shop's address, phone, links and opening hours (data/config.js) into any [data-shop] element of a page. */
import { SHOP, openState, mapsUrl, telUrl, clock } from '@/data/config';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function fillInfo(container) {
  const set = (k, v, attr) =>
    container
      .querySelectorAll(`[data-shop="${k}"]`)
      .forEach((el) => (attr ? el.setAttribute(attr, v) : (el.textContent = v)));
  set('street', SHOP.street);
  set('area', `${SHOP.area}, ${SHOP.city} ${SHOP.pin}`);
  set('phone', SHOP.phone);
  set('email', SHOP.email);
  set('phone-link', telUrl(), 'href');
  set('email-link', `mailto:${SHOP.email}`, 'href');
  set('maps-link', mapsUrl(), 'href');
  const st = openState();
  container.querySelectorAll('.js-open').forEach((el) => {
    el.dataset.open = String(st.open);
    el.querySelector('span').textContent = st.label;
  });
  const today = new Date().getDay();
  const rows = SHOP.hours
    .map((h) => {
      const d = h.days.length > 1 ? `${DAYS[h.days[0]]} – ${DAYS[h.days[h.days.length - 1]]}` : DAYS[h.days[0]];
      return `<div class="flex justify-between gap-6 py-1.5 ${h.days.includes(today) ? 'font-semibold text-ketchup' : ''}"><dt>${d}${h.days.includes(today) ? ' · today' : ''}</dt><dd class="tabular-nums">${clock(h.open)} – ${clock(h.close)}</dd></div>`;
    })
    .join('');
  container.querySelectorAll('.js-hours').forEach((el) => (el.innerHTML = rows));
}
