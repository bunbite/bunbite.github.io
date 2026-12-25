/* Menu page: word-by-word reveals, rows slide in as you scroll, the live kitchen pass, and the counter further down: fries, drinks
   and sides in live 3D with their sizes, then the trays and Bitey. All 3D is fetched only when its section is getting close. */
import { textTimeline, scrollText } from '@/engine/core/text';
import { awake } from '@/engine/core/awake';
import { DRINKS, SIDES, SIZES, money } from '@/data/menu';
import { BASES, KIT, layersOf } from '@/data/kit';
import { isVeg } from '@/state/diet';
import { bind } from '@/engine/shop/shelf';
import { dress } from '@/engine/core/dress';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let ctx = null,
  ios = [],
  pass = null,
  counter = null,
  off = [];

/** run `f` once, when `el` comes near and the live 3D may start. `past`: also when somebody lands below it at once (a refresh
    further down, the scrollbar, End): what `f` starts is needed there too */
function whenNear(el, margin, f, past = false) {
  if (!el || !window.IntersectionObserver) return;
  const io = new IntersectionObserver(
    async (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      await awake;
      if (!el.isConnected) return;
      try {
        await f();
      } catch (err) {
        console.error(err);
      }
    },
    { rootMargin: `${past ? 1e6 : 0}px 0px ${margin} 0px` },
  );
  io.observe(el);
  ios.push(io);
}
export async function init(container) {
  let hero;
  ctx = gsap.context(() => {
    const first = container.querySelector('section');
    hero = textTimeline(first);
    scrollText(container, { skip: [first], ctx: gsap.context(() => {}, container) }); // rows are prepared as they come near, not all at once
  }, container);
  const section = container.querySelector('.js-pass');
  // with Veg on, the ticket that waits there is the Garden Stack's (the HTML has the Classic's)
  if (isVeg() && section) {
    const b = BASES.garden,
      t = (c, v) => {
        section.querySelector(c).textContent = v;
      },
      rows = layersOf(b),
      lis = [...section.querySelectorAll('.js-lines > li')];
    t('.js-name', b.name);
    t('.js-kc', `${b.kcal} kcal`);
    t('.js-pr', money(b.price));
    section.querySelector('.js-make').href = '/customize?burger=garden';
    lis.forEach((li, i) => {
      const l = rows[i];
      if (!l) {
        li.remove();
        return;
      }
      li.children[1].textContent =
        KIT[l.id].short + (l.key.startsWith('heel') ? ' heel' : l.key.startsWith('crown') ? ' crown' : '');
    });
  }
  whenNear(section, '110%', async () => {
    const m = await import('@/engine/three/build-show');
    if (!section.isConnected) return;
    pass = m;
    debug.pass = m.debug;
    await m.start(section);
  });
  const swap = () => {
    pass?.restart();
    counter?.diet();
  };
  document.addEventListener('diet:change', swap);
  off.push(() => document.removeEventListener('diet:change', swap));
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)],
    on = (t, e, f) => {
      t.addEventListener(e, f);
      off.push(() => t.removeEventListener(e, f));
    };

  /* the buttons work straight away; the 3D joins in when it is there */
  let flavour = 'cola';
  const sizeOf = {};
  const setSize = (card, z) => {
    const id = card.dataset.side,
      s = SIDES[id];
    sizeOf[id] = z;
    card.querySelectorAll('[data-size]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.size === z)));
    card.querySelector('.js-price').textContent = money(s.price[z]);
    card.querySelector('.js-price').dataset.price = `${id}-${z}`;
    card.querySelector('.js-meta').textContent = `${s.pcs[z]} pcs · ${s.pcs[z] * s.kcal} kcal`;
    card.querySelector('[data-order]').dataset.order = `${id}-${z}`;
    counter?.side(id, z);
  };
  const setFlavour = (f) => {
    flavour = f;
    const d = DRINKS[f],
      sec = q('#drinks');
    qa('#drinks [data-flavour]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.flavour === f)));
    qa('#drinks [data-cup]').forEach((c) => {
      c.querySelector('[data-order]').dataset.order = `${f}-${c.dataset.cup}`;
      c.querySelector('[data-price]').dataset.price = `${f}-${c.dataset.cup}`;
      c.dataset.item = f;
    });
    q('#drinks [data-open]').dataset.open = f;
    dress(sec);
    q('.js-flavour').textContent = d.name;
    sec.dataset.bg = d.bg;
    sec.dataset.theme = d.theme;
    gsap.to(sec, {
      backgroundColor: d.bg,
      color: d.theme === 'dark' ? '#f4ecdd' : '#141110',
      duration: REDUCED ? 0 : 0.7,
      ease: 'power2.inOut',
    });
    const r = sec.getBoundingClientRect();
    if (r.top < 80 && r.bottom > 80)
      document.dispatchEvent(new CustomEvent('nav:color', { detail: { bg: d.bg, theme: d.theme } }));
    counter?.flavour(f);
  };
  on(container, 'click', (e) => {
    const z = e.target.closest('[data-size]'),
      f = e.target.closest('[data-flavour]');
    if (z) setSize(z.closest('[data-side]'), z.dataset.size);
    if (f && f.dataset.flavour !== flavour) setFlavour(f.dataset.flavour);
  });
  on(container, 'keydown', (e) => {
    const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      el = e.target.closest('[role=radio]');
    if (!s || !el) return;
    const all = [...el.parentElement.children];
    e.preventDefault();
    const n = all[(all.indexOf(el) + s + all.length) % all.length];
    n.click();
    n.focus();
  });
  off.push(bind(container));
  whenNear(
    q('#fries'),
    '90%',
    async () => {
      const m = await import('@/engine/three/counter');
      if (!container.isConnected) return;
      counter = m.start(container, { flavour: () => flavour, size: (id) => sizeOf[id] || 'm' });
      debug.counter = counter;
    },
    true,
  );
  void SIZES;
  ScrollTrigger.refresh();
  return { intro: gsap.timeline({ paused: true }).add(hero.play()) }; // wrapped: a bare timeline is awaitable
}
export function destroy() {
  ios.forEach((i) => i.disconnect());
  ios = [];
  pass?.stop();
  pass = null;
  counter?.stop();
  counter = null;
  off.forEach((f) => f());
  off = [];
  ctx?.revert();
  ctx = null;
}
export const debug = { pass: null, counter: null };
