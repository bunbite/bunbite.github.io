/* Stack Trays: four meals, packed live in 3D. Everything drops into its place in the tray; "Unpack it" lifts it out again with
   names. Below: the packaging family, each piece on its own. */
import * as THREE from 'three';
import { Stage } from '@/engine/three/stage';
import { buildTray } from '@/engine/three/tray3d';
import { product } from '@/engine/three/menu3d';
import { studio } from '@/engine/three/studio';
import { VIEW3D } from '@/engine/three/fit';
import { textTimeline, scrollText } from '@/engine/core/text';
import { mountTrays, unmount, tray as choice } from '@/engine/shop/choices';
import { COMBOS, DRINKS, SIZES } from '@/data/menu';
import { gsap } from '@/engine/core/gsap';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let els = null,
  stage = null,
  tray = null,
  cur = null,
  token = 0,
  ctx = null,
  off = [],
  shelf = null,
  labels = [],
  open = false;
const cache = new Map();

async function show(id, { animate = true, instant = false } = {}) {
  const mine = ++token;
  cur = id;
  const c = COMBOS[id];
  setOpen(false);
  els.stage.setAttribute('aria-busy', 'true');
  if (!cache.has(id))
    cache.set(
      id,
      buildTray(c).catch((e) => {
        cache.delete(id);
        throw e;
      }),
    );
  const next = await cache.get(id);
  if (mine !== token || !stage) return;
  els.stage.removeAttribute('aria-busy');
  if (tray && tray !== next && animate && !REDUCED) {
    gsap.killTweensOf(stage.v, 'zoom,spin');
    await gsap.to(stage.v, { spin: stage.v.spin + 1.4, zoom: 0.55, duration: 0.28, ease: 'power2.in' }).then();
    if (mine !== token || !stage) return;
  }
  if (tray && tray !== next) stage.turn.remove(tray.group);
  tray = next;
  await tray.drink.flavour(choice.drink);
  if (!stage) return;
  stage.turn.add(tray.group);
  stage.v.zoom = 1;
  stage.v.spin = stage.base;
  if (instant || REDUCED) {
    tray.items.forEach((i) => {
      i.p = 1;
      i.sq = 0;
    });
    tray.pack();
    stage.rev++;
    return;
  }
  drop();
}
/* packing: the tray lands first, then every item falls into its own place */
function drop() {
  const t = tray,
    tl = gsap.timeline({
      onUpdate: () => {
        t.pack();
        if (stage) stage.rev++;
      },
    });
  t.items.forEach((i) => {
    gsap.killTweensOf(i);
    i.p = 0;
    i.sq = 0;
  });
  t.pack();
  t.items.forEach((it, i) => {
    const at = i ? 0.28 + i * 0.13 : 0;
    tl.to(it, { p: 1, duration: 0.46, ease: 'power1.in' }, at)
      .to(it, { sq: 1, duration: 0.06 }, at + 0.46)
      .to(it, { sq: 0, duration: 0.7, ease: 'elastic.out(1, .4)' }, at + 0.52);
    if (i)
      tl.to(t.items[0], { sq: 0.12, duration: 0.05 }, at + 0.46).to(t.items[0], { sq: 0, duration: 0.3 }, at + 0.51);
  });
  return tl;
}
/* unpack */
const P = new THREE.Vector3();
function setOpen(on) {
  if (open === on) return;
  open = on;
  els.open.setAttribute('aria-pressed', String(on));
  els.open.querySelector('span').textContent = on ? 'Pack it up' : 'Unpack it';
  if (tray) {
    const t = tray;
    gsap.to(t, {
      open: on ? 1 : 0,
      duration: on ? 1.1 : 0.7,
      ease: on ? 'expo.out' : 'power3.in',
      overwrite: true,
      onUpdate: () => {
        t.pack();
        if (stage) stage.rev++;
      },
      onComplete: () => {
        if (!on)
          t.items.slice(1).forEach((i, k) =>
            gsap.fromTo(
              i,
              { sq: 0.8 },
              {
                sq: 0,
                duration: 0.6,
                delay: k * 0.02,
                ease: 'elastic.out(1, .4)',
                onUpdate: () => {
                  t.pack();
                  if (stage) stage.rev++;
                },
              },
            ),
          );
      },
    });
  }
  if (stage)
    gsap.to(stage.v, { zoom: on ? 0.8 : 1, lift: on ? 0.75 : 0, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
  els.tags.replaceChildren();
  labels = [];
  if (on && tray) {
    labels = tray.items
      .filter((i) => i.id !== 'box')
      .map((it) => {
        const d = document.createElement('span');
        d.className =
          'absolute top-0 left-0 rounded-full bg-ink px-3 py-1.5 font-sans text-[12px] font-medium whitespace-nowrap text-paper shadow-[0_8px_20px_-8px_rgba(0,0,0,.6)] stack:px-2.5 stack:py-1 stack:text-[11px]';
        d.textContent = it.id === 'drink' ? `${DRINKS[choice.drink].name} · ${SIZES[COMBOS[cur].drink[1]]}` : it.label;
        els.tags.appendChild(d);
        return { it, d, w: d.offsetWidth };
      });
    gsap.fromTo(els.tags.children, { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.05, delay: 0.25 });
  }
}
/* where each label points: fries and drink carry it above them, as high as their size is, the others in front */
const TOP = { fries: { s: 2.1, m: 2.65, l: 3.2 }, drink: { s: 2.35, m: 3.15, l: 3.95 } };
const AT = { tray: [-2.7, 3.35, -1.7], burger: [0, -0.35, 1.5], side: [0, -0.25, 1.0], dip: [0, -0.35, 0.4] };
function placeLabels() {
  const W = els.stage.clientWidth,
    H = els.stage.clientHeight,
    at = {};
  for (const l of labels) {
    const { it, w } = l,
      top = TOP[it.id]?.[it.id === 'fries' ? COMBOS[cur].fries : COMBOS[cur].drink[1]];
    top ? P.set(0, top, 0) : P.set(...AT[it.id]);
    it.node.localToWorld(P);
    const [x, y] = stage.project(P);
    at[it.id] = {
      l,
      w,
      x: Math.max(4, Math.min(W - w - 4, x - w / 2)),
      y: Math.max(4, Math.min(H - 30, y - (top ? 30 : 14))),
    };
  }
  // neighbours never cover each other: the left one makes room, or moves up when there is none
  for (const [a, b] of [
    ['fries', 'drink'],
    ['dip', 'side'],
    ['tray', 'fries'],
  ]) {
    const p = at[a],
      q = at[b];
    if (!p || !q || Math.abs(p.y - q.y) > 27) continue;
    const over = p.x + p.w + 5 - q.x;
    if (over <= 0 || p.x > q.x + q.w) continue;
    if (p.x - over >= 4 && a !== 'tray') p.x -= over;
    else p.y = Math.max(4, q.y - 29);
  }
  for (const { l, x, y } of Object.values(at)) l.d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

async function setDrink(f) {
  if (!tray) return;
  const it = tray.items.find((i) => i.id === 'drink'),
    t = tray;
  const up = () => {
    t.pack();
    if (stage) stage.rev++;
  };
  const h = it.home[1];
  const lab = labels.find((l) => l.it === it);
  if (lab) {
    lab.d.textContent = `${DRINKS[f].name} · ${SIZES[COMBOS[cur].drink[1]]}`;
    lab.w = lab.d.offsetWidth;
  }
  if (REDUCED) {
    await t.drink.flavour(f);
    up();
    return;
  }
  gsap
    .timeline({ onUpdate: up })
    .to(it.home, { 1: h + 0.9, duration: 0.26, ease: 'power2.out' })
    .add(() => t.drink.flavour(f).then(up))
    .to(it.home, { 1: h, duration: 0.24, ease: 'power2.in' })
    .to(it, { sq: 0.9, duration: 0.05 })
    .to(it, { sq: 0, duration: 0.6, ease: 'elastic.out(1, .4)' });
}

/* ------------------------------------------------------------------ the packaging family */
function family(container) {
  shelf = studio(container);
  const make = {
    box: () => product('box'),
    fries: () => product('fries', 'm'),
    cup: () => product('cola', 'm'),
    boat: () => product('onion', 's'),
    bag: () => product('bag'),
  };
  container.querySelectorAll('[data-pack]').forEach((el, i) => {
    const id = el.dataset.pack;
    shelf.card(el.querySelector('canvas'), {
      zone: el,
      look: id === 'box' ? 0.42 : 0.2,
      tall: id === 'bag' ? 4.6 : id === 'box' ? 3.1 : undefined,
      wide: id === 'box' ? 3.8 : undefined,
      delay: i * 0.07,
      load: make[id],
      spin: id === 'box' ? 0.45 : -0.35,
      // the burger box opens its lid as you point at it
      onReady: (c) => {
        if (id === 'box') {
          c.lid = { a: 0 };
          const l = c.obj.parts.lid,
            set = (a) =>
              gsap.to(c.lid, {
                a,
                duration: 0.6,
                ease: a ? 'back.out(1.6)' : 'power3.inOut',
                overwrite: true,
                onUpdate: () => {
                  l.rotation.x = -c.lid.a;
                  c.touch();
                },
              });
          el.addEventListener('pointerenter', () => set(1.75));
          el.addEventListener('pointerleave', () => set(0));
          c.opts.onHop = () => {
            if (matchMedia('(pointer: coarse)').matches) set(c.lid.a > 0.8 ? 0 : 1.75);
          };
        }
      },
    });
  });
}

/* ------------------------------------------------------------------ lifecycle */
export async function init(container, { textDone = false, setLoad } = {}) {
  const q = (s) => container.querySelector(s);
  mountTrays(container);
  els = { section: q('.js-combo'), stage: q('.js-stage'), tags: q('.js-tags'), open: q('.js-open') };
  open = false;
  token = 0;
  tray = null;
  let hero;
  ctx = gsap.context(() => {
    if (!textDone) {
      hero = textTimeline(q('.js-hero-text'));
      scrollText(container, { skip: [els.section] });
    }
  }, container);
  stage = new Stage(els.stage, {
    ...VIEW3D.combos(),
    onTap: () => {
      if (tray && !open && !REDUCED) drop();
    },
    onTick: () => labels.length && placeLabels(),
  });
  setLoad?.(0.5);
  await show(choice.id, { animate: false, instant: true });
  while (els && cur !== choice.id) await show(choice.id, { animate: false, instant: true });
  if (!els) return {};
  setLoad?.(1);
  stage.start();
  stage.tick();
  const on = (t, e, f) => {
    t.addEventListener(e, f);
    off.push(() => t.removeEventListener(e, f));
  };
  on(document, 'choice', (e) => {
    const { what, value } = e.detail;
    if (what === 'tray') show(value).catch((x) => console.error(x));
    else if (what === 'drink') setDrink(value);
  });
  on(container, 'click', (e) => {
    if (e.target.closest('.js-open')) setOpen(!open);
  });
  family(container);
  const intro = gsap.timeline({ paused: true });
  if (hero) intro.add(hero.play(), 0);
  if (!textDone && !REDUCED) {
    tray.items.forEach((i) => {
      i.p = 0;
    });
    tray.pack();
    intro
      .add(() => tray && drop(), 0.25)
      .from(container.querySelectorAll('.js-ticket'), { y: 40, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, 0.3);
  }
  return { intro };
}
export function destroy() {
  token++;
  unmount();
  stage?.stop();
  stage = null;
  if (tray) tray.open = 0;
  tray?.pack();
  tray = null;
  shelf?.stop();
  shelf = null;
  off.forEach((f) => f());
  off = [];
  ctx?.revert();
  ctx = null;
  labels = [];
  els = null;
}
export const debug = {
  show,
  setOpen,
  get stage() {
    return stage;
  },
  get tray() {
    return tray;
  },
  get shelf() {
    return shelf;
  },
  get cur() {
    return cur;
  },
};
