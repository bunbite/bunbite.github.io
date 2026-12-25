/* What the restaurant changed in the admin panel, put into the pages: names, prices, sold out, hidden sections, texts, address and brand name.
   The HTML already holds the starting catalogue, so nothing is touched while nothing was changed.
     data-price="fries-m"  data-name="classic"  data-desc="classic"  data-item="classic" (the whole card)  data-edit="menu.3" (a text)  data-block="menu.fries" (a section) */
import { CAT, DEFAULTS } from '@/data/catalog';
import { MENU, money } from '@/data/menu';
import { SHOP } from '@/data/config';
import { tagCards } from '@/engine/shop/allergy';

const put = (el, text) => {
  if (el.textContent.trim().replace(/\s+/g, ' ') === String(text).replace(/\s+/g, ' ')) return;
  el._split?.revert();
  el._split = null;
  el.textContent = text;
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** a headline keeps the site's red dot, and its last word never stands alone with it on a new line */
const head = (t) =>
  t
    .split('\n')
    .map((l, i, all) => {
      const m = i === all.length - 1 && /^(.*?)(\S+)([.!?])$/.exec(l);
      return m
        ? `${esc(m[1])}<span class="whitespace-nowrap">${esc(m[2])}<span class="dot">${m[3]}</span></span>`
        : esc(l);
    })
    .join('<br>');

const first = (pid) => MENU[pid] || Object.values(MENU).find((m) => m.pid === pid);
/** the words on the pages that come from the settings */
function words(root) {
  const d = DEFAULTS.shop,
    s = SHOP,
    pairs = [
      [d.street, s.street],
      [d.phone, s.phone],
      [d.email, s.email],
      [`${d.city} ${d.pin}`, `${s.city} ${s.pin}`],
      [d.city.split(',')[0], s.city.split(',')[0]],
      [d.brand, CAT.shop.brand],
    ].filter(([a, b]) => a && b && a !== b);
  root._words ||= [];
  root._words.forEach(([n, t]) => {
    if (n.isConnected) n.data = t;
  });
  root._words = [];
  if (!pairs.length) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('[data-own-words]')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    let t = n.data;
    for (const [a, b] of pairs) t = t.split(a).join(b);
    if (t !== n.data) {
      root._words.push([n, n.data]);
      n.data = t;
    }
  }
  root.querySelectorAll?.('a[href^="tel:"]').forEach((a) => {
    if (a.textContent.includes(s.phone)) a.href = `tel:${s.phone.replace(/[^\d+]/g, '')}`;
  });
}
export function dress(root) {
  root.querySelectorAll('[data-price]').forEach((el) => {
    const m = MENU[el.dataset.price];
    if (m) put(el, money(m.price));
  });
  root.querySelectorAll('[data-name]').forEach((el) => {
    const m = CAT.products[el.dataset.name];
    if (m) put(el, m.name);
  });
  root.querySelectorAll('[data-desc]').forEach((el) => {
    const m = CAT.products[el.dataset.desc],
      d = DEFAULTS.products[el.dataset.desc];
    if (m && d && (m.desc !== d.desc || el.dataset.changed)) {
      el.dataset.changed = 1;
      put(el, m.desc);
    }
  });
  root.querySelectorAll('[data-item]').forEach((el) => {
    const m = first(el.dataset.item),
      st = !m ? 'off' : el.dataset.var ? MENU[`${el.dataset.item}-${el.dataset.var}`]?.state || 'off' : m.state;
    el.dataset.state = st;
    el.querySelectorAll('.btn, .btn-red, [data-order]').forEach((b) => {
      if (b.tagName === 'BUTTON') b.disabled = st !== 'on';
      else {
        b.toggleAttribute('inert', st !== 'on');
        b.setAttribute('aria-disabled', String(st !== 'on'));
      }
    });
  });
  // categories and blocks that are switched off
  const off = new Set([...CAT.categories.filter((c) => !c.on).map((c) => `menu.${c.id}`), ...CAT.content.hidden]);
  root.querySelectorAll('[data-block]').forEach((el) => el.toggleAttribute('data-off', off.has(el.dataset.block)));
  root
    .querySelectorAll('[data-chip]')
    .forEach((el) => el.toggleAttribute('data-off', off.has(`menu.${el.dataset.chip}`)));
  // texts
  root.querySelectorAll('[data-edit]').forEach((el) => {
    const t = CAT.content.texts[el.dataset.edit];
    if (el._first === undefined && !t) return;
    el._first ??= [el.innerHTML, el.dataset.vegHtml];
    el._split?.revert();
    el._split = null;
    if (!t) {
      el.innerHTML = el._first[0];
      if (el._first[1]) el.dataset.vegHtml = el._first[1];
      delete el._first;
      return;
    }
    const h =
      /^H[123]$/.test(el.tagName) || el.dataset.split === 'head' ? head(t) : t.split('\n').map(esc).join('<br>');
    el.innerHTML = h;
    if (el._first[1]) {
      delete el.dataset.shown;
      el.dataset.vegHtml = h;
    }
  });
  words(root);
  tagCards(root);
}
/** the brand name in the browser tab, also after a page change (Next.js writes a new title then) */
function title() {
  const a = DEFAULTS.shop.brand,
    b = CAT.shop.brand;
  if (a !== b && document.title.includes(a)) document.title = document.title.split(a).join(b);
}
new MutationObserver(title).observe(document.head, { childList: true, subtree: true, characterData: true });
export function dressShell() {
  ['loader', 'curtain', 'nav', 'mobile-menu', 'bag', 'order'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) dress(el);
  });
  title();
  // a longer name gets smaller letters, so the logo keeps its place
  const n = [...CAT.shop.brand].length,
    d = DEFAULTS.shop.brand.length;
  if (n > d) document.documentElement.style.setProperty('--logo-fit', (d / n).toFixed(3));
  else document.documentElement.style.removeProperty('--logo-fit');
}
