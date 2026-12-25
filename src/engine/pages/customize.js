/* The customization page. It opens with the burger the visitor has, or with the first burger of the side that is on in the header
   (Veg or Non-Veg). A burger picked on another page (?burger=garden) opens as itself. Then: buns, veggies, sauces, proteins.
   Everything you see of the food is live 3D: the burger in the middle and the small ingredient on every card. The page only calls the shared build (data/build.js); the burger, the cards,
   the list and the price all repaint from its 'build:change' event. */
import { icon } from '@/engine/core/icon';
import * as THREE from 'three';
import {
  vw,
  vh,
  getGL,
  makeCamera,
  loadGLB,
  finishAll,
  premiumPlate,
  plateInk,
  plateDone,
  studioLights,
  showCanvas,
  halfH,
  isTouch,
  LITE,
  perf,
  frameSample,
  needsDraw,
} from '@/engine/three/gl';
import { BurgerStack } from '@/engine/three/stack3d';
import { thumbs, loadThumb, drawThumbs, spinThumbs, choose, hover } from '@/engine/three/thumbs';
import { textTimeline, scrollText } from '@/engine/core/text';
import {
  PLATE,
  PLATE_R,
  REST_TILT,
  VIEW,
  REF_H,
  isStack,
  stageBox,
  stagePx,
  layRing,
  ringWords,
} from '@/engine/three/fit';
import { KIT, BASES, CATS as PARTS, SIZES_B, MAX_VEG, MAX_SAUCE, byCat, layersOf } from '@/data/kit';
import {
  asLine,
  setSize,
  toggleExtra,
  getBuild,
  scaleOf,
  startFrom,
  startOver,
  setBun,
  setMain,
  setCheese,
  setQty,
  toggleVeg,
  toggleSauce,
  resetToBase,
  undoStart,
  canUndoStart,
  changesOf,
  priceOf,
  kcalOf,
} from '@/state/build';
import { money } from '@/data/menu';
import { allows } from '@/state/diet';
import { EXTRAS } from '@/data/catalog';
import { sizeOf } from '@/data/recipe';
import { warning, shortWarning, facts, picker, bindPicker, paintPicker, esc } from '@/engine/shop/allergy';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';
import { asset } from '@/lib/asset';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BG = { veg: '#1f4a33', nonveg: '#c8231b' };
/* the fifth tab: extras. Most of them are also an ingredient ("Extra patty" is the double stack), so the 3D burger shows them */
const CATS = [
  ...PARTS,
  { id: 'extra', label: 'Extras', word: 'More', title: 'Make it bigger', hint: 'Tap as many as you like.' },
];
const extras = () =>
  Object.values(EXTRAS()).filter(
    (o) =>
      allows(o) &&
      (!o.link || o.link === 'patty' || o.link === 'cheese' || (KIT[o.link] && KIT[o.link].state === 'on')),
  );
/** which little 3D model stands for an extra */
const faceOf = (o, b) =>
  o.link === 'patty'
    ? b.main
    : o.link === 'cheese'
      ? b.cheese || byCat('cheese')[0]?.id
      : o.link || (KIT[o.look] ? o.look : /sauce|dip|mayo/i.test(o.name) ? b.sauces[0] || 'smoke' : 'none');
const extraOn = (o, b) =>
  o.link === 'patty'
    ? b.qty === 2
    : o.link === 'cheese'
      ? !!b.cheese && b.extras.includes(o.id)
      : o.link
        ? (KIT[o.link].cat === 'sauce' ? b.sauces : b.veggies).includes(o.link)
        : b.extras.includes(o.id);
const extraPrice = (o, b) =>
  o.link === 'patty'
    ? KIT[b.main].price + (b.cheese ? KIT[b.cheese].price : 0)
    : o.link && o.link !== 'cheese'
      ? KIT[o.link].price
      : Number(o.price);
function tapExtra(o) {
  const b = getBuild();
  if (o.link === 'patty') return setQty(b.qty === 2 ? 1 : 2);
  if (o.link === 'cheese' && !b.cheese) return setCheese(byCat('cheese').filter(allows)[0]?.id || null);
  if (!o.link || o.link === 'cheese') return toggleExtra(o.id);
  return KIT[o.link].cat === 'sauce' ? toggleSauce(o.link) : toggleVeg(o.link);
}
const INSIDE = 1.32; // "See inside" comes this much closer

/* ------------------------------------------------------------------ scene (kept between visits) */
let renderer,
  scene,
  camera,
  key,
  plateSrc = null;
function setupScene() {
  const gl = getGL();
  renderer = gl.renderer;
  scene = new THREE.Scene();
  scene.environment = gl.env;
  scene.environmentIntensity = 0.58;
  camera = makeCamera();
  key = studioLights(scene, { shadow: 2048 });
  key.shadow.radius = 5;
}

/* a rig = one burger on its plate, fitted into the box of a DOM element */
const rigs = [];
async function makeRig(anchor, build = getBuild()) {
  const gltf = await loadGLB(LITE ? 'models/classic-mobile.glb' : 'models/classic.glb', onLoad);
  if (!plateSrc) {
    plateSrc = gltf.scene.getObjectByName('layer_plate').clone(true);
    finishAll(renderer, plateSrc);
    premiumPlate(plateSrc, true);
    plateSrc.traverse((o) => {
      if (o.name === 'plate_shadow') o.scale.setScalar(0.9);
    });
  }
  const wrap = new THREE.Group(),
    turn = new THREE.Group(),
    holder = new THREE.Group(),
    food = new THREE.Group(),
    plate = plateSrc.clone(true);
  wrap.add(turn);
  turn.add(holder);
  holder.add(plate, food);
  food.scale.setScalar(scaleOf(build));
  plate.scale.setScalar(PLATE);
  scene.add(wrap);
  const rig = {
    wrap,
    turn,
    holder,
    food,
    plate,
    ink: plateInk(plate, build.diet === 'veg' ? 1 : 0),
    stack: new BurgerStack(food, { scene, camera, air: (y) => airAbove(rig, y), side: () => besides(rig) }),
    from: anchor,
    to: anchor,
    k: 1,
    s: 1,
    x: 0,
    y: 0,
    spin: -0.5,
    vel: 0,
    tilt: REST_TILT,
    open: 0,
    plateP: 1,
    hot: 0,
    cx: 0,
    cy: 0,
  };
  rigs.push(rig);
  return rig;
}
/* how far a piece has to fall to come in from above the top of the window, in the burger's own units */
const airAbove = (r, y) => {
  const wpp = (2 * halfH()) / vh();
  return ((r.cy + 46) * wpp) / Math.max(0.05, r.scale) + r.stack.height * 0.45 - y;
};
/* the bottom bun comes from the right: out from behind the ingredients panel, on phones from the edge of the screen */
const edge = () => (isStack() ? vw() : els.panel.getBoundingClientRect().left);
const besides = (r) => {
  const wpp = (2 * halfH()) / vh();
  return ((edge() - r.cx) * wpp) / Math.max(0.05, r.scale * r.food.scale.x) + 1.4;
};
function dropRig(rig) {
  if (!rig) return;
  rig.stack.kill();
  gsap.killTweensOf(rig);
  scene.remove(rig.wrap);
  rigs.splice(rigs.indexOf(rig), 1);
}

const right = new THREE.Vector3(),
  up = new THREE.Vector3(),
  fwd = new THREE.Vector3(),
  tmp = new THREE.Vector3();
const LEAN = new THREE.Quaternion(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t;
function placeRig(rig, time, dt) {
  const a = rig.from.getBoundingClientRect(),
    b = rig.to.getBoundingClientRect(),
    k = rig.k;
  const q = rig.to === els.stage ? stageBox(b) : { x: b.left, y: b.top, w: b.width, h: b.height };
  const L = lerp(a.left, q.x, k),
    T = lerp(a.top, q.y, k),
    W = lerp(a.width, q.w, k),
    H = lerp(a.height, q.h, k);
  const h = halfH(),
    wpp = (2 * h) / vh(),
    n = Math.max(2, rig.stack.layers.length);
  const extra = rig.open * Math.min(2.7, n * 0.27);
  rig.stack.spread = extra / ((n - 1) * 0.42);
  // what the eye sees: the burger above its base, the plate's front edge below it
  // (worked out for one fixed height: adding or taking off an ingredient never moves or scales the plate, the burger grows up from it)
  const o = Math.min(1, rig.open),
    fs = rig.food.scale.x,
    tall = lerp(REF_H, (rig.stack.height + extra) * fs, o) * 0.93,
    below = PLATE_R * Math.sin(0.297 + REST_TILT);
  const rest = stagePx(W, H, REF_H) * wpp * lerp(1, VIEW(), rig.to === els.stage ? k : 0),
    whole = stagePx(W, H, (rig.stack.height + extra) * fs) * wpp * 0.94;
  // phones: a very tall burger (extra large, double) makes the whole plate a little smaller instead of growing into the title
  const cap = isStack() && rig.to === els.stage ? whole * 0.86 : rest;
  rig.cap = rig.cap ? rig.cap + (cap - rig.cap) * Math.min(1, dt * 6) : cap;
  const s =
    lerp(isStack() ? Math.min(rest, rig.cap) : rest, Math.min(rest * INSIDE, whole), Math.min(1, rig.open)) * rig.s;
  camera.matrixWorld.extractBasis(right, up, fwd);
  rig.cx = L + W / 2 + rig.x * vw() - (labelsOn ? W * 0.09 * rig.open : 0);
  rig.cy = T + H / 2 + rig.y * vh();
  rig.wrap.position
    .copy(right)
    .multiplyScalar(((rig.cx / vw()) * 2 - 1) * h * camera.aspect)
    .addScaledVector(up, (1 - (rig.cy / vh()) * 2) * h);
  rig.wrap.scale.setScalar(Math.max(1e-4, s));
  // a burger away from the middle of the screen would lean with the perspective: turn it square to the camera
  LEAN.setFromUnitVectors(
    A.copy(camera.position).negate().normalize(),
    B.copy(rig.wrap.position).sub(camera.position).normalize(),
  );
  rig.wrap.quaternion.copy(LEAN);
  const calm = REDUCED || perf.low;
  if (!drag || drag.rig !== rig) {
    rig.vel *= Math.exp(-dt * 3.2);
    rig.spin += rig.vel * dt + (calm ? 0 : dt * (0.14 + rig.hot * 0.9));
  }
  rig.turn.rotation.set(rig.tilt, rig.spin + mouse.x * 0.12, 0);
  rig.holder.position.y = -(tall - below) / 2;
  rig.plate.visible = rig.plateP > 0.01;
  rig.plate.scale.setScalar(PLATE * (0.86 + 0.14 * rig.plateP));
  rig.plate.position.y = -0.03 - (1 - rig.plateP) * 0.5;
  rig.stack.apply();
  rig.scale = s;
}

/* ------------------------------------------------------------------ frame */
let els = null,
  rig = null,
  drag = null,
  uiHidden = true,
  last = performance.now();
const mouse = { x: 0, tx: 0 };
/* the key light travels with the burger; at the start it covers both of them */
let lightR = 0;
function aimLight() {
  const seen = rigs.filter((r) => r.scale > 0.05);
  if (!seen.length) return;
  tmp.set(0, 0, 0);
  seen.forEach((r) => tmp.add(r.wrap.position));
  tmp.divideScalar(seen.length);
  const reach =
    Math.max(...seen.map((r) => r.wrap.position.distanceTo(tmp) + 2.3 * r.scale * (1 + r.open * 0.8))) + 0.3;
  key.target.position.copy(tmp);
  key.position.copy(tmp).add(A.set(-6, 9, 2));
  if (Math.abs(reach - lightR) > 0.01) {
    lightR = reach;
    Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 30 });
    key.shadow.camera.updateProjectionMatrix();
  }
}
function tick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  mouse.x += (mouse.tx - mouse.x) * 0.06;
  const box = els.section.getBoundingClientRect(),
    off = box.bottom < 0;
  rigs.forEach((r) => placeRig(r, now / 1000, dt));
  let sig = box.top * 0.37 + camera.aspect;
  rigs.forEach((r) => {
    sig +=
      r.wrap.position.x * 3 +
      r.wrap.position.y * 5 +
      r.wrap.scale.x * 7 +
      r.turn.rotation.y * 13 +
      r.turn.rotation.x * 11 +
      r.plate.scale.x +
      r.food.scale.x * 3 +
      r.ink.value * 5 +
      r.stack.sig();
  });
  spinThumbs(cards, dt);
  if (labelsOn) placeLabels();
  const cardsDrawn = off || uiHidden ? 0 : drawThumbs(cards, els.cards.getBoundingClientRect()),
    draw = (!off && needsDraw(sig)) || cardsDrawn > 0; // the cards were rendered on the burger's canvas: draw it again
  if (draw) {
    aimLight();
    const cut = !isStack() && !off && !uiHidden && rig?.stack.moving; // nothing of the burger is drawn over the panel while things move
    if (cut) {
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissor(0, 0, edge(), vh());
      renderer.setScissorTest(true);
    }
    renderer.render(scene, camera);
    if (cut) renderer.setScissorTest(false);
  }
  frameSample(draw && !cardsDrawn);
}

/* ------------------------------------------------------------------ "see inside": the layers part, each with its name */
let labelsOn = false,
  labels = [];
function explode(on = !(rig?.open > 0.5)) {
  if (!rig) return;
  els.explode.setAttribute('aria-pressed', String(on));
  els.explode.querySelector('.js-explode-label').textContent = on ? 'Close it up' : 'See inside';
  if (els.ring) gsap.to(els.ring.ownerSVGElement, { opacity: on ? 0.22 : 1, duration: 0.5 });
  gsap.to(rig, {
    open: on ? 1 : 0,
    tilt: on ? 0.1 : 0.2,
    duration: on ? 1.1 : 0.75,
    ease: on ? 'expo.out' : 'power3.inOut',
    overwrite: 'auto',
    onComplete: () => {
      if (!on)
        rig?.stack.layers.forEach((l, i) =>
          gsap.fromTo(l, { sq: 0.45 }, { sq: 0, duration: 0.7, delay: i * 0.02, ease: 'elastic.out(1, 0.36)' }),
        );
    },
  });
  setLabels(on);
}
function setLabels(on) {
  if (!els) return;
  const room = els.stage.clientWidth > 460;
  labelsOn = on && room;
  if (!labelsOn) {
    gsap.to(els.tags.children, {
      autoAlpha: 0,
      duration: 0.2,
      onComplete: () => {
        if (!labelsOn) els?.tags.replaceChildren();
      },
    });
    labels = [];
    return;
  }
  els.tags.replaceChildren();
  labels = rig.stack.layers.map((l) => {
    const d = document.createElement('div');
    d.className =
      'absolute top-0 left-0 flex items-center gap-2.5 font-sans text-[13px] font-medium tracking-[.04em] whitespace-nowrap uppercase';
    d.innerHTML = `<i class="block size-1.5 rounded-full border border-current"></i><i class="block h-px w-6 bg-current opacity-60"></i>${rowName(l)}`;
    els.tags.appendChild(d);
    return { l, d };
  });
  labels.forEach((x) => {
    x.w = x.d.offsetWidth;
  });
  gsap.fromTo(els.tags.children, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, stagger: 0.05, delay: 0.3 });
}
function placeLabels() {
  const r = els.stage.getBoundingClientRect();
  for (const { l, d, w } of labels) {
    tmp.set(0, l.obj.position.y + 0.06, 0);
    rig.food.localToWorld(tmp);
    tmp.addScaledVector(right, (l.group === 'heel' ? 2.04 : l.key.startsWith('crown') ? 1.16 : 1.28) * rig.scale);
    if (l.key.startsWith('crown')) tmp.addScaledVector(up, 0.3 * rig.scale);
    tmp.project(camera);
    d.style.transform = `translate(${Math.min(((tmp.x + 1) / 2) * vw() - r.left, r.width - w - 8)}px, ${((1 - tmp.y) / 2) * vh() - r.top - 9}px)`;
  }
}

/* ------------------------------------------------------------------ cards */
let cat = 'bun',
  cards = [],
  snap = false;
const DIET_MARK = {
  veg: '<svg viewBox="0 0 20 20" class="size-[15px]" role="img" aria-label="Veg"><rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="none" stroke="#1d7a3c" stroke-width="2.4"/><circle cx="10" cy="10" r="4.4" fill="#1d7a3c"/></svg>',
  nonveg:
    '<svg viewBox="0 0 20 20" class="size-[15px]" role="img" aria-label="Non-Veg"><rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="none" stroke="#a3271b" stroke-width="2.4"/><path d="M10 5.2l5 8.8H5z" fill="#a3271b"/></svg>',
};
const TICK = icon('check', 'size-[17px]');
const PLUS = icon('add', 'size-[17px]');
const isOn = (b, id, c) =>
  c === 'bun'
    ? b.bun === id
    : c === 'main'
      ? b.main === id
      : c === 'cheese'
        ? b.cheese === (id === 'none' ? null : id)
        : c === 'sauce'
          ? b.sauces.includes(id)
          : b.veggies.includes(id);
function delta(b, id, c) {
  const d = BASES[b.base];
  if (id === 'none') return d.cheese ? `−${money(KIT[d.cheese].price)}` : 'Included';
  const was = { bun: d.bun, main: d.main, cheese: d.cheese }[c];
  const v =
    c === 'veg' || c === 'sauce'
      ? d[c === 'veg' ? 'veggies' : 'sauces'].includes(id)
        ? 0
        : KIT[id].price
      : KIT[id].price - (was ? KIT[was].price : 0);
  return Math.abs(v) < 0.005 ? 'Included' : v > 0 ? `+${money(v)}` : `−${money(-v)}`;
}
const cardHTML = (
  k,
  c,
  small,
) => `<button type="button" class="js-card group relative flex flex-col rounded-[20px] border-2 border-ink/10 text-left transition-colors duration-300 hover:border-ink/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-mustard aria-pressed:border-ink stack:w-[142px] stack:shrink-0 stack:snap-start short:w-auto" data-id="${k.id}" data-cat="${c}" ${k.x ? `data-x="${esc(k.x)}"` : ''} aria-pressed="false">
    <span class="js-thumb ${snap && c === 'bun' ? '' : 'is-loading'} relative block w-full overflow-hidden ${small ? 'h-[78px]' : 'min-h-[clamp(92px,13vh,128px)] flex-1'} stack:h-[104px] stack:min-h-0 stack:flex-none short:h-[70px] short:min-h-0 short:flex-none">${k.id === 'none' ? '<i class="absolute inset-0 m-auto block size-12 rounded-full border-2 border-dashed border-ink/25"></i>' : `${snap && c === 'bun' ? `<img src="${asset(`img/3d/bun_${k.id}.webp`)}" alt="" class="absolute inset-0 size-full object-contain">` : ''}<canvas class="absolute inset-0 size-full" aria-hidden="true"></canvas>`}</span>
    <span class="flex items-end justify-between gap-1.5 px-3 pb-2.5 ${small ? 'px-2.5' : ''} stack:px-2.5">
      <span class="min-w-0"><span class="block font-display ${small ? 'text-[19px]' : 'text-[clamp(21px,1.7vw,26px)]'} leading-[.92] uppercase stack:text-[21px] short:text-[17px]">${k.short}</span><span class="js-delta mt-1 block font-mono text-[10.5px] tracking-[.04em] whitespace-nowrap uppercase opacity-65"></span></span>
      <span class="js-mark grid size-6 shrink-0 place-items-center rounded-full bg-ink/[.08] short:size-5 text-ink transition-colors duration-300 group-aria-pressed:bg-ink group-aria-pressed:text-mustard"></span></span>
    ${c === 'main' ? `<span class="absolute top-2.5 left-2.5">${DIET_MARK[k.diet]}</span>` : ''}</button>`;

function showCat(id, animate = true) {
  const dirty = cat !== id;
  cat = id;
  const c = CATS.find((x) => x.id === id),
    b = getBuild();
  els.tabs.forEach((t) => {
    const on = t.dataset.cat === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  els.cards.setAttribute('aria-labelledby', `tab-${id}`);
  els.title.textContent = c.title;
  els.hint.textContent = c.hint;
  if (dirty || !els.ghost.dataset.on) {
    els.ghost.dataset.on = '1';
    gsap
      .timeline()
      .to(els.ghost, { autoAlpha: 0, duration: animate ? 0.2 : 0 })
      .add(() => {
        els.ghost.textContent = c.word;
      })
      .to(els.ghost, { autoAlpha: 0.16, duration: 0.6 });
  }
  const list =
    id === 'extra'
      ? extras().map((o) => ({ id: faceOf(o, b), x: o.id, short: o.name, diet: o.diet }))
      : byCat(id).filter(allows);
  const grid = (html, cols) =>
    `<div class="grid ${cols} auto-rows-fr gap-2 stack:flex stack:shrink-0 short:grid-cols-3">${html}</div>`;
  let html = grid(
    list.map((k) => cardHTML(k, id)).join(''),
    `grid-cols-2 ${list.length % 2 ? '[&>:last-child]:col-span-2 short:[&>:last-child]:col-span-1' : ''}`,
  );
  if (id === 'main')
    html += `<div class="mt-4 stack:mt-0 stack:flex stack:shrink-0 stack:items-stretch stack:gap-2"><p class="mb-2 px-1 font-display text-[24px] leading-none uppercase stack:mb-0 stack:rotate-180 stack:self-center stack:text-[20px] stack:[writing-mode:vertical-rl]">Melt a slice</p>${grid([...byCat('cheese'), { id: 'none', short: 'No cheese' }].map((k) => cardHTML(k, 'cheese', true)).join(''), 'grid-cols-3')}</div>`;
  els.cards.innerHTML = `<div class="flex min-h-full flex-col [&>.grid:first-child]:flex-1 stack:min-h-0 stack:w-max stack:flex-row stack:gap-2 stack:pr-3 stack:[&>.grid:first-child]:flex-none">${html}</div>`;
  els.cards.scrollTop = els.cards.scrollLeft = 0;
  cards = [...els.cards.querySelectorAll('.js-card')].map((el) => ({
    el,
    id: el.dataset.id,
    cat: el.dataset.cat,
    x: el.dataset.x,
    thumb: el.querySelector('.js-thumb'),
    cv: el.querySelector('canvas'),
    sig: '',
  }));
  cards.forEach((k) => {
    if (k.id === 'none') {
      k.thumb.classList.remove('is-loading');
      return;
    }
    loadThumb(k.id)
      .then((t) => {
        t.on = (k.x ? extraOn(EXTRAS()[k.x], getBuild()) : isOn(getBuild(), k.id, k.cat)) ? 1 : 0;
      })
      .catch((e) => console.error(e));
    if (!isTouch) {
      k.el.addEventListener('pointerenter', () => hover(k.id, 1));
      k.el.addEventListener('pointerleave', () => hover(k.id, 0));
    }
  });
  els.side.innerHTML =
    id === 'main'
      ? `<div class="flex h-10 rounded-full bg-ink/[.07] p-1" role="radiogroup" aria-label="How many">${[
          ['1', 'Single'],
          ['2', 'Double'],
        ]
          .map(
            ([q, l]) =>
              `<button type="button" role="radio" data-qty="${q}" class="rounded-full px-3.5 font-sans text-[13px] font-semibold tracking-[.03em] uppercase transition-colors duration-300 aria-checked:bg-ink aria-checked:text-paper">${l}</button>`,
          )
          .join('')}</div>`
      : id === 'veg' || id === 'sauce'
        ? '<span class="js-count font-display text-[30px] leading-none tabular-nums"></span>'
        : '';
  paintCards();
  if (animate && !REDUCED)
    gsap.fromTo(
      cards.map((k) => k.el),
      { x: 26, autoAlpha: 0 },
      {
        x: 0,
        autoAlpha: 1,
        duration: 0.5,
        stagger: 0.035,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      },
    );
}
function paintCards() {
  const b = getBuild();
  cards.forEach((k) => {
    const x = k.x && EXTRAS()[k.x],
      on = x ? extraOn(x, b) : isOn(b, k.id, k.cat),
      m = k.el.querySelector('.js-mark'),
      cost = x ? `+${money(extraPrice(x, b))}` : delta(b, k.id, k.cat);
    if (k.el.dataset.on !== String(on)) {
      k.el.dataset.on = String(on);
      k.el.setAttribute('aria-pressed', String(on));
      m.innerHTML = on ? TICK : PLUS;
      choose(k.id, on);
    }
    k.el.querySelector('.js-delta').textContent = cost;
    k.el.setAttribute('aria-label', `${x ? x.name : k.id === 'none' ? 'No cheese' : KIT[k.id].name}, ${cost}`);
  });
  const n = els.side.querySelector('.js-count');
  if (n) n.textContent = cat === 'veg' ? `${b.veggies.length}/${MAX_VEG}` : `${b.sauces.length}/${MAX_SAUCE}`;
  els.side
    .querySelectorAll('[data-qty]')
    .forEach((q) => q.setAttribute('aria-checked', String(b.qty === +q.dataset.qty)));
}

/* ------------------------------------------------------------------ list, price, title, colours */
const rowName = (l) => {
  const k = KIT[l.id];
  return l.key.startsWith('more')
    ? `Extra ${k.short.toLowerCase()}`
    : l.key.startsWith('heel')
      ? `${k.short} heel`
      : l.key.startsWith('crown')
        ? `${k.short} crown`
        : k.short;
};
const catOf = (l) =>
  l.key.startsWith('heel') || l.key.startsWith('crown') ? 'bun' : KIT[l.id].cat === 'cheese' ? 'main' : KIT[l.id].cat;
function paintList() {
  const b = getBuild(),
    rows = layersOf(b).slice().reverse(),
    had = new Set([...els.list.children].map((x) => x.dataset.key));
  els.layers.textContent = `${rows.length} layers`;
  els.list.innerHTML = rows
    .map((l, i) => {
      const free = ['veg', 'sauce', 'cheese'].includes(KIT[l.id].cat);
      return `<li class="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12" data-key="${l.key}"><span class="w-5 font-mono text-[10.5px]">${String(rows.length - i).padStart(2, '0')}</span><button type="button" class="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard" data-go="${catOf(l)}">${rowName(l)}</button>${free ? `<button type="button" class="js-take grid size-6 shrink-0 place-items-center rounded-full opacity-55 transition-[opacity,background-color] hover:bg-paper/20 hover:opacity-100" data-take="${l.key.startsWith('more') ? '+xcheese' : l.id}" aria-label="Take off ${KIT[l.id].name}">${icon('close', 'size-[14px]')}</button>` : ''}</li>`;
    })
    .join('');
  if (had.size)
    [...els.list.children]
      .filter((x) => !had.has(x.dataset.key))
      .forEach((x) =>
        gsap.from(x, { x: -18, autoAlpha: 0, color: '#f2b32a', duration: 0.6, ease: 'power3.out', clearProps: 'all' }),
      );
}
/* the ring around the burger names what is in it. It keeps still: only its words change (fit.js) */
function paintRing(animate) {
  ringWords(els.ring, getBuild(), { gsap: animate && !REDUCED ? gsap : null });
}
/* the plate's print follows Veg / Non-Veg, and a kids' burger is a smaller burger on the same plate */
function paintPlate(r, b, animate) {
  if (!r) return;
  const veg = b.diet === 'veg' ? 1 : 0,
    s = scaleOf(b);
  if (!animate || REDUCED) {
    r.ink.value = veg;
    r.food.scale.setScalar(s);
    return;
  }
  gsap.to(r.ink, { value: veg, duration: 1.1, ease: 'power1.inOut', overwrite: true });
  gsap.to(r.food.scale, { x: s, y: s, z: s, duration: 0.7, ease: 'power2.inOut', overwrite: true });
}
/* the size of the whole burger */
function paintSizes() {
  const b = getBuild(),
    list = SIZES_B.filter((s) => s.on !== false),
    sig = list.map((s) => `${s.id}${s.name}${s.price}`).join();
  els.sizes.hidden = list.length < 2;
  if (
    els.sizes.dataset.sig !== sig &&
    !(els.sizes.dataset.sig === undefined && sig === 'regularRegular0,largeLarge2.5,xlExtra Large4.5')
  )
    els.sizes.innerHTML = list
      .map(
        (s) =>
          `<button type="button" role="radio" data-bsize="${esc(s.id)}" class="size-opt"><b>${esc(s.name)}</b><small>${s.price ? `+${money(s.price)}` : 'Included'}</small></button>`,
      )
      .join('');
  els.sizes.dataset.sig = sig;
  els.sizes.querySelectorAll('[data-bsize]').forEach((x) => {
    const on = x.dataset.bsize === sizeOf(b.size).id;
    x.setAttribute('aria-checked', String(on));
    x.tabIndex = on ? 0 : -1;
  });
}
/* what is in it: the allergens of exactly this burger */
function paintAllergy() {
  const b = getBuild(),
    l = asLine(b),
    line = l.custom ? l : { id: b.base };
  els.warn.innerHTML = els.warnS.innerHTML = shortWarning(line);
  els.warn.hidden = !els.warn.innerHTML;
  if (!els.facts) return;
  els.facts.innerHTML = facts(line);
  els.warn2.innerHTML = warning(line);
  paintPicker(els.facts.closest('section'));
  els.what.textContent = `${line.custom ? 'Your' : 'The'} ${BASES[b.base].short}, ${sizeOf(b.size).name.toLowerCase()}`;
}
const shown = { p: 0, k: 0 };
function paintPrice(animate) {
  const p = priceOf(),
    k = kcalOf(),
    draw = () => {
      els.price.textContent = money(shown.p);
      els.kcal.textContent = `${Math.round(shown.k)} kcal`;
    };
  if (!animate) {
    Object.assign(shown, { p, k });
    draw();
    return;
  }
  gsap.to(shown, { p, k, duration: 0.5, ease: 'power2.out', onUpdate: draw, overwrite: true });
}
function paintDiet(animate) {
  const b = getBuild(),
    bg = BG[b.diet];
  els.section.dataset.bg = bg;
  gsap.to(els.section, { backgroundColor: bg, duration: animate ? 0.9 : 0, ease: 'power2.inOut' });
  document.dispatchEvent(new CustomEvent('nav:color', { detail: { bg, theme: 'dark' } }));
}
function paint(animate) {
  const b = getBuild(),
    mine = changesOf(b).length > 0,
    name = BASES[b.base].short,
    line = `${mine ? 'Started from' : 'This is'} ${/^the /i.test(name) ? '' : 'the '}${name}`;
  if ((els.from._txt || '') !== line) {
    els.from._split?.revert();
    els.from._split = null;
    els.from._txt = els.from.textContent = line;
  }
  els.reset.disabled = !mine;
  paintDiet(animate);
  paintPlate(rig, b, animate);
  paintList();
  paintRing(animate);
  paintPrice(animate);
  paintCards();
  paintSizes();
  paintAllergy();
}
let toastTl = null;
function say(text, act) {
  els.toast.innerHTML = `<span>${text}</span>${act ? `<button type="button" class="pointer-events-auto shrink-0 font-semibold text-mustard underline decoration-2 underline-offset-4">${act.label}</button>` : ''}`;
  if (act)
    els.toast.querySelector('button').addEventListener('click', () => {
      toastTl?.kill();
      gsap.to(els.toast, { autoAlpha: 0, duration: 0.2 });
      act.run();
    });
  toastTl?.kill();
  toastTl = gsap
    .timeline()
    .fromTo(els.toast, { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'back.out(1.7)' })
    .to(els.toast, { autoAlpha: 0, y: -10, duration: 0.35 }, act ? 7 : 3.4);
}

/* ------------------------------------------------------------------ entrances */
/* the burger is complete from the first frame: it turns to face the visitor and gives one soft hop */
function arrive(r) {
  const tl = gsap.timeline();
  if (REDUCED) return tl;
  tl.fromTo(
    r,
    { spin: r.spin - 1.9, s: 0.9 },
    { spin: r.spin, s: 1, duration: 1.6, ease: 'expo.out', immediateRender: true },
    0,
  );
  return tl.add(() => {
    r.stack.bounce(0.55);
  }, 0.75);
}
function showUI(tl = gsap.timeline()) {
  uiHidden = false;
  els.panel.inert = els.left.inert = false;
  paint(false);
  showCat(cat, false);
  tl.set([els.left, els.panel, els.stage], { autoAlpha: 1 }, 0)
    .fromTo(
      els.panel,
      isStack() ? { y: 90, autoAlpha: 0 } : { x: 90, autoAlpha: 0 },
      { x: 0, y: 0, autoAlpha: 1, duration: 0.85, ease: 'expo.out', clearProps: 'transform' },
      0.1,
    )
    .add(heroTl.progress(0).play(), 0.1);
  const rows = els.list.children;
  if (rows.length)
    tl.fromTo(
      rows,
      { x: -16, autoAlpha: 0 },
      {
        x: 0,
        autoAlpha: 1,
        duration: 0.4,
        stagger: { each: 0.05, from: 'end' },
        ease: 'power3.out',
        clearProps: 'all',
      },
      0.35,
    );
  fetchRest();
  return tl;
}
/* the other tabs' ingredients are fetched while the visitor looks around */
function fetchRest() {
  setTimeout(async () => {
    for (const c of PARTS)
      for (const k of byCat(c.id)) {
        if (!els) return;
        if (allows(k)) await loadThumb(k.id).catch(() => {});
      }
    if (els) byCat('cheese').forEach((k) => loadThumb(k.id).catch(() => {}));
  }, 1800);
}

/* ------------------------------------------------------------------ page lifecycle */
let ctx = null,
  cleanup = [],
  heroTl = null,
  onLoad = null;
/* textDone: the page is already on screen with a snapshot of the finished burger (light.js); the 3D takes over from that pose */
export async function init(container, { lenis, setLoad, textDone = false } = {}) {
  onLoad = setLoad || null;
  void lenis;
  if (!scene) setupScene();
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)];
  els = {
    section: q('.js-builder'),
    ghost: q('.js-ghost'),
    left: q('.js-left'),
    from: q('.js-from'),
    layers: q('.js-layers'),
    list: q('.js-list'),
    reset: q('.js-reset'),
    stage: q('.js-stage'),
    tags: q('.js-tags'),
    toast: q('.js-toast'),
    explode: q('.js-explode'),
    panel: q('.js-panel'),
    tabs: qa('.js-tab'),
    title: q('.js-cat-title'),
    hint: q('.js-cat-hint'),
    side: q('.js-side'),
    cards: q('.js-cards'),
    sizes: q('.js-sizes'),
    warn: q('.js-warn'),
    warnS: q('.js-warn-s'),
    warn2: q('.js-warn-2'),
    facts: q('.js-what-facts'),
    what: q('.js-what-name'),
    price: q('.js-price'),
    kcal: q('.js-kcal'),
    ring: q('.js-ring'),
  };
  cat = 'bun';
  cards = [];
  snap = textDone;
  uiHidden = true;
  labelsOn = false;
  rig = null;
  showCanvas(true);

  // came from the burgers page (or a shared link): that burger's own recipe. The address is then cleaned,
  // so a refresh keeps the changes instead of loading the recipe again
  const wanted = new URLSearchParams(location.search).get('burger');
  let started = false;
  if (wanted && BASES[wanted]) {
    startFrom(wanted);
    started = true;
    history.replaceState(history.state, '', location.pathname + location.hash);
  }

  ctx = gsap.context(() => {
    heroTl = textDone ? gsap.timeline({ paused: true }) : textTimeline(els.left);
    if (!textDone) scrollText(container, { skip: [els.section] });
  }, container);
  let intro;
  gsap.ticker.add(tick);
  last = performance.now();
  rig = await makeRig(els.stage);
  await Promise.all([rig.stack.set(getBuild(), { animate: false }), plateDone()]); // the Classic until something is chosen
  if (!els) return {}; // left while loading
  els.section.style.backgroundColor = BG[getBuild().diet];
  if (textDone) {
    uiHidden = false;
    paint(false);
    showCat(cat, false);
    snap = false;
    fetchRest();
    intro = gsap.timeline({ paused: true });
    if (!REDUCED)
      intro.add(() => {
        rig?.stack.bounce(0.5);
      }, 0.45); // it wakes up with a small hop
  } else {
    intro = gsap.timeline({ paused: true }).add(arrive(rig), 0);
    showUI(intro);
  }
  if (started && getBuild().base !== wanted)
    intro.add(() => say(`Veg is on, so this is the ${BASES[getBuild().base].short}.`), 1.2);
  else if (started && canUndoStart())
    intro.add(
      () =>
        say(`Fresh ${BASES[getBuild().base].short}, original recipe.`, {
          label: 'Bring back my last burger',
          run: () => undoStart(),
        }),
      1.6,
    );

  /* events */
  const on = (t, ev, f, o) => {
    t.addEventListener(ev, f, o);
    cleanup.push(() => t.removeEventListener(ev, f, o));
  };
  on(document, 'build:change', (e) => {
    if (uiHidden) return;
    paint(true);
    if (e.detail.fresh || e.detail.prev.diet !== e.detail.build.diet) showCat(cat);
    const r = rig;
    r?.stack
      .set(e.detail.build)
      .then((ok) => {
        if (ok && labelsOn && r === rig) setLabels(true);
      })
      .catch((err) => {
        console.error(err);
        say('That one didn’t load. Check your connection and try again.');
      });
  });
  {
    const p = container.querySelector('.js-what-pick');
    if (p) {
      p.innerHTML = picker();
      bindPicker(p);
    }
    on(document, 'allergies:change', paintAllergy);
    on(document, 'catalog:change', () => {
      paint(false);
      showCat(cat, false);
    });
  }
  on(container, 'click', (e) => {
    const bs = e.target.closest('[data-bsize]');
    if (bs) return setSize(bs.dataset.bsize);
    const t = e.target,
      card = t.closest('.js-card'),
      tab = t.closest('.js-tab'),
      qty = t.closest('[data-qty]'),
      take = t.closest('[data-take]'),
      go = t.closest('[data-go]');
    if (card) {
      const { id, cat: c, x } = card.dataset;
      if (x) {
        if (tapExtra(EXTRAS()[x])?.full) say('Six veggies is the limit. Take one off first.');
      } else if (c === 'bun') setBun(id);
      else if (c === 'main') setMain(id);
      else if (c === 'cheese') setCheese(id === 'none' ? null : id);
      else if (c === 'sauce') toggleSauce(id);
      else if (toggleVeg(id).full) {
        say(`Six veggies is the limit. Take one off first.`);
        gsap.fromTo(card, { x: -6 }, { x: 0, duration: 0.45, ease: 'elastic.out(1.6, 0.3)', clearProps: 'x' });
      }
      return;
    }
    if (tab) return showCat(tab.dataset.cat);
    if (qty) return setQty(+qty.dataset.qty);
    if (take?.dataset.take === '+xcheese') {
      toggleExtra('xcheese');
      return;
    }
    if (take) {
      const id = take.dataset.take,
        c = KIT[id].cat;
      if (c === 'cheese') setCheese(null);
      else if (c === 'sauce') toggleSauce(id);
      else toggleVeg(id);
      return;
    }
    if (go) return showCat(go.dataset.go);
    if (t.closest('.js-explode')) return explode();
    if (t.closest('.js-reset')) {
      resetToBase();
      return;
    }
    if (t.closest('.js-over')) startOver();
  });
  // arrow keys inside the tabs and Single / Double
  on(container, 'keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      el = e.target.closest('.js-tab, [data-qty], [data-bsize]');
    if (!step || !el) return;
    const all = [...el.parentElement.children],
      n = all[(all.indexOf(el) + step + all.length) % all.length];
    e.preventDefault();
    n.click();
    (n.isConnected ? n : container.querySelector(`[data-qty="${n.dataset.qty}"]`))?.focus();
  });
  // pointing at a row lifts that layer a little
  on(els.list, 'pointerover', (e) => {
    const row = e.target.closest('.js-row');
    const l = row && rig?.stack.layers.find((x) => x.key === row.dataset.key);
    if (l && !rig.stack.moving) gsap.to(l, { hop: 0.13, duration: 0.25, ease: 'power2.out' });
  });
  on(els.list, 'pointerout', (e) => {
    const row = e.target.closest('.js-row');
    const l = row && rig?.stack.layers.find((x) => x.key === row.dataset.key);
    if (l) gsap.to(l, { hop: 0, duration: 0.4, ease: 'power2.inOut' });
  });
  // drag to spin; a tap makes it hop
  on(els.stage, 'pointerdown', (e) => {
    if (e.target.closest('button') || !rig) return;
    drag = { rig, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), tilt: rig.tilt };
    rig.vel = 0;
    els.stage.style.cursor = 'grabbing';
  });
  on(window, 'pointermove', (e) => {
    if (!isTouch) mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    if (!drag) return;
    const dx = e.clientX - drag.x,
      now = performance.now(),
      dt = Math.max(8, now - drag.t);
    drag.rig.spin += dx * 0.011;
    drag.rig.vel = lerp(drag.rig.vel, (dx * 11) / dt, 0.5);
    if (!isTouch && drag.rig.open < 0.5)
      drag.rig.tilt = Math.max(0.02, Math.min(0.55, drag.tilt + (e.clientY - drag.y0) * 0.0025));
    Object.assign(drag, { x: e.clientX, t: now });
  });
  const lift = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (els) els.stage.style.cursor = '';
    if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6 && !d.rig.stack.moving)
      d.rig.stack.bounce(0.9);
  };
  on(window, 'pointerup', lift);
  on(window, 'pointercancel', lift);
  on(window, 'resize', () => {
    camera.aspect = vw() / vh();
    camera.updateProjectionMatrix();
    if (labelsOn) setLabels(true);
    layRing(els.section);
  });
  layRing(els.section);
  camera.aspect = vw() / vh();
  camera.updateProjectionMatrix();
  ScrollTrigger.refresh();
  return { intro };
}

export function destroy() {
  gsap.ticker.remove(tick);
  toastTl?.kill();
  ctx?.revert();
  ctx = null;
  cleanup.forEach((f) => f());
  cleanup = [];
  [...rigs].forEach(dropRig);
  rig = null;
  drag = null;
  labels = [];
  labelsOn = false;
  cards = [];
  els = null;
  if (renderer) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, vw(), vh());
  }
  showCanvas(false);
}
export const debug = {
  plateDone,
  rigs,
  get rig() {
    return rig;
  },
  get cat() {
    return cat;
  },
  thumbs,
  explode,
  get camera() {
    return camera;
  },
  get scene() {
    return scene;
  },
  get gl() {
    return { renderer, scene, camera };
  },
  tick,
};
