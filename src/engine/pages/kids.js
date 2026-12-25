/* Bitey, the kids' box. The box is a creature: its lid is its mouth. Tap it and it opens, the toy jumps out, and you see the
   compartments for the little burger, the fries and the toy. Six toys to choose from, every one its own 3D model. */
import * as THREE from 'three';
import { Stage } from '@/engine/three/stage';
import { product } from '@/engine/three/menu3d';
import { burgerProduct } from '@/engine/three/burger-card';
import { studio } from '@/engine/three/studio';
import { VIEW3D } from '@/engine/three/fit';
import { textTimeline, scrollText } from '@/engine/core/text';
import { mountKids, unmount, kid as pick } from '@/engine/shop/choices';
import { KIDS } from '@/data/menu';
import { gsap } from '@/engine/core/gsap';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let els = null,
  stage = null,
  bitey = null,
  cup = null,
  food = null,
  toy = null,
  toyId = '',
  foodId = '',
  ctx = null,
  off = [],
  shelf = null,
  opened = false;
const m = { lid: 0, hop: 0, sq: 0, toy: 0, spin: 0, chew: 0 };
const toys = new Map(),
  toyOf = (id) => {
    if (!toys.has(id))
      toys.set(
        id,
        product('toy', id).catch((e) => {
          toys.delete(id);
          throw e;
        }),
      );
    return toys.get(id);
  };
const TOY_AT = new THREE.Vector3(1.0, 0.72, 0.72),
  TOY_TO = new THREE.Vector3(-2.5, 0, 1.5),
  OPEN = 0.86;

/* every frame: the lid on its hinge, the hop, the toy on its way out */
function pose(dt, time) {
  if (!bitey) return;
  const breathe = REDUCED || opened ? 0 : (Math.sin(time * 1.6) + 1) * 0.022,
    chew = m.chew ? Math.abs(Math.sin(m.chew * Math.PI * 3)) * 0.32 : 0,
    a = m.lid + breathe + chew;
  bitey.parts.lid.rotation.x = -a;
  const g = bitey.group;
  g.position.y = m.hop;
  g.scale.set(1 + m.sq * 0.04, 1 - m.sq * 0.09, 1 + m.sq * 0.04);
  if (toy) {
    const u = m.toy,
      arc = Math.sin(Math.min(1, u) * Math.PI) * 1.9;
    toy.group.visible = u > 0.01;
    toy.group.position.lerpVectors(TOY_AT, TOY_TO, u);
    toy.group.position.y += arc;
    toy.group.rotation.y = 0.35 + (1 - u) * 5 + m.spin;
    toy.group.scale.setScalar(0.55 + 0.45 * Math.min(1, u * 1.4));
  }
  stage.rev = (stage.rev + a * 3 + m.hop + m.sq + m.toy * 2 + m.spin) % 1000;
}
const hop = (p = 1) =>
  gsap
    .timeline()
    .to(m, { sq: 1, duration: 0.09 })
    .to(m, { hop: 0.4 * p, sq: -0.5, duration: 0.2, ease: 'power2.out' })
    .to(m, { hop: 0, sq: 0, duration: 0.18, ease: 'power2.in' })
    .to(m, { sq: 1.1, duration: 0.06 })
    .to(m, { sq: 0, duration: 0.7, ease: 'elastic.out(1, .4)' });
let tl = null;
function openBox(fast) {
  opened = true;
  els.hint && gsap.to(els.hint, { scale: 0, autoAlpha: 0, duration: 0.3 });
  tl?.kill();
  if (REDUCED || fast) {
    Object.assign(m, { lid: OPEN, toy: 1, hop: 0, sq: 0, chew: 0 });
    return;
  }
  m.chew = 0;
  tl = gsap
    .timeline()
    .add(hop(0.8), 0)
    .to(m, { lid: OPEN, duration: 0.55, ease: 'back.out(2.2)' }, 0.2)
    .fromTo(m, { toy: 0 }, { toy: 1, duration: 0.7, ease: 'power1.inOut' }, 0.34)
    .add(() => {
      if (toy) gsap.fromTo(m, { spin: 0 }, { spin: Math.PI * 2, duration: 1.1, ease: 'expo.out' });
    }, 1.0);
  if (isSeed()) tl.to(toy.lidV, { a: 1.25, duration: 0.5, ease: 'back.out(2)', onUpdate: seedLid }, 1.35);
}
function shut() {
  opened = false;
  tl?.kill();
  if (toy?.lidV) {
    toy.lidV.a = 0;
    seedLid();
  }
  tl = gsap
    .timeline()
    .to(m, { toy: 0, duration: REDUCED ? 0 : 0.5, ease: 'power2.in' }, 0)
    .to(m, { lid: 0, duration: REDUCED ? 0 : 0.28, ease: 'power3.in' }, 0.4)
    .fromTo(m, { chew: 0 }, { chew: REDUCED ? 0 : 1, duration: 0.9, ease: 'none' }, 0.75)
    .set(m, { chew: 0 });
}
const isSeed = () => toyId === 'seed' && toy?.parts.lid;
const seedLid = () => {
  if (toy?.parts.lid) {
    toy.parts.lid.rotation.x = -toy.lidV.a;
    toy.parts.prize.position.y = 0.5 + toy.lidV.a * 0.22;
  }
};
async function setToy(id, { show = true } = {}) {
  const next = await toyOf(id);
  if (!stage || pick.toy !== id) return;
  const swap = () => {
    if (toy) stage.turn.remove(toy.group);
    toy = next;
    toyId = id;
    toy.lidV = toy.lidV || { a: 0 };
    toy.lidV.a = 0;
    seedLid();
    stage.turn.add(toy.group);
  };
  if (!toy || !opened) {
    swap();
    if (show) openBox();
    return;
  }
  tl?.kill();
  if (REDUCED) {
    swap();
    return;
  }
  tl = gsap
    .timeline()
    .to(m, { toy: 0, duration: 0.4, ease: 'power2.in' })
    .add(swap)
    .to(m, { toy: 1, duration: 0.7, ease: 'power1.inOut' }, '+=0.05')
    .add(() => gsap.fromTo(m, { spin: 0 }, { spin: Math.PI * 2, duration: 1.1, ease: 'expo.out' }))
    .add(() => {
      if (isSeed()) gsap.to(toy.lidV, { a: 1.25, duration: 0.5, delay: 0.35, ease: 'back.out(2)', onUpdate: seedLid });
    });
}
async function setBurger(id) {
  const b = await burgerProduct({ ...KIDS.burgers[id].build, small: null }, 0.62);
  if (!stage || pick.burger !== id) return;
  if (food) bitey.group.remove(food.group);
  food = b;
  foodId = id;
  food.group.position.set(-0.78, 0.86, 0.1);
  bitey.group.add(food.group);
  stage.rev++;
  if (opened && !REDUCED)
    gsap.from(food.group.position, { y: 3, duration: 0.45, ease: 'power2.in', onUpdate: () => stage && stage.rev++ });
}

export async function init(container, { textDone = false, setLoad } = {}) {
  const q = (s) => container.querySelector(s),
    qa = (s) => [...container.querySelectorAll(s)];
  mountKids(container);
  els = { section: q('.js-kids'), stage: q('.js-stage'), hint: q('.js-hint') };
  let hero;
  opened = false;
  Object.assign(m, { lid: 0, hop: 0, sq: 0, toy: 0, spin: 0, chew: 0 });
  ctx = gsap.context(() => {
    if (!textDone) {
      hero = textTimeline(q('.js-hero-text'));
      scrollText(container, { skip: [els.section] });
    }
  }, container);
  stage = new Stage(els.stage, { ...VIEW3D.kids(), onTap: () => (opened ? shut() : openBox()), onTick: pose });
  setLoad?.(0.4);
  const [b, f, c] = await Promise.all([product('bitey'), product('fries', 's'), product(pick.drink, 's')]);
  if (!els) return {};
  bitey = b;
  cup = c;
  stage.turn.add(b.group, c.group);
  c.group.position.set(2.75, 0, 0.9);
  f.group.scale.setScalar(0.82);
  f.group.position.set(1.02, 0.72, -0.72);
  b.group.add(f.group);
  await Promise.all([setBurger(pick.burger), setToy(pick.toy, { show: false })]);
  if (!els) return {};
  setLoad?.(1);
  stage.start();
  stage.tick();
  const on = (t, e, fn) => {
    t.addEventListener(e, fn);
    off.push(() => t.removeEventListener(e, fn));
  };
  const setDrink = () => {
    cup.flavour(pick.drink).then(() => stage && stage.rev++);
    if (!REDUCED)
      gsap
        .timeline({ onUpdate: () => stage && stage.rev++ })
        .to(cup.group.position, { y: 0.5, duration: 0.18, ease: 'power2.out' })
        .to(cup.group.position, { y: 0, duration: 0.35, ease: 'bounce.out' });
  };
  on(document, 'choice', (e) => {
    const { what, value } = e.detail;
    if (what === 'burger') setBurger(value);
    else if (what === 'drink') setDrink();
    else if (what === 'toy') setToy(value);
  });
  // something may have been chosen while the models were on their way
  if (toyId !== pick.toy) setToy(pick.toy, { show: false });
  if (foodId !== pick.burger) setBurger(pick.burger);
  setDrink();
  on(els.stage, 'keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      opened ? shut() : openBox();
    }
  });
  shelf = studio(container);
  qa('[data-toy-card]').forEach((el, i) =>
    shelf.card(el.querySelector('canvas'), {
      zone: el,
      look: 0.16,
      room: 1.22,
      wide: 1.9,
      tall: 1.62,
      spin: ['buggy', 'snail'].includes(el.dataset.toyCard) ? 0.75 : -0.3,
      delay: (i % 3) * 0.09,
      load: () => toyFor(el.dataset.toyCard),
      onHop: (c) => {
        const l = c.obj.parts.lid;
        if (!l) return;
        const v = { a: l.rotation.x < -0.4 ? 1.25 : 0 },
          to = v.a ? 0 : 1.25;
        gsap.to(v, {
          a: to,
          duration: 0.5,
          delay: 0.25,
          ease: 'back.out(1.8)',
          onUpdate: () => {
            l.rotation.x = -v.a;
            c.obj.parts.prize.position.y = 0.5 + v.a * 0.22;
            c.touch();
          },
        });
      },
    }),
  );
  const intro = gsap.timeline({ paused: true });
  if (hero) intro.add(hero.play(), 0);
  if (!REDUCED)
    intro
      .add(() => {
        if (stage && !opened) hop(1);
      }, 0.5)
      .add(() => {
        if (stage && !opened) openBox();
      }, 1.5);
  if (!textDone) intro.from(qa('.js-ticket'), { y: 40, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, 0.3);
  return { intro };
}
const toyFor = (id) => product('toy', id); // its own copy: the one in the box moves by itself
export function destroy() {
  tl?.kill();
  gsap.killTweensOf(m);
  stage?.stop();
  stage = null;
  if (bitey && food) bitey.group.remove(food.group);
  bitey = cup = food = toy = null;
  toyId = foodId = '';
  toys.clear();
  unmount();
  shelf?.stop();
  shelf = null;
  off.forEach((f) => f());
  off = [];
  ctx?.revert();
  ctx = null;
  els = null;
}
export const debug = {
  openBox,
  shut,
  setToy,
  m,
  get stage() {
    return stage;
  },
  get shelf() {
    return shelf;
  },
  get opened() {
    return opened;
  },
  pick,
};
