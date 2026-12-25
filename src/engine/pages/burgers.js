/* Burger line-up slider: big burger in the centre with its specs, the next one waiting in the
   top-right corner, the previous one in the bottom-left. Moving the slider swaps all three at once:
   layers spread apart while a burger travels and re-stack (with a little squash) when it lands.
   The burgers are the recipes of data/kit.js built from the same 3D ingredients as the builder, so Customize always opens
   exactly the burger you were looking at. The Veg / Non-Veg switch in the header decides which of them are in the line-up. */
import { icon } from '@/engine/core/icon';
import * as THREE from 'three';
import {
  vw,
  vh,
  getGL,
  makeCamera,
  blobShadow,
  halfH,
  isTouch,
  perf,
  frameSample,
  needsDraw,
  prepare,
  showCanvas,
} from '@/engine/three/gl';
import { textTimeline } from '@/engine/core/text';
import { slots } from '@/engine/three/fit';
import { BurgerStack } from '@/engine/three/stack3d';
import { BASES, DIET, dietMark } from '@/data/kit';
import { money } from '@/data/menu';
import { allows } from '@/state/diet';
import { studio } from '@/engine/three/studio';
import { burgerProduct } from '@/engine/three/burger-card';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LOOK = [
  {
    id: 'classic',
    word: 'Classic',
    title: 'BUNBITE<br>Classic',
    tag: 'Bestseller · since day one',
    bg: '#c8231b',
    theme: 'dark',
    accent: '#f2b32a',
    heat: 1,
    desc: 'The one that started it all — smoke sauce, dry-aged beef, aged cheddar and the crisp stuff, on toasted brioche.',
    specs: [
      ['Patty', '180 g dry-aged'],
      ['Cheese', 'Aged cheddar'],
      ['Sauce', 'House smoke'],
    ],
  },
  {
    id: 'double',
    word: 'Double',
    title: 'Double<br>Smash',
    tag: 'Big appetite',
    bg: '#f2b32a',
    theme: 'light',
    accent: '#c8231b',
    heat: 1,
    desc: 'Two thin patties smashed hard for lacy, crunchy edges, double cheddar, pickles and onion.',
    specs: [
      ['Patty', '2 × 120 g smashed'],
      ['Cheese', 'Double cheddar'],
      ['Extras', 'Pickles · onion'],
    ],
  },
  {
    id: 'fire',
    word: 'Fire',
    title: 'Smoke<br>&amp; Fire',
    tag: 'Hot · charcoal bun',
    bg: '#151110',
    theme: 'dark',
    accent: '#f2b32a',
    heat: 3,
    desc: 'Charcoal brioche, pepper jack, charred jalapeño, crispy shallots and chipotle on a dry-aged patty.',
    specs: [
      ['Patty', '180 g dry-aged'],
      ['Cheese', 'Pepper jack'],
      ['Heat', 'Jalapeño · chipotle'],
    ],
  },
  {
    id: 'garden',
    word: 'Garden',
    title: 'Garden<br>Stack',
    tag: 'Grilled · fresh',
    bg: '#1f4a33',
    theme: 'dark',
    accent: '#f2b32a',
    heat: 0,
    desc: 'A thick slab of grilled halloumi, roast red pepper, peppery rocket, vine tomato and basil aioli.',
    specs: [
      ['Main', 'Grilled halloumi'],
      ['Greens', 'Rocket · tomato'],
      ['Sauce', 'Basil aioli'],
    ],
  },
  {
    id: 'paneer',
    word: 'Tandoor',
    title: 'Tandoori<br>Stack',
    tag: 'Charred · seeded bun',
    bg: '#1f4a33',
    theme: 'dark',
    accent: '#f2b32a',
    heat: 2,
    desc: 'Charred tandoori paneer on a seeded bun, with roast pepper, red onion, jalapeño and slow-roasted garlic cream.',
    specs: [
      ['Main', 'Tandoori paneer'],
      ['Bun', 'Seeded multigrain'],
      ['Heat', 'Jalapeño'],
    ],
  },
  {
    id: 'aloo',
    word: 'Crunch',
    title: 'Bombay<br>Crunch',
    tag: 'Street style',
    bg: '#f2b32a',
    theme: 'light',
    accent: '#c8231b',
    heat: 2,
    desc: 'A golden aloo patty with peas and spice, melted cheddar, chipotle and cold, crisp salad on brioche.',
    specs: [
      ['Main', 'Crispy aloo'],
      ['Cheese', 'Aged cheddar'],
      ['Sauce', 'Chipotle'],
    ],
  },
  {
    id: 'forest',
    word: 'Forest',
    title: 'Forest<br>Melt',
    tag: 'Earthy · pretzel bun',
    bg: '#1f4a33',
    theme: 'dark',
    accent: '#f2b32a',
    heat: 0,
    desc: 'Butter-browned mushrooms over halloumi and melting pepper jack, wild rocket and garlic cream, in a pretzel bun.',
    specs: [
      ['Main', 'Grilled halloumi'],
      ['Greens', 'Mushroom · rocket'],
      ['Cheese', 'Pepper jack'],
    ],
  },
];
export const BURGERS = LOOK.map((x) => {
  const b = BASES[x.id];
  return { ...x, diet: b.diet, price: b.price, name: b.name, specs: [...x.specs, ['Energy', `${b.kcal} kcal`]] };
});
/* the line-up being shown: places in BURGERS. `cur`, "next" and "previous" count inside this list */
const lineUp = () => BURGERS.map((_, i) => i).filter((i) => allows(BURGERS[i])); // Veg: the four veg burgers. Non-Veg: all of them, meat first
let list = lineUp(),
  N = list.length;

const relSlot = (rel) => (rel === 0 ? 'center' : rel === 1 ? 'next' : rel === N - 1 ? 'prev' : null);

/* ------------------------------------------------------------------ scene */
let renderer,
  scene,
  camera,
  root,
  key,
  built = false;
const items = []; // { data, wrap, spin, holder, stack, v:{nx,ny,hv,spin,spread,sq,tilt}, ready }

function setupScene() {
  const gl = getGL();
  renderer = gl.renderer;
  scene = new THREE.Scene();
  scene.environment = gl.env;
  scene.environmentIntensity = 0.6;
  camera = makeCamera();
  root = new THREE.Group();
  scene.add(root);
  key = new THREE.DirectionalLight(0xfff1e0, 2.6);
  key.castShadow = true;
  const sm = isTouch ? 1024 : 2048;
  key.shadow.mapSize.set(sm, sm);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffe6cc, 0.7);
  fill.position.set(5, 3, 8);
  const rim = new THREE.DirectionalLight(0xf2f6ff, 1.4);
  rim.position.set(4, 5, -7);
  scene.add(fill, rim, new THREE.HemisphereLight(0xfff8ee, 0x8a7560, 0.35));
  BURGERS.forEach((data, i) => {
    const wrap = new THREE.Group(),
      spin = new THREE.Group(),
      holder = new THREE.Group();
    wrap.add(spin);
    spin.add(holder);
    root.add(wrap);
    holder.add(blobShadow(3.2));
    wrap.visible = false;
    items.push({
      data,
      wrap,
      spin,
      holder,
      stack: null,
      v: { nx: 0, ny: 0, hv: 0.0001, wv: 0.0001, spin: -0.4 + i * 0.6, spread: 0, sq: 0, tilt: 0.12 },
      ready: false,
    });
  });
  built = true;
}

async function loadBurger(it) {
  if (it.ready) return;
  if (it.loading) return it.loading;
  return (it.loading = (async () => {
    const st = new BurgerStack(it.holder, { scene, camera });
    await st.set(BASES[it.data.id], { animate: false });
    st.apply();
    it.stack = st;
    it.height = st.height;
    it.holder.position.y = -it.height * 0.48; // pivot around the middle of the burger
    await prepare(scene, camera);
    it.ready = true;
    it.wrap.visible = true;
  })().catch((e) => {
    it.loading = null;
    throw e;
  }));
}

/* ------------------------------------------------------------------ per frame */
const right = new THREE.Vector3(),
  up = new THREE.Vector3(),
  fwd = new THREE.Vector3();
let lift = 0,
  sectionEl = null,
  t0 = performance.now();
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
function tick() {
  const t = (performance.now() - t0) / 1000;
  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;
  const h = halfH(),
    aspect = vw() / vh();
  camera.matrixWorld.extractBasis(right, up, fwd);
  // scroll the 3D up with the slider section when the page scrolls to the footer
  lift = sectionEl ? Math.max(0, -sectionEl.getBoundingClientRect().top) : 0;
  items.forEach((it, i) => {
    if (!it.ready) return;
    const v = it.v;
    it.wrap.visible = Math.abs(v.nx) < 1.3 && Math.abs(v.ny) < 1.3 && v.hv > 0.001;
    if (!it.wrap.visible) return;
    const height = it.height || 2.1;
    // fit by height AND width (burgers are ~2.7 units wide incl. lettuce frills)
    const s = Math.min((v.hv * 2 * h) / height, (v.wv * 2 * h * aspect) / 2.7);
    it.wrap.position
      .copy(right)
      .multiplyScalar(v.nx * h * aspect)
      .addScaledVector(up, v.ny * h + (lift / (innerHeight / 2)) * h);
    it.wrap.scale.setScalar(Math.max(0.0001, s));
    const centre = Math.max(0, 1 - Math.hypot(v.nx, v.ny + 0.1) * 2); // 1 when in the centre
    const calm = REDUCED || perf.low;
    const bob = calm ? 0 : Math.sin(t * 1.1 + i * 1.7) * 0.04 * (1 - centre);
    it.wrap.position.addScaledVector(up, bob);
    it.spin.rotation.set(
      v.tilt + mouse.y * 0.05 * centre,
      v.spin + (calm ? 0 : t * 0.25 * centre + Math.sin(t * 0.5) * 0.06) + mouse.x * 0.2 * centre,
      0,
    );
    it.holder.scale.set(1 + v.sq * 0.05, 1 - v.sq * 0.1, 1 + v.sq * 0.05);
    it.stack.spread = v.spread * 0.66;
    it.stack.apply();
  });
  // the key light follows the centre burger so its shadows stay crisp
  const c = items[list[cur]];
  if (c?.ready) {
    key.target.position.copy(c.wrap.position);
    key.position.copy(c.wrap.position).add(new THREE.Vector3(-6, 9, 2));
    const r = 2.2 * c.wrap.scale.x + 1;
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 30 });
    key.shadow.camera.updateProjectionMatrix();
  }
  let sig = camera.aspect + lift * 0.001;
  items.forEach((it, i) => {
    const v = it.v;
    sig +=
      (v.nx +
        v.ny * 3 +
        v.hv * 5 +
        v.wv * 7 +
        v.spin * 11 +
        v.spread * 13 +
        v.sq * 17 +
        it.spin.rotation.y +
        (it.ready ? 1 : 0)) *
      (i + 1);
  });
  const draw = needsDraw(sig);
  if (draw) renderer.render(scene, camera);
  frameSample(draw);
}

/* ------------------------------------------------------------------ slide */
let cur = 0,
  busy = false,
  ctx = null,
  cleanup = [],
  els = {};

/* autoplay: a new burger every 5 s, looping; the active bar fills up as the timer runs */
const AUTO = 5;
let auto = null,
  autoPaused = false;
function startAuto() {
  auto?.kill();
  auto = null;
  if (REDUCED || !els.bars) return;
  els.bars.forEach((b) => gsap.set(b.querySelector('i'), { scaleX: 0 }));
  auto = gsap.fromTo(
    els.bars[cur].querySelector('i'),
    { scaleX: 0 },
    {
      scaleX: 1,
      duration: AUTO,
      ease: 'none',
      paused: autoPaused,
      onComplete: () => {
        const orderOpen = !document.getElementById('order')?.classList.contains('hidden');
        orderOpen ? startAuto() : go(1);
      },
    },
  );
}
function pauseAuto(p) {
  autoPaused = p;
  if (auto) p ? auto.pause() : auto.resume();
}

function placeAll(immediate) {
  const S = slots();
  items.forEach((it, i) => {
    const k = list.indexOf(i),
      slot = k < 0 ? 'hidNext' : relSlot((k - cur + N) % N) || 'hidNext';
    if (immediate) Object.assign(it.v, S[slot]);
  });
}

async function go(dir) {
  if (busy) return;
  busy = true;
  auto?.kill();
  auto = null;
  // the burgers it needs may still be on their way
  const need = [cur + dir, cur + dir + 1, cur + dir - 1]
    .map((k) => items[list[(k + N * 2) % N]])
    .filter((it) => !it.ready);
  if (need.length) {
    gsap.to(els.section.querySelector('.slider-ctrl'), { opacity: 0.5, duration: 0.2 });
    await Promise.all(need.map((it) => loadBurger(it).catch((e) => console.error(e))));
    if (!sectionEl) {
      busy = false;
      return;
    }
    gsap.to(els.section.querySelector('.slider-ctrl'), { opacity: 1, duration: 0.2 });
  }
  slide(dir);
}
function slide(dir) {
  const S = slots(),
    prevCur = cur;
  cur = (cur + dir + N) % N;
  const D = REDUCED ? 0.01 : 1.15;
  const tl = gsap.timeline({
    onComplete: () => {
      busy = false;
      startAuto();
    },
  });
  list
    .map((n) => items[n])
    .forEach((it, i) => {
      const oldRel = (i - prevCur + N) % N,
        rel = (i - cur + N) % N;
      const target = relSlot(rel);
      if (!target) {
        // leaving the stage
        tl.to(it.v, { ...(dir > 0 ? S.hidPrev : S.hidNext), duration: D * 0.8, ease: 'power3.in' }, 0).add(
          () => Object.assign(it.v, S.hidNext),
          D,
        ); // park off-stage for later
        return;
      }
      if (!relSlot(oldRel)) Object.assign(it.v, dir > 0 ? S.hidNext : S.hidPrev); // enter from off-stage
      const toCentre = target === 'center';
      tl.to(
        it.v,
        { nx: S[target].nx, ny: S[target].ny, hv: S[target].hv, wv: S[target].wv, duration: D, ease: 'expo.inOut' },
        0,
      )
        .to(it.v, { spin: `+=${dir * (toCentre ? 2.4 : 1.2)}`, duration: D, ease: 'power3.inOut' }, 0)
        // layers spread apart in flight, then stack again
        .to(it.v, { spread: toCentre ? 0.55 : 0.3, duration: D * 0.45, ease: 'power2.out' }, 0)
        .to(it.v, { spread: 0, duration: D * 0.5, ease: 'power3.in' }, D * 0.5);
      if (toCentre)
        tl.to(it.v, { sq: 0.6, duration: 0.08, ease: 'power1.out' }, D).to(
          it.v,
          { sq: 0, duration: 0.8, ease: 'elastic.out(1, 0.35)' },
          D + 0.08,
        );
    });
  updateInfo(dir, tl);
}

/* ------------------------------------------------------------------ text + colours */
function render(d, ni, pi) {
  els.name.innerHTML = `${d.title}<span class="text-[var(--acc)]">.</span>`;
  els.tag.textContent = d.tag;
  els.diet.innerHTML = `${dietMark(d.diet, 'size-[20px]')}${DIET[d.diet]}`;
  els.diet.dataset.diet = d.diet;
  els.desc.textContent = d.desc;
  els.price.textContent = money(d.price);
  if (els.mini)
    els.mini.textContent = d.specs
      .slice(0, 2)
      .map((x) => x[1])
      .concat(d.specs[3][1])
      .join(' · ');
  els.order.dataset.customize = d.id;
  els.order.href = `/customize?burger=${d.id}`; // opens this burger in the builder
  els.specs.innerHTML =
    d.specs
      .map(
        ([
          k,
          v,
        ]) => `<div class="spec-row flex items-baseline justify-between gap-4 border-b border-current/25 py-3 stack:flex-col stack:items-start stack:gap-0 stack:border-0 stack:py-0">
      <dt class="font-mono text-[11px] tracking-[.14em] uppercase">${k}</dt><dd class="font-sans text-[17px] font-medium tracking-[.02em] uppercase stack:text-[14px]">${v}</dd></div>`,
      )
      .join('') +
    `<div class="spec-row flex items-center justify-between gap-4 py-3 stack:hidden"><dt class="font-mono text-[11px] tracking-[.14em] uppercase">Heat</dt><dd class="flex gap-1.5">${[0, 1, 2].map((k) => `<i class="block size-2.5 rounded-full ${k < d.heat ? 'bg-[var(--acc)]' : 'border border-current opacity-40'}"></i>`).join('')}</dd></div>`;
  els.idx.textContent = String(cur + 1).padStart(2, '0');
  els.ghost.textContent = d.word;
  els.total.textContent = String(N).padStart(2, '0');
  const small = (i) =>
    `${dietMark(BURGERS[list[i]].diet, 'mr-2 inline size-[.62em] align-[.02em]')}${BURGERS[list[i]].name.replace('&', '&amp;')}`;
  els.nextName.innerHTML = small(ni);
  els.prevName.innerHTML = small(pi);
  els.bars.forEach((b, k) => {
    b.setAttribute('aria-current', String(k === cur));
    b.style.display = k < N ? '' : 'none';
  });
}

function colours(d, dur = 0.9) {
  gsap.to(els.section, {
    backgroundColor: d.bg,
    color: d.theme === 'dark' ? '#f4ecdd' : '#141110',
    duration: dur,
    ease: 'power2.inOut',
  });
  els.section.style.setProperty('--acc', d.accent);
  els.section.dataset.bg = d.bg;
  els.section.dataset.theme = d.theme;
  document.dispatchEvent(new CustomEvent('nav:color', { detail: { bg: d.bg, theme: d.theme } }));
  els.order.className =
    els.order.className.replace(/\b(btn-red|btn-ink|btn-paper)\b/g, '').trim() +
    (d.bg === '#c8231b' ? ' btn-paper' : ' btn-red');
}

let infoTl = null;
function updateInfo(dir, slideTl) {
  const d = BURGERS[list[cur]],
    ni = (cur + 1) % N,
    pi = (cur - 1 + N) % N;
  infoTl?.kill();
  const out = gsap.timeline();
  out
    .to(
      els.info.querySelectorAll('.w, [data-reveal]'),
      { yPercent: -110 * dir, autoAlpha: 0, duration: 0.35, ease: 'power3.in', stagger: 0.012 },
      0,
    )
    .to(els.specs.children, { x: 20 * dir, autoAlpha: 0, duration: 0.3, stagger: 0.03, ease: 'power2.in' }, 0)
    .to([els.ghost, els.nextLabel, els.prevLabel], { autoAlpha: 0, duration: 0.3 }, 0)
    .add(() => {
      // reset word splits and render the new burger's details
      els.info.querySelectorAll('[data-split]').forEach((el) => el._split?.revert());
      render(d, ni, pi);
      infoTl = textTimeline(els.info);
      gsap.set(els.info.querySelectorAll('[data-reveal]'), { yPercent: 0 });
      infoTl.play();
      gsap.fromTo(
        els.specs.children,
        { x: -24 * dir, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out', delay: 0.15 },
      );
      gsap.fromTo(
        els.ghost,
        { autoAlpha: 0, xPercent: 8 * dir },
        { autoAlpha: 1, xPercent: 0, duration: 1.0, ease: 'expo.out' },
      );
      gsap.to([els.nextLabel, els.prevLabel], { autoAlpha: 1, duration: 0.5, delay: 0.6 });
    });
  colours(d);
}

/* ------------------------------------------------------------------ the header's switch: the line-up changes, the burger in front stays when it can */
async function relist() {
  if (busy) {
    clearTimeout(relist.t);
    relist.t = setTimeout(() => sectionEl && relist(), 150);
    return;
  } // a slide is on its way: right after it
  const was = list[cur],
    next = lineUp();
  if (next.join() === list.join()) return;
  busy = true;
  auto?.kill();
  auto = null;
  const S = slots(),
    D = REDUCED ? 0.01 : 0.5;
  list = next;
  N = list.length;
  const keep = list.indexOf(was);
  cur = keep < 0 || N > 4 ? 0 : keep;
  const target = (i) => {
    const k = list.indexOf(i);
    return k < 0 ? null : relSlot((k - cur + N) % N);
  };
  // what has no place any more leaves, and the words change, at once. The new burgers come in as soon as their 3D is here
  const out = gsap.timeline();
  updateInfo(1);
  items.forEach((it, i) => {
    if (!target(i))
      out
        .to(it.v, { nx: it.v.nx + (it.v.nx < 0 ? -1.3 : 1.3), duration: D, ease: 'power3.in' }, 0)
        .add(() => Object.assign(it.v, S.hidNext), D);
  });
  await Promise.all([
    out.then(),
    ...[cur, (cur + 1) % N, (cur - 1 + N) % N].map((k) => loadBurger(items[list[k]]).catch((e) => console.error(e))),
  ]);
  if (!sectionEl) {
    busy = false;
    return;
  }
  const tl = gsap.timeline({
    onComplete: () => {
      busy = false;
      startAuto();
      if (lineUp().join() !== list.join()) relist();
    },
  });
  items.forEach((it, i) => {
    const t = target(i);
    if (!t) return;
    if (Math.abs(it.v.nx) > 1.2) Object.assign(it.v, S.hidNext);
    tl.to(it.v, { ...S[t], duration: D * 1.8, ease: 'expo.inOut' }, 0).to(
      it.v,
      { spin: '+=1.6', duration: D * 1.8, ease: 'power3.inOut' },
      0,
    );
  });
}

/* ------------------------------------------------------------------ the whole line-up below: a live 3D card per burger */
let shelf = null;
function cardsBelow(container) {
  const cs = [...container.querySelectorAll('[data-burger-card]')];
  if (!cs.length) return;
  shelf = studio(container);
  cs.forEach((el, i) =>
    shelf.card(el.querySelector('canvas'), {
      zone: el,
      look: 0.2,
      room: 1.14,
      delay: (i % 4) * 0.08,
      load: () => burgerProduct(BASES[el.dataset.burgerCard]),
    }),
  );
}

/* ------------------------------------------------------------------ lifecycle */
/* textDone: the page is already on screen with its snapshots (light.js), the 3D takes over from exactly that pose */
export async function init(container, { first = false, setLoad, textDone = false } = {}) {
  if (!built) setupScene();
  showCanvas(true);
  sectionEl = container.querySelector('.slider');
  els = {
    section: sectionEl,
    info: container.querySelector('.slide-info'),
    name: container.querySelector('.js-name'),
    tag: container.querySelector('.js-tag'),
    desc: container.querySelector('.js-desc'),
    price: container.querySelector('.js-price'),
    order: container.querySelector('.js-order'),
    specs: container.querySelector('.js-specs'),
    idx: container.querySelector('.js-idx'),
    ghost: container.querySelector('.js-ghost'),
    nextName: container.querySelector('.js-next-name'),
    prevName: container.querySelector('.js-prev-name'),
    nextLabel: container.querySelector('.js-next-card'),
    prevLabel: container.querySelector('.js-prev-card'),
    bars: [...container.querySelectorAll('.js-bar')],
    diet: container.querySelector('.js-diet-now'),
    total: container.querySelector('.js-total'),
    mini: container.querySelector('.js-mini'),
  };
  // a browser that still shows an old saved copy of this page: its button orders straight away. Make it the Customize link
  if (els.order.tagName !== 'A') {
    const a = document.createElement('a');
    a.className = els.order.className;
    a.innerHTML = `Customize ${icon('arrow_forward')}`;
    els.order.replaceWith(a);
    els.order = a;
  }
  cur = 0;
  busy = false;
  list = lineUp();
  N = list.length;
  const lead = items[list[0]],
    sides = [items[list[1]], items[list[N - 1]]];
  // the centre burger first (it decides when the page can show), the rest stream in behind it
  setLoad?.(0.4);
  await loadBurger(lead);
  setLoad?.(1);
  placeAll(true);
  // its two neighbours follow once the intro has played; every other burger is fetched when the slider gets near it
  if (!textDone)
    setTimeout(async () => {
      for (const it of sides) {
        try {
          await loadBurger(it);
          if (!busy) placeAll(true);
        } catch (e) {
          console.error(e);
        }
      }
    }, 1600);
  items.forEach((it, i) => {
    if (it !== lead && !it.ready) Object.assign(it.v, slots()[relSlot(list.indexOf(i)) || 'hidNext']);
  });

  if (!textDone || lead !== items[0]) render(BURGERS[list[0]], 1, N - 1);
  colours(BURGERS[list[0]], 0);
  let heroTl;
  t0 = performance.now();
  items.forEach((it, i) => Object.assign(it.v, { spin: -0.4 + Math.max(0, list.indexOf(i)) * 0.6, spread: 0, sq: 0 }));
  ctx = gsap.context(() => {
    if (!textDone) heroTl = textTimeline(els.info);
    // pause the autoplay while the slider is scrolled out of view
    ScrollTrigger.create({
      trigger: sectionEl,
      start: 'top top',
      end: 'bottom 40%',
      onLeave: () => pauseAuto(true),
      onEnterBack: () => pauseAuto(false),
    });
  }, container);

  // controls
  const onNext = () => go(1),
    onPrev = () => go(-1);
  container.querySelector('.js-btn-next').addEventListener('click', onNext);
  container.querySelector('.js-btn-prev').addEventListener('click', onPrev);
  els.nextLabel.addEventListener('click', onNext);
  els.prevLabel.addEventListener('click', onPrev);
  els.bars.forEach((b, k) =>
    b.addEventListener('click', () => {
      const d = k - cur;
      if (d) go(d > 0 ? 1 : -1);
    }),
  );
  document.addEventListener('diet:change', relist);
  const onKey = (e) => {
    if (e.key === 'ArrowRight') onNext();
    if (e.key === 'ArrowLeft') onPrev();
  };
  addEventListener('keydown', onKey);
  let sx = 0,
    sy = 0,
    down = false;
  const pd = (e) => {
    if (e.target.closest('a,button')) return;
    down = true;
    sx = e.clientX;
    sy = e.clientY;
  };
  const pu = (e) => {
    if (!down) return;
    down = false;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? onNext() : onPrev();
  };
  sectionEl.addEventListener('pointerdown', pd);
  addEventListener('pointerup', pu);
  const onMove = (e) => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
  };
  if (!isTouch) addEventListener('pointermove', onMove);
  const onResize = () => {
    camera.aspect = vw() / vh();
    camera.updateProjectionMatrix();
    placeAll(true);
  };
  addEventListener('resize', onResize);
  cleanup = [
    () => {
      document.removeEventListener('diet:change', relist);
      clearTimeout(relist.t);
    },
    () => removeEventListener('keydown', onKey),
    () => removeEventListener('pointerup', pu),
    () => removeEventListener('pointermove', onMove),
    () => removeEventListener('resize', onResize),
  ];

  gsap.ticker.add(tick);
  cardsBelow(container);
  if (textDone) {
    container.dataset.live = 'true';
    for (const it of sides) await loadBurger(it).catch((e) => console.error(e));
    placeAll(true);
    startAuto();
    return {};
  }
  // entrance: centre burger drops in and stacks, corners slide in
  const intro = gsap.timeline({ paused: true, onComplete: startAuto });
  const c = lead.v,
    S = slots();
  intro
    .add(heroTl.play(), 0)
    .fromTo(
      c,
      { ny: S.center.ny + 1.4, spread: 0.9, spin: -1.6 },
      { ny: S.center.ny, spread: 0, spin: -0.4, duration: 1.5, ease: 'expo.out' },
      0,
    )
    .fromTo(c, { sq: 0.5 }, { sq: 0, duration: 0.9, ease: 'elastic.out(1,0.35)' }, 0.75)
    .from(
      container.querySelectorAll('.js-specs > *, .js-next-card, .js-prev-card, .slider-ctrl > *'),
      { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.7, ease: 'power3.out' },
      0.4,
    );
  return { intro };
}

export function destroy() {
  auto?.kill();
  auto = null;
  autoPaused = false;
  shelf?.stop();
  shelf = null;
  ctx?.revert();
  ctx = null;
  infoTl?.kill();
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  sectionEl = null;
  showCanvas(false);
}

export const debug = {
  items,
  go,
  relist,
  get shelf() {
    return shelf;
  },
  get list() {
    return list;
  },
  get gl() {
    return { renderer, scene, camera };
  },
  get cur() {
    return cur;
  },
};
