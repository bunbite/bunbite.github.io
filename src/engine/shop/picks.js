/* Homepage controls: small 3D pictures of the ingredients under each label, plus the "your build" dock. The chosen one stands out,
   a click changes that layer of the big burger. They only read and write the shared build (data/build.js). The 3D burger, the labels,
   the price and the buttons all repaint from the same 'build:change' event, so nothing can get out of step.
   No three.js in here: the options work before the 3D has finished loading. home.js then paints the pictures (thumbs.js).          */
import { icon } from '@/engine/core/icon';
import { KIT, BASES, byCat } from '@/data/kit';
import {
  getBuild,
  resetAll,
  isOriginal,
  setBun,
  setMain,
  setCheese,
  setBaseSauce,
  toggleVeg,
  changesOf,
  undoChange,
  priceOf,
  kcalOf,
  layerCount,
} from '@/state/build';
import { allows, getDiet, START } from '@/state/diet';
import { money } from '@/data/menu';
import { gsap } from '@/engine/core/gsap';

const VEG = {
  veg0: ['lettuce', 'rocket'],
  veg1: ['tomato', 'pepper', 'avocado'],
  veg2: ['onion', 'pickles', 'jalapeno'],
};
VEG.vegall = [...VEG.veg0, ...VEG.veg1, ...VEG.veg2];
const NONE = { id: null, name: 'No cheese', short: 'No cheese', tag: ['—', 'No cheese', 'Kept simple'] };
const NO_SAUCE = { id: '', short: 'No sauce', tag: ['—', 'No sauce', 'Dry base'] };
const EMPTY = [
  ['—', 'No leaves', 'Tap to add'],
  ['—', 'Nothing here', 'Tap to add'],
  ['—', 'Nothing here', 'Tap to add'],
];

/* one of these at a time: [what is on offer, is it chosen, choose it] */
const ONE = {
  bun: { label: 'Bun', list: () => byCat('bun'), on: (b, id) => b.bun === id, set: setBun },
  sauce: { label: 'Sauce', list: () => byCat('sauce'), on: (b, id) => b.sauces[0] === id, set: setBaseSauce },
  main: { label: 'Protein', list: () => byCat('main').filter(allows), on: (b, id) => b.main === id, set: setMain },
  cheese: { label: 'Cheese', list: () => [...byCat('cheese'), NONE], on: (b, id) => b.cheese === id, set: setCheese },
};
const listOf = (kind) => (VEG[kind] ? VEG[kind].map((id) => KIT[id]) : ONE[kind].list());
const TICK = icon('check', 'size-3');
const optHTML = (k, many) =>
  `<button type="button" class="opt" ${many ? 'aria-pressed="false"' : 'role="radio" aria-checked="false"'} data-opt="${k.id ?? 'none'}" aria-label="${k.name}"><span class="opt-pic ${k.id ? 'is-loading' : 'opt-none'}" style="--c:${k.dot || 'transparent'}">${k.id ? '<canvas aria-hidden="true"></canvas>' : ''}</span><span class="opt-name">${k.short}</span><i class="opt-tick" aria-hidden="true">${TICK}</i></button>`;

let cards = [];
/** every little picture on the page, for thumbs.js: { id, pick, el, thumb, cv, sig, tone } */
export const optionCards = () => cards;
function paintPick(el, b, animate) {
  const kind = el.dataset.pick,
    many = !!VEG[kind],
    list = listOf(kind),
    ids = list.map((k) => k.id).join();
  if (el.dataset.ids !== ids) {
    // first time, or the other side of Veg / Non-Veg
    el.dataset.ids = ids;
    el.innerHTML = `<div class="opts" style="--n:${list.length}" role="${many ? 'group' : 'radiogroup'}" aria-label="${many ? 'Veggies' : ONE[kind].label}">${list.map((k) => optHTML(k, many)).join('')}</div>`;
    const tone = el.closest('[data-bg]')?.dataset.bg === '#f2b32a' ? '#e0583a' : '#f2b32a'; // a mustard coaster cannot be seen on mustard
    cards = cards
      .filter((c) => c.pick !== el)
      .concat(
        [...el.querySelectorAll('canvas')].map((cv) => ({
          id: cv.closest('.opt').dataset.opt,
          pick: el,
          el: cv.closest('.opt'),
          thumb: cv.parentElement,
          cv,
          sig: '',
          tone,
        })),
      );
    document.dispatchEvent(new CustomEvent('picks:new'));
  }
  el.querySelectorAll('.opt').forEach((o) => {
    const id = o.dataset.opt === 'none' ? null : o.dataset.opt,
      on = many ? b.veggies.includes(id) : ONE[kind].on(b, id),
      at = many ? 'aria-pressed' : 'aria-checked',
      was = o.getAttribute(at) === 'true';
    o.setAttribute(at, String(on));
    if (!many) o.tabIndex = on ? 0 : -1;
    // on phones the row scrolls sideways: bring the chosen one into view
    if (on && !was && !many) {
      const row = o.closest('.picks-inline');
      if (row?.firstElementChild === el && row.scrollWidth > row.clientWidth)
        row.scrollTo({
          left: o.offsetLeft - row.clientWidth / 2 + o.offsetWidth / 2,
          behavior: animate ? 'smooth' : 'auto',
        });
    }
  });
  if (!many && !el.querySelector('[tabindex="0"]')) el.querySelector('.opt').tabIndex = 0; // "no sauce": the keyboard still gets in
}

/* the labels themselves ("Brioche heel · Butter-toasted") follow the choice */
function setText(el, text, animate) {
  if (!el || (el._split ? (el._txt ?? el.textContent) : el.textContent).trim() === text) return;
  el._split?.revert();
  el._split = null;
  el._txt = text;
  el.textContent = text;
  if (animate) gsap.from(el, { y: 9, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' });
}
function tagsOf(b) {
  const veg = (k) => {
    const id = VEG[`veg${k}`].find((v) => b.veggies.includes(v));
    return id ? KIT[id].tag : EMPTY[k];
  };
  const main = KIT[b.main].tag;
  return {
    heel: KIT[b.bun].tag,
    crown: KIT[b.bun].tagTop,
    cheese: (KIT[b.cheese] || NONE).tag,
    main: b.qty > 1 ? [main[0], `${main[1]} ×2`, main[2]] : main,
    veg0: veg(0),
    veg1: veg(1),
    veg2: veg(2),
  };
}

const WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
];

let root = null,
  off = [],
  recent = [],
  away = 0;
/** draw the controls into the homepage and keep them in step with the build. Safe to call twice. */
export function mount(container) {
  if (root === container) return;
  unmount();
  root = container;
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)];
  const picks = qa('.js-pick'),
    chips = q('.js-dock-chips'),
    dock = q('.js-dock'),
    reset = q('.js-reset-build'),
    said = q('.js-reset-say');

  function paint(animate) {
    const b = getBuild(),
      ch = changesOf(b),
      mine = ch.length > 0;
    picks.forEach((el) => paintPick(el, b, animate));
    const tags = tagsOf(b);
    qa('[data-tag]').forEach((n) => {
      const sp = n.querySelectorAll('[data-split]');
      tags[n.dataset.tag].forEach((t, i) => setText(sp[i], t, animate));
    });

    const s0 = KIT[b.sauces[0]] || NO_SAUCE;
    q('.js-chalk-sauce').textContent = b.sauces[0]
      ? `${s0.short.toUpperCase()} · ${s0.tag[0].replace('ml', ' ML')}`
      : 'NO SAUCE';
    q('.js-chalk-bun').textContent = `TOASTED ${KIT[b.bun].short.toUpperCase()} BASE`;

    // the dock: at most three changes at a time, the newest ones; the rest live in the full builder
    const keys = ch.map((c) => `${c.kind}:${c.cat}:${c.id}`);
    recent = [...recent.filter((k) => keys.includes(k)), ...keys.filter((k) => !recent.includes(k))];
    const shown = recent.slice(-3),
      rest = ch.length - shown.length;
    const have = new Map([...chips.children].map((li) => [li.dataset.key, li]));
    have.forEach((li, k) => {
      if (!shown.includes(k)) li.remove();
    });
    shown.forEach((k) => {
      if (have.has(k)) return chips.appendChild(have.get(k));
      const c = ch[keys.indexOf(k)],
        li = document.createElement('li');
      li.dataset.key = k;
      li.innerHTML = `<button type="button" class="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full bg-paper pr-2.5 pl-3.5 font-sans text-[13px] font-medium whitespace-nowrap text-ink shadow-[0_10px_26px_-12px_rgba(0,0,0,.55),0_0_0_1.5px_rgba(20,17,16,.12)] transition-colors duration-300 hover:bg-mustard max-xl:h-9" aria-label="Undo: ${c.label}">${{ add: '+ ', remove: '− ', swap: '' }[c.kind]}${c.label}${icon('close', 'size-4')}</button>`;
      li.firstChild.addEventListener('click', () => {
        const cur = changesOf().find((x) => `${x.kind}:${x.cat}:${x.id}` === k);
        if (cur) undoChange(cur);
      });
      chips.appendChild(li);
      if (animate)
        gsap.from(li, { y: 18, scale: 0.8, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.8)', clearProps: 'all' });
    });
    q('.js-dock-label').textContent = ch.length > 3 ? 'More customizations' : mine ? 'Customize fully' : 'Customize';
    const n = q('.js-dock-n');
    n.hidden = !mine;
    n.textContent = isStack() ? ch.length : rest > 0 ? `+${rest}` : ch.length;
    dock.dataset.count = ch.length;
    reset.setAttribute('aria-label', `Reset customization: back to the original ${BASES[START[getDiet()]].short}`);
    // Reset shows as soon as the burger is not the original any more. On phones the whole bar comes and goes with it (data-own)
    const own = !isOriginal(b),
      had = reset.classList.contains('inline-flex');
    clearTimeout(away);
    if (own || !animate) dock.dataset.own = String(own);
    else
      away = setTimeout(() => {
        dock.dataset.own = 'false';
      }, 3200);
    reset.classList.toggle('hidden', !own);
    reset.classList.toggle('inline-flex', own);
    if (own && !had && animate)
      gsap.fromTo(
        reset,
        { scale: 0.6, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)', clearProps: 'all' },
      );

    // the page's own order buttons order what is on screen
    qa('.sec [data-order]').forEach((a) => {
      a.dataset.order = mine ? 'build' : b.base;
      const t =
        [...a.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()) ||
        a.querySelector('.js-bite-label')?.firstChild;
      if (t && /Order (the|your) \S/.test(t.textContent))
        t.textContent = t.textContent.replace(
          /Order (the|your) .*\S/,
          mine ? 'Order your burger' : `Order the ${BASES[b.base].short}`,
        );
    });
    const layers = layerCount(b);
    q('.js-bite-price').textContent = money(priceOf(b));
    setText(q('.js-bite-layers'), String(layers));
    setText(q('.js-bite-kcal'), String(kcalOf(b)));
    setText(
      q('.js-bite-lede'),
      `${WORDS[layers] || layers} layers. One bite. ${mine ? `Your ${BASES[b.base].short}` : b.base === 'classic' ? 'The BUNBITE Classic' : `The ${BASES[b.base].name}`}, made to order for pickup or delivery.`,
    );
  }

  // the sauce control hangs under the chalk label of the drawing, which scales with the window
  const chalk = q('.js-chalk-sauce'),
    under = q('.js-chalk-pick'),
    host = q('#sauce');
  const hang = () => {
    const t = chalk.getBoundingClientRect(),
      h = host.getBoundingClientRect();
    if (!t.width) return;
    const pad = 36,
      w = under.offsetWidth || 340;
    Object.assign(under.style, {
      top: `${Math.min(t.bottom - h.top + 10, h.height - under.offsetHeight - 84)}px`,
      left: `${Math.max(pad, Math.min(t.left - h.left - 40, h.width - w - pad))}px`,
      right: 'auto',
    });
  };
  addEventListener('resize', hang);
  document.fonts?.ready.then(hang);

  const onClick = (e) => {
    if (e.target.closest('.js-reset-build')) {
      // everything back to the original: the chips fold away, the 3D burger swaps its layers one by one
      if (reset.dataset.busy) return;
      reset.dataset.busy = '1';
      gsap
        .timeline({
          onComplete: () => {
            delete reset.dataset.busy;
          },
        })
        .to(
          reset.querySelector('.js-reset-icon'),
          { rotation: '-=360', duration: 0.7, ease: 'power2.inOut', transformOrigin: '50% 50%' },
          0,
        )
        .to(
          [...chips.children],
          { y: 14, scale: 0.8, autoAlpha: 0, duration: 0.25, stagger: 0.04, ease: 'power2.in' },
          0,
        )
        .add(() => {
          recent = [];
          resetAll();
        }, 0.3)
        .add(() => {
          said.textContent = `Back to the original ${BASES[getBuild().base].short}`;
          gsap
            .timeline()
            .fromTo(said, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3 })
            .to(said, { autoAlpha: 0, duration: 0.3 }, 2.2);
        }, 0.35);
      return;
    }
    const o = e.target.closest('.opt');
    if (!o) return;
    const kind = o.closest('.js-pick').dataset.pick,
      id = o.dataset.opt === 'none' ? null : o.dataset.opt;
    if (VEG[kind]) {
      if (toggleVeg(id).full)
        gsap.fromTo(o, { x: -5 }, { x: 0, duration: 0.45, ease: 'elastic.out(1.6, 0.3)', clearProps: 'x' });
      return;
    }
    if (!ONE[kind].on(getBuild(), id)) ONE[kind].set(id);
  };
  // arrow keys go to the next option and choose it, as in any group of choices
  const onKey = (e) => {
    const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      o = e.target.closest('.opt[role=radio]');
    if (!s || !o) return;
    e.preventDefault();
    e.stopPropagation();
    const all = [...o.parentElement.children],
      n = all[(all.indexOf(o) + s + all.length) % all.length];
    n.click();
    n.focus({ preventScroll: true });
  };
  container.addEventListener('keydown', onKey);
  container.addEventListener('click', onClick);
  const onBuild = () => paint(true);
  document.addEventListener('build:change', onBuild);
  // the dock steps aside where the page has its own buttons: the last section (Customize it) and the footer
  const hide = new Set(),
    io = new IntersectionObserver(
      (es) => {
        es.forEach((x) => hide[x.isIntersecting ? 'add' : 'delete'](x.target.id));
        const gone = hide.has('footer') || hide.has('bite');
        gsap.to(dock, {
          autoAlpha: gone ? 0 : 1,
          y: gone ? 24 : 0,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      },
      { rootMargin: '-35% 0px -20% 0px' },
    );
  ['#bite', '#footer'].forEach((s) => q(s) && io.observe(q(s)));
  paint(false);
  hang();
  off = [
    () => removeEventListener('resize', hang),
    () => container.removeEventListener('click', onClick),
    () => document.removeEventListener('build:change', onBuild),
    () => container.removeEventListener('keydown', onKey),
    () => io.disconnect(),
  ];
}
export function unmount() {
  off.forEach((f) => f());
  off = [];
  root = null;
  cards = [];
}
const isStack = () => matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5)').matches;
