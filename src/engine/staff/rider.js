/* The rider's page. A rider opens the personal link from the admin panel (/rider#arjun.secret); the link is the key and is kept on that phone.
   Every delivery: where to, what, allergies and notes, the steps, and the chat with the customer.                                             */
import { $, esc, icon, toast, clock, ago, ding } from '@/engine/staff/panel';
import { GET, POST } from '@/services/api';
import { CAT } from '@/data/catalog';
import { money } from '@/data/menu';
import { freshCatalog } from '@/services/api';

const app = $('#app'),
  hash = decodeURIComponent(location.hash.slice(1));
if (/^[\w-]+\.[a-z0-9]{20,}$/.test(hash)) {
  localStorage.setItem('bb:rider', hash);
  history.replaceState(null, '', location.pathname);
}
const key = () => ({ 'x-rider': localStorage.getItem('bb:rider') || '' });
let data = null,
  open = null,
  sig = '',
  unread = new Map(),
  first = true;
const LABEL = { confirmed: 'New', preparing: 'In the kitchen', out: 'On the way', delivered: 'Delivered' };

function card(o) {
  const done = o.status === 'delivered',
    chat = o.chat.messages,
    map = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${o.customer.address}, ${o.customer.area}`)}`,
    news = chat.filter((m) => m.from === 'customer').length - (unread.get(o.id) || 0);
  return `<article class="card grid" data-id="${esc(o.id)}">
    <div class="row between"><span class="pill ${o.status === 'out' ? 'red' : done ? 'grn' : 'mus'}">${LABEL[o.status] || o.status}${o.near && !done ? ', nearby' : ''}</span><small>${esc(o.id)} · ${ago(o.placedAt)}</small></div>
    <div><p class="addr">${esc(o.customer.address)}</p><p>${esc(o.customer.area)}</p>${o.customer.instructions ? `<p class="said" style="margin-top:8px">${esc(o.customer.instructions)}</p>` : ''}</div>
    <div class="row"><b class="grow">${esc(o.customer.name)}</b>${o.customer.phone ? `<a class="btn" href="tel:${esc(o.customer.phone.replace(/[^\d+]/g, ''))}">${icon('call')}Call</a>` : ''}<a class="btn" href="${esc(map)}" target="_blank" rel="noopener">${icon('location_on')}Map</a></div>
    ${o.allergies.length ? `<p class="alarm"><b>Allergy</b>${esc(o.allergies.join(', '))}</p>` : ''}
    <p>${o.items.map((l) => `${l.qty}× ${esc(l.name)}`).join(', ')}</p>${o.note ? `<p class="said">${esc(o.note)}</p>` : ''}
    <div class="row between"><span>Order ${money(o.total)}</span>${o.tip ? `<b>Your tip: ${money(o.tip)}</b>` : ''}</div>
    ${done ? '' : o.status === 'out' ? `<div class="grid g2 keep2"><button class="btn big" data-do="near" ${o.near ? 'disabled' : ''}>I’m nearby</button><button class="btn main big" data-do="delivered">${icon('check')}Delivered</button></div>` : `<button class="btn main big" data-do="out">${icon('two_wheeler')}Picked up</button>`}
    ${o.chat.open || chat.length ? `<button class="btn" data-do="chat" aria-expanded="${open === o.id}">${icon('chat')}Messages${chat.length ? ` (${chat.length})` : ''}${news > 0 && open !== o.id ? ` <span class="pill red">${news} new</span>` : ''}</button>` : ''}
    ${open === o.id ? `<div class="grid"><ul class="msgs">${chat.map((m) => `<li class="${m.from === 'customer' ? '' : 'me'}">${esc(m.text)}<small>${m.from === 'auto' ? 'Automatic · ' : ''}${clock(m.at)}</small></li>`).join('') || '<li>No messages yet.</li>'}</ul>${o.chat.open ? `<div class="row">${CAT.chat.riderQuick.map((q) => `<button class="tag" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><form class="row"><input class="grow" type="text" style="width:auto" maxlength="300" placeholder="Write to ${esc(o.customer.name)}" aria-label="Your message"><button class="btn main">Send</button></form>` : '<p class="soft">The chat closed when the order arrived.</p>'}</div>` : ''}
  </article>`;
}
function render() {
  const live = data.orders.filter((o) => o.status !== 'delivered'),
    past = data.orders.filter((o) => o.status === 'delivered').slice(0, 8),
    s = JSON.stringify([data, open, [...unread]]);
  if (s === sig) return;
  const typing = $('form input'),
    had = typing && document.activeElement === typing ? typing.value : typing?.value || null,
    focus = document.activeElement === typing;
  sig = s;
  app.innerHTML = `<main class="rider"><header class="row between"><div><h1>Hi ${esc(data.rider.name)}</h1><small>${live.length ? `${live.length} ${live.length === 1 ? 'delivery' : 'deliveries'} for you` : 'Nothing to deliver right now'}</small></div>${data.tips ? `<span class="pill grn">Tips today ${money(data.tips)}</span>` : ''}</header>${live.map(card).join('') || '<p class="empty"><b>All done</b>New deliveries show up here by themselves.</p>'}${past.length ? `<h2>Delivered</h2>${past.map(card).join('')}` : ''}</main>`;
  const i = $('form input');
  if (i && had) {
    i.value = had;
  }
  if (i && focus) i.focus();
  const m = $('.msgs');
  if (m) m.scrollTop = m.scrollHeight;
}
const counts = () =>
  Object.fromEntries(
    (data?.orders || []).map((o) => [o.id, o.chat.messages.filter((m) => m.from === 'customer').length]),
  );
async function load() {
  try {
    const was = counts();
    data = await GET('rider/orders', {}, key());
    if (first) for (const [k, n] of Object.entries(counts())) unread.set(k, n);
    const now = counts();
    if (!first && Object.entries(now).some(([k, n]) => n > (was[k] ?? 0) || !(k in was))) {
      ding();
      navigator.vibrate?.(120);
    }
    if (open) unread.set(open, now[open] || 0);
    first = false;
    render();
  } catch (e) {
    if (e.status === 401)
      app.innerHTML = `<main class="rider"><div class="card grid"><h1>Rider page</h1><p>${esc(e.message)}</p><p class="soft">The restaurant finds your personal link in its panel under Riders.</p></div></main>`;
    else if (!data) app.innerHTML = `<p class="wait">${esc(e.message)}</p>`;
  }
}
const act = async (b, f) => {
  b.disabled = true;
  try {
    await f();
    sig = '';
    await load();
  } catch (e) {
    toast(e.message, true);
    b.disabled = false;
  }
};
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]'),
    q = e.target.closest('[data-q]'),
    id = e.target.closest('[data-id]')?.dataset.id;
  if (q) return act(q, () => POST('rider/chat', { id, text: q.dataset.q }, key()));
  if (!b) return;
  if (b.dataset.do === 'chat') {
    open = open === id ? null : id;
    if (open) unread.set(id, counts()[id] || 0);
    render();
    return;
  }
  if (b.dataset.do === 'delivered' && !confirm('Is this order with the customer?')) return;
  act(b, () => POST('rider/status', { id, status: b.dataset.do }, key()));
});
app.addEventListener('submit', (e) => {
  e.preventDefault();
  const i = $('input', e.target),
    text = i.value.trim(),
    id = e.target.closest('[data-id]').dataset.id;
  if (!text) return;
  act($('button', e.target), async () => {
    await POST('rider/chat', { id, text }, key());
    i.value = '';
  });
});
await freshCatalog(true);
load();
setInterval(() => {
  if (!document.hidden) load();
}, 6000);
addEventListener('visibilitychange', () => {
  if (!document.hidden) load();
});
