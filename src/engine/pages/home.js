/* Home page: the 3D burger that builds itself layer by layer on scroll.
   init(container, { first, lenis }) / destroy() so the page transition can enter and leave this page cleanly.
   The renderer and the loaded model are kept between visits; scroll logic is rebuilt each time. */
import * as THREE from 'three';
import {
  vw,
  vh,
  getGL,
  makeCamera,
  loadGLB,
  finishAll,
  blobShadow,
  halfH,
  isTouch,
  LITE,
  perf,
  frameSample,
  needsDraw,
  premiumPlate,
  prepare,
  showCanvas,
} from '@/engine/three/gl';
import { textTimeline, scrollText } from '@/engine/core/text';
import { BurgerStack } from '@/engine/three/stack3d';
import { getBuild } from '@/state/build';
import { KIT } from '@/data/kit';
import { mount as mountPicks, unmount as unmountPicks, optionCards } from '@/engine/shop/picks';
import { loadThumb, drawThumbs, spinThumbs, choose, hover, thumbs } from '@/engine/three/thumbs';
import { gsap, ScrollTrigger } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const breathe = () => new Promise((r) => setTimeout(r, 0)); // let the browser paint/respond between heavy steps
const isPortrait = () => innerWidth <= 820 || innerWidth / innerHeight < 0.8;

/* ------------------------------------------------------------------ scene (created once) */
let renderer, scene, camera, stage, turn, holder, blob, catcher, key, modelPromise;
/* the burger is the visitor's own build (data/build.js), shown as separate ingredients by the stack engine.
   L.plate is the plate; L.heel carries the bottom bun's entrance (fall, squash, hop), whichever bun it is */
const L = { heel: { p: 0, hop: 0, sq: 0, tilt: 0 } };
let stack = null;
/* scroll progress of each group, 0..1 over its section; the layers inside a group drop one after another */
const drive = { sauce: 0, main: 0, veg: 0, crown: 0 };
const WINDOWS = {
  main: {
    2: [
      [0, 0.62],
      [0.45, 1],
    ],
  },
  crown: { 1: [[0, 0.95]] },
  sauce: { 1: [[0, 0.9]] },
  veg: {
    3: [
      [0, 0.5],
      [0.3, 0.78],
      [0.55, 1],
    ],
  },
};
function windowOf(group, k, n) {
  const w = WINDOWS[group]?.[n];
  if (w) return w[k];
  if (n === 1) return [0, 0.8];
  const d = Math.max(0.36, 1.2 / n);
  return [(k * (1 - d)) / (n - 1), (k * (1 - d)) / (n - 1) + d];
}
function driveLayers() {
  const count = {},
    seen = {};
  for (const l of stack.layers) count[l.group] = (count[l.group] || 0) + 1;
  for (const l of stack.layers) {
    if (l.group === 'heel') {
      l.p = L.heel.p;
      continue;
    }
    const k = (seen[l.group] = (seen[l.group] ?? -1) + 1),
      [a, b] = windowOf(l.group, k, count[l.group]);
    l.p = Math.max(0, Math.min(1, (drive[l.group] - a) / (b - a)));
  }
}

async function setupScene() {
  const gl = getGL();
  renderer = gl.renderer;
  await breathe(); // creating the renderer and building its reflections are separate steps
  scene = new THREE.Scene();
  scene.environment = gl.env;
  scene.environmentIntensity = 0.55;
  camera = makeCamera();

  key = new THREE.DirectionalLight(0xfff1e0, 2.6);
  key.position.set(-6, 9, 2);
  key.castShadow = true;
  const sm = isTouch ? 1024 : 2048;
  key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 1, far: 30 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 6;
  const fill = new THREE.DirectionalLight(0xffe6cc, 0.7);
  fill.position.set(5, 3, 8);
  const rim = new THREE.DirectionalLight(0xf2f6ff, 1.4);
  rim.position.set(4, 5, -7);
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x8a7560, 0.35));

  stage = new THREE.Group();
  turn = new THREE.Group();
  holder = new THREE.Group();
  stage.add(turn);
  turn.add(holder);
  scene.add(stage);
  stage.add(key, key.target, fill, rim);

  blob = blobShadow();
  catcher = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.16 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = -0.015;
  catcher.receiveShadow = true;
  holder.add(blob, catcher);
  resize();
  addEventListener('resize', resize);
}

function loadModel(onProgress) {
  if (modelPromise) return modelPromise;
  modelPromise = loadGLB(LITE ? 'models/classic-mobile.glb' : 'models/classic.glb', onProgress).then(async (gltf) => {
    await breathe();
    const plate = gltf.scene.getObjectByName('layer_plate').clone(true); // own copy: the burgers page uses the same file
    finishAll(renderer, plate);
    premiumPlate(plate); // the stoneware plate of the last section
    holder.add(plate);
    L.plate = { obj: plate, restY: plate.position.y, p: 0, tilt: 0 };
    await breathe();
    stack = new BurgerStack(holder, {
      scene,
      camera,
      side: () => (((innerWidth * (1 - view.nx)) / 2) * ((2 * halfH()) / vh())) / Math.max(0.05, stage.scale.x) + 1.4,
    }); // the bottom bun comes in from the edge of the screen
    // the saved build; if one of its parts cannot load, the Classic (already here) still shows
    try {
      await stack.set(getBuild(), { animate: false });
    } catch (e) {
      console.error(e);
      const { BASES } = await import('@/data/kit');
      await stack.set({ ...BASES.classic }, { animate: false });
    }
    await breathe();
    stack.layers.forEach((l) => (l.obj.visible = true));
    plate.visible = true;
    // compile shaders without blocking the main thread where the browser supports it
    await prepare(scene, camera);
    await breathe();
  });
  modelPromise.catch(() => {
    modelPromise = null;
  });
  return modelPromise;
}

function resize() {
  camera.aspect = vw() / vh();
  camera.updateProjectionMatrix();
}

/* ------------------------------------------------------------------ section states */
// nx/ny: burger focus on screen (NDC). s: scale. tilt/spin: rotation. fy: focus height. hmax: max share of screen height
const DESK = [
  { nx: 0.4, ny: -0.1, s: 1.55, tilt: 0.32, spin: -0.25, fy: 0.25 },
  { nx: 0.0, ny: -0.47, s: 1.2, tilt: 0.32, spin: 0.35, fy: 0.4 },
  { nx: 0.29, ny: -0.06, s: 1.32, tilt: 0.18, spin: 0.9, fy: 0.6 },
  { nx: 0.29, ny: -0.04, s: 1.18, tilt: 0.12, spin: 1.5, fy: 0.85 },
  { nx: 0.27, ny: -0.02, s: 1.08, tilt: 0.06, spin: 2.15, fy: 1.0 },
  { nx: 0.0, ny: -0.37, s: 0.92, tilt: 0.12, spin: 2.6, fy: 0.9, hmax: 0.34 }, // centred at the bottom, on the plate
];
const MOB = [
  { nx: 0, ny: 0.3, s: 1.35, tilt: 0.34, spin: -0.25, fy: 0.25 },
  { nx: 0, ny: 0.3, s: 1.3, tilt: 0.28, spin: 0.35, fy: 0.4 },
  { nx: 0, ny: 0.3, s: 1.18, tilt: 0.18, spin: 0.9, fy: 0.6 },
  { nx: 0, ny: 0.31, s: 1.06, tilt: 0.12, spin: 1.5, fy: 0.85 },
  { nx: 0, ny: 0.32, s: 0.98, tilt: 0.06, spin: 2.15, fy: 1.0 },
  { nx: 0, ny: -0.5, s: 0.9, tilt: 0.14, spin: 2.6, fy: 0.9, hmax: 0.3 }, // text on top, burger at the bottom
];
const BH = [0.6, 0.65, 1.25, 1.6, 2.2, 2.95]; // visible stack height per section (model units); last: burger + the plate's front rim
const isShort = () => innerHeight < 560 && innerWidth > innerHeight;
/* a taller or shorter build: how much each section's burger differs from the Classic these numbers were tuned on */
const CLASSIC_TOP = [0.44, 0.485, 0.955, 1.235, 1.235, 1.235];
const extra = (i) => {
  if (!stack?.layers.length) return 0;
  const ends = ['heel', 'sauce', 'main', 'veg'];
  let y = 0;
  for (const l of stack.layers) {
    const g = ends.indexOf(l.group);
    if (l.group === 'crown' ? i > 3 && !l.key.startsWith('crown') : g <= i) y = Math.max(y, l.rest + l.h);
  }
  return y - CLASSIC_TOP[i];
};
/* fit the burger into the free space around each section's text, measured from the real layout */
function fitStates(secs) {
  const base = isPortrait() ? MOB : DESK;
  const navB = 70,
    pagerT = innerHeight - 70;
  return base.map((m, i) => {
    const dh = extra(i),
      st = { ...m, bh: BH[i] + Math.max(0, dh), fy: m.fy + dh * 0.5, hmax: m.hmax ?? 1 };
    const block = secs[i]?.querySelector(':scope > div.relative');
    if (!block) return st;
    const sr = secs[i].getBoundingClientRect(),
      br = block.getBoundingClientRect();
    if (i === 5) {
      // last section: burger in the space under the text
      const top = br.bottom - sr.top + 18,
        avail = Math.max(110, pagerT - top);
      st.ny = 1 - 2 * ((top + avail * 0.5) / innerHeight);
      st.hmax = (avail / innerHeight) * 0.95;
    } else if (isPortrait()) {
      // phones/tablets: burger in the space above the text
      const bottom = br.top - sr.top - 14,
        avail = Math.max(110, bottom - navB);
      st.ny = 1 - 2 * ((navB + avail * 0.5) / innerHeight);
      st.hmax = (avail / innerHeight) * 0.92;
    } else if (i > 1) {
      // desktop: the burger keeps clear of the ingredient pictures on its right
      const left = Math.min(
        ...[...secs[i].querySelectorAll('.note .opts')].map((o) => o.getBoundingClientRect().left).filter(Boolean),
      );
      if (!Number.isFinite(left)) return st;
      if (innerWidth < 1180) st.s *= 0.92;
      const half = (1.45 * st.s * innerHeight) / (2 * halfH());
      st.nx = Math.max(Math.min(0.17, st.nx), Math.min(st.nx, ((left - 6 - half) / innerWidth) * 2 - 1));
    }
    return st;
  });
}
let STATES = DESK;
const states = () => STATES;
const view = { ...DESK[0], hmax: 1, bh: 1 };
const fx = { s: 1, spin: 0 }; // entrance offsets (separate from `view`, which the scroll drives)
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

/* ------------------------------------------------------------------ per-frame */
const right = new THREE.Vector3(),
  up = new THREE.Vector3(),
  tmp = new THREE.Vector3();
let footerEl = null;
function place(time) {
  const aspect = vw() / vh();
  const h = halfH();
  const plateP = L.plate ? L.plate.p : 0;
  const width = 2.8 + plateP * 1.9;
  const centred = Math.abs(view.nx) < 0.05;
  const fitW = (2 * h * aspect * (isPortrait() || centred ? 0.84 : 0.5)) / (width * view.s);
  const fitH = (2 * h * (view.hmax ?? 1)) / ((view.bh || 2.3) * view.s);
  const s = view.s * Math.min(1, fitW, fitH) * fx.s;
  camera.matrixWorld.extractBasis(right, up, tmp);
  stage.position
    .copy(right)
    .multiplyScalar(view.nx * h * aspect)
    .addScaledVector(up, view.ny * h);
  stage.scale.setScalar(s);
  holder.position.y = -view.fy;
  // when the footer arrives, burger + plate travel up with the last section (pixel exact)
  if (footerEl) {
    const lift = Math.max(0, innerHeight - footerEl.getBoundingClientRect().top);
    if (lift > 0) stage.position.addScaledVector(up, (lift / (innerHeight / 2)) * h);
  }
  const calm = REDUCED || perf.low;
  const idle = calm ? 0 : Math.sin(time * 0.45) * 0.08;
  turn.rotation.set(view.tilt + mouse.y * 0.06, view.spin + fx.spin + idle + mouse.x * 0.18, 0);
  if (!calm) stage.position.y += Math.sin(time * 0.9) * 0.03;
}

const DROP_H = 9;
function dropCurve(p) {
  if (p >= 1) return 0;
  const t = Math.min(1, p / 0.86);
  const fall = (1 - t) * (1 - t) * (1 + 0.6 * t);
  const settle = p > 0.86 ? Math.sin(((p - 0.86) / 0.14) * Math.PI) * 0.035 : 0;
  return fall * DROP_H + settle;
}
const easePlate = gsap.parseEase('power3.out');
const easeFade = gsap.parseEase('power2.inOut');
/* plate opacity: materials are transparent only while fading, so the finished plate renders exactly as before */
function plateFade(l, t) {
  if (!l.mats) {
    l.mats = [];
    l.obj.traverse(
      (o) => o.isMesh && l.mats.push({ m: o.material, base: o.material.opacity, was: o.material.transparent }),
    );
  }
  const a = easeFade(t);
  if (l.fadeA === a) return;
  l.fadeA = a;
  for (const { m, base, was } of l.mats) {
    m.opacity = base * a;
    m.transparent = was || a < 0.999;
  }
}
/* the drop as an ease: p runs 0 -> 0.86 (landing) so that the bun's height follows real gravity, h = H0 * (1 - x^2).
   H0 is just above the top of the screen (the bun leaves view at about 3.2 on every layout), so the visitor
   watches the whole fall instead of a long invisible stretch followed by a sudden snap into place */
function gravityFrom(H0) {
  return (x) => {
    const target = (H0 / DROP_H) * (1 - x * x);
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const t = (lo + hi) / 2,
        h = (1 - t) * (1 - t) * (1 + 0.6 * t);
      h > target ? (lo = t) : (hi = t);
    }
    return (lo + hi) / 2;
  };
}
const FALL_H = 3.8,
  FALL_T = 0.9;
const gravityEase = gravityFrom(FALL_H);
function updateLayers() {
  driveLayers();
  let squash = 0;
  const pl = L.plate;
  if (pl) {
    // soft reveal: the plate fades in while it rises a little and settles to full size
    const p = pl.p,
      e = easePlate(p);
    pl.obj.position.y = pl.restY - (1 - e) * 0.55;
    pl.obj.scale.setScalar(0.9 + 0.1 * e);
    pl.obj.rotation.set(pl.tilt * 0.05, (1 - e) * -0.25, pl.tilt * -0.035);
    plateFade(pl, gsap.utils.clamp(0, 1, p / 0.7));
    pl.obj.visible = p > 0; // not drawn at all before its entrance
  }
  // the bottom bun's entrance (fall, squash, hop) is played on L.heel, whichever bun is chosen
  const heel = stack.layers[0],
    own = heel && { hop: heel.hop, sq: heel.sq, tilt: heel.tilt };
  if (heel) {
    heel.hop += L.heel.hop;
    heel.sq += L.heel.sq;
    heel.tilt += L.heel.tilt;
  }
  stack.apply(dropCurve);
  if (heel) Object.assign(heel, own);
  for (const l of stack.layers)
    if (l.p > 0.84 && l.p < 1) squash = Math.max(squash, Math.sin(((l.p - 0.84) / 0.16) * Math.PI));
  holder.scale.set(1 + squash * 0.012, 1 - squash * 0.022, 1 + squash * 0.012);
  const plateP = pl ? pl.p : 0,
    sauced = drive.sauce > 0;
  const b = L.heel,
    air = Math.max(0, dropCurve(b.p) + b.hop);
  const near = b.p > 0.002 ? 1 / (1 + air * 0.55) : 0; // the shadow darkens and tightens as the bun comes down
  // the floor shadows sit at the plate's surface height: clear them before the plate starts to show,
  // or they read as a dark disc through the fading plate (the plate has its own shadow underneath)
  const floor = 1 - Math.min(1, plateP / 0.1);
  blob.material.opacity = floor * (sauced ? 1 : near);
  blob.scale.setScalar(sauced ? 1 : 0.6 + 0.4 * near);
  catcher.material.opacity = 0.16 * floor;
  blob.visible = catcher.visible = floor > 0;
}
const t0 = performance.now();
function tick() {
  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;
  updateLayers();
  place((performance.now() - t0) / 1000);
  let sig =
    stage.position.x * 3 +
    stage.position.y * 5 +
    stage.scale.x * 7 +
    turn.rotation.x * 11 +
    turn.rotation.y * 13 +
    holder.scale.y * 17 +
    camera.aspect;
  sig += stack.sig();
  if (L.plate) sig += (L.plate.obj.position.y + L.plate.obj.rotation.x + L.plate.p) * 7;
  const now = performance.now(),
    cards = optionCards();
  spinThumbs(cards, Math.min(0.05, (now - lastTick) / 1000));
  lastTick = now;
  const painted = drawThumbs(cards),
    draw = needsDraw(sig) || painted > 0; // the little pictures were drawn on the burger's canvas: draw it again
  if (draw) renderer.render(scene, camera);
  frameSample(draw && !painted);
}

/* ------------------------------------------------------------------ the options' little pictures: fetched when their section comes near, one by one */
let lastTick = 0,
  near = null,
  queue = [],
  fetching = false;
const chosen = (id) => {
  const b = getBuild();
  return [b.bun, b.main, b.cheese, b.sauces[0], ...b.veggies].includes(id);
};
async function fetchThumbs() {
  if (fetching) return;
  fetching = true;
  while (queue.length && near) {
    const id = queue.shift();
    if (thumbs.has(id)) continue;
    try {
      const t = await loadThumb(id);
      t.want = chosen(id);
      t.on = t.want ? 1 : 0;
    } catch (e) {
      console.error(e);
    }
    await breathe();
  }
  fetching = false;
}
function watchOptions() {
  near?.disconnect();
  near = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        near.unobserve(e.target);
        optionCards()
          .filter((c) => c.pick === e.target)
          .forEach((c) => queue.push(c.id));
      });
      fetchThumbs();
    },
    { rootMargin: '40% 0px 60% 0px' },
  );
  new Set(optionCards().map((c) => c.pick)).forEach((p) => near.observe(p));
  optionCards().forEach((c) => {
    const t = thumbs.get(c.id);
    if (t) {
      t.want = chosen(c.id);
      t.on = t.want ? 1 : 0;
    }
  });
  if (!isTouch)
    optionCards().forEach((c) => {
      if (c.wired) return;
      c.wired = true;
      c.el.addEventListener('pointerenter', () => hover(c.id, 1));
      c.el.addEventListener('pointerleave', () => hover(c.id, 0));
    });
}
const onMove = (e) => {
  mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
  mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
};

/* ------------------------------------------------------------------ the bounce on the plate (plays once) */
function bounce(power = 1) {
  const tl = gsap.timeline().add(stack.bounce(power), 0); // higher layers jump higher -> they never overlap
  const land = 0.26 + 0.26 * 0.92;
  tl.fromTo(L.plate, { tilt: 0 }, { tilt: power, duration: 0.06, ease: 'power1.out' }, land).to(
    L.plate,
    { tilt: 0, duration: 0.9, ease: 'elastic.out(1, 0.3)' },
    land + 0.06,
  );
  return tl;
}
let bounceTl = null;
function playBounce(power = 1) {
  if (REDUCED) return;
  bounceTl?.kill();
  bounceTl = gsap
    .timeline()
    .add(bounce(power))
    .add(bounce(power * 0.45), '+=0.05'); // hop + small after-bounce
}

/* ------------------------------------------------------------------ page lifecycle */
let ctx = null,
  lenisRef = null,
  active = 0,
  cleanup = [];
const words = (i) => {
  // the counter, top right: section number + what is being stacked
  const b = getBuild(),
    sauce = KIT[b.sauces[0]];
  return [
    ['01', `${KIT[b.bun].short} base`],
    ['02', sauce ? sauce.short : 'No sauce'],
    ['03', b.main === 'beef' ? 'Seared patty' : KIT[b.main].short],
    ['04', 'Garden layer'],
    ['05', KIT[b.bun].tagTop[1]],
    ['06', 'Built to bite'],
  ][i];
};
const DROPS = [null, 'sauce', 'main', 'veg', 'crown']; // which group each section drops; the last one brings the plate

export async function init(container, { first = false, lenis, setLoad, textDone = false } = {}) {
  lenisRef = lenis;
  mountPicks(container); // before the layout is measured: phones show them in the text
  if (!scene) {
    await breathe();
    await setupScene();
    await breathe();
  }
  showCanvas(true);
  await loadModel(setLoad);
  if (!container.isConnected) return {}; // the visitor left while the model was loading
  footerEl = container.querySelector('#bite')?.nextElementSibling || container.querySelector('#footer'); // first block after the last section
  const secs = [...container.querySelectorAll('.sec')];
  active = 0;
  if (stack.layers.length) await stack.set(getBuild(), { animate: false }); // it may have changed on another page
  if (!container.isConnected) return {};
  Object.assign(L.heel, { p: 0, hop: 0, sq: 0, tilt: 0 });
  Object.assign(L.plate, { p: 0, tilt: 0 });
  Object.assign(drive, { sauce: 0, main: 0, veg: 0, crown: 0 });
  stack.layers.forEach((l) => Object.assign(l, { p: 0, hop: 0, sq: 0, tilt: 0 }));
  STATES = fitStates(secs);
  Object.assign(view, STATES[0]);

  let heroTl;
  ctx = gsap.context(() => {
    // build-on-scroll: each section moves the burger and drops its layers
    const st = states();
    secs.forEach((sec, i) => {
      if (i === 0) return;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: sec,
          start: 'top 92%',
          end: 'top 12%',
          scrub: REDUCED ? true : 0.9,
          invalidateOnRefresh: true,
        },
      });
      // function-based values: re-read on every ScrollTrigger refresh (resize)
      const vals = (k) => Object.fromEntries(Object.keys(st[k]).map((key) => [key, () => STATES[k][key]]));
      tl.fromTo(view, vals(i - 1), { ...vals(i), duration: 1, ease: 'power1.inOut', immediateRender: false }, 0);
      if (DROPS[i]) tl.fromTo(drive, { [DROPS[i]]: 0 }, { [DROPS[i]]: 1, duration: 1, immediateRender: false }, 0);
      else tl.fromTo(L.plate, { p: 0 }, { p: 1, duration: 0.85, immediateRender: false }, 0.15);
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (s) => s.isActive && setActive(i, secs),
      });
    });
    ScrollTrigger.create({
      trigger: secs[0],
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (s) => s.isActive && setActive(0, secs),
    });

    // the plate has landed -> every layer bounces once
    ScrollTrigger.create({ trigger: '#bite', start: 'top 10%', onEnter: () => playBounce(1) });

    // chalk sketches draw themselves in the sauce section
    gsap.fromTo(
      container.querySelectorAll('.chalk .draw'),
      { drawSVG: '0%' },
      {
        drawSVG: '100%',
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: { trigger: '#sauce', start: 'top 70%', end: 'top 0%', scrub: 1 },
      },
    );
    gsap.from(container.querySelectorAll('.chalk-labels text'), {
      opacity: 0,
      y: 10,
      stagger: 0.15,
      scrollTrigger: { trigger: '#sauce', start: 'top 30%', toggleActions: 'play none none reverse' },
    });

    // word-by-word text: hero plays with the intro, the rest on scroll (already running if the page started light)
    if (!textDone) {
      heroTl = textTimeline(secs[0]);
      scrollText(container, { skip: [secs[0]] });
      gsap.set(container.querySelectorAll('.counter, .pager'), { autoAlpha: 0, y: 12 });
    }
  }, container);

  // UI events
  const go = (i) => goTo(i, secs);
  const dots = [...container.querySelectorAll('.pager-dot')];
  dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.go)));
  const onKey = (e) => {
    if (e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      go(active + 1);
    }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      go(active - 1);
    }
  };
  addEventListener('keydown', onKey);
  const onTap = (e) => {
    if (e.target.closest('a,button')) return;
    playBounce(1.1);
    const hint = container.querySelector('.tap-hint'); // touch hint has done its job
    if (hint && hint.style.opacity !== '0') gsap.to(hint, { scale: 0, opacity: 0, duration: 0.4, ease: 'back.in(2)' });
  };
  container.querySelector('#bite').addEventListener('pointerdown', onTap);
  if (!isTouch) addEventListener('pointermove', onMove);
  let wasPortrait = isPortrait();
  let lastW = innerWidth;
  const onResize = () => {
    if (isPortrait() !== wasPortrait) return location.reload();
    if (Math.abs(innerWidth - lastW) > 40) {
      lastW = innerWidth;
      STATES = fitStates(secs);
      ScrollTrigger.refresh();
    }
  };
  addEventListener('resize', onResize);
  // the visitor changes an ingredient: the burger opens, swaps it and closes again, right where it is
  let refit = 0;
  const onBuild = (e) => {
    new Set(optionCards().map((c) => c.id)).forEach((id) => {
      const t = thumbs.get(id);
      if (t && t.want !== chosen(id)) {
        t.want = chosen(id);
        choose(id, t.want);
      }
    });
    const label = container.querySelector('.js-count-label');
    if (label) label.textContent = words(active)[1];
    stack
      .set(e.detail.build)
      .then((done) => {
        if (!done || !container.isConnected) return;
        STATES = fitStates(secs);
        clearTimeout(refit);
        refit = setTimeout(() => ScrollTrigger.refresh(), 900); // the other sections re-read their burger size
        gsap.to(view, {
          bh: STATES[active].bh,
          fy: STATES[active].fy,
          duration: 0.7,
          ease: 'power2.inOut',
          overwrite: 'auto',
        });
      })
      .catch((err) => console.error(err));
  };
  document.addEventListener('build:change', onBuild);
  document.addEventListener('picks:new', watchOptions);
  watchOptions();
  cleanup = [
    () => {
      document.removeEventListener('picks:new', watchOptions);
      near?.disconnect();
      near = null;
      queue = [];
    },
    () => {
      document.removeEventListener('build:change', onBuild);
      clearTimeout(refit);
    },
    () => removeEventListener('keydown', onKey),
    () => removeEventListener('pointermove', onMove),
    () => removeEventListener('resize', onResize),
  ];

  gsap.ticker.add(tick);
  ScrollTrigger.refresh();
  setActive(0, secs, true);

  // entrance: the bottom bun falls in under gravity, squashes on the floor, hops once and settles,
  // while the camera eases round. Only L.heel and `fx` are animated here, so scrolling at any moment
  // takes over smoothly from wherever the bun is: it is one bun from the fall to the finished burger.
  // (first visit: the hero text is already playing, the bun falls as soon as the 3D is ready)
  const bun = L.heel;
  Object.assign(fx, { s: 1, spin: 0 });
  const intro = gsap.timeline({ paused: true });
  if (!textDone) intro.add(heroTl.play(), 0);
  intro.fromTo(
    fx,
    { s: 0.88, spin: -1.1 },
    { s: 1, spin: 0, duration: 2.2, ease: 'expo.out', immediateRender: true },
    0,
  );
  if (REDUCED) intro.set(bun, { p: 1 }, 0);
  else {
    const T = textDone ? 0.05 : first ? 0.35 : 0.1;
    const D = T + FALL_T; // moment of impact
    intro
      .fromTo(bun, { p: 0 }, { p: 0.86, duration: FALL_T, ease: gravityEase, immediateRender: true }, T)
      .set(bun, { p: 1 }, D)
      .to(bun, { sq: 0.7, duration: 0.07, ease: 'power2.out' }, D) // impact
      .to(bun, { hop: 0.42, sq: -0.25, tilt: 0.6, duration: 0.26, ease: 'power2.out' }, D + 0.07) // rebound
      .to(bun, { hop: 0, sq: 0, tilt: 0, duration: 0.24, ease: 'power2.in' }, D + 0.33)
      .to(bun, { sq: 0.32, duration: 0.06, ease: 'power2.out' }, D + 0.57) // second, softer contact
      .to(bun, { sq: 0, duration: 0.8, ease: 'elastic.out(1, 0.35)' }, D + 0.63);
  }
  if (!textDone)
    intro.to(
      container.querySelectorAll('.counter, .pager'),
      { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.8, ease: 'power3.out' },
      0.6,
    );
  return { intro }; // wrapped: a bare GSAP timeline is awaitable and would block the transition
}

export function destroy() {
  ctx?.revert();
  ctx = null;
  bounceTl?.kill();
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  footerEl = null;
  unmountPicks();
  showCanvas(false);
}

/* ------------------------------------------------------------------ UI state */
function setActive(i, secs, force) {
  if (i === active && !force) return;
  const dir = i >= active ? 1 : -1;
  active = i;
  const dark = secs[i].dataset.theme === 'dark';
  document.documentElement.style.setProperty('--ui-fg', dark ? '#f4efe7' : '#151312');
  document.querySelectorAll('.pager-dot').forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
  if (!force)
    gsap.to('.counter', {
      autoAlpha: i === 5 && (isPortrait() || isShort() || innerWidth < 1100) ? 0 : 1,
      duration: 0.4,
      overwrite: 'auto',
    });
  const word = document.querySelector('.js-count-word'),
    label = document.querySelector('.js-count-label');
  if (!word) return;
  if (force) {
    [word.textContent, label.textContent] = words(i);
    return;
  }
  gsap
    .timeline()
    .to(word, { yPercent: -110 * dir, duration: 0.35, ease: 'power3.in' })
    .add(() => {
      [word.textContent, label.textContent] = words(i);
    })
    .fromTo(word, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.6, ease: 'expo.out' });
}
function goTo(i, secs) {
  i = Math.max(0, Math.min(secs.length - 1, i));
  lenisRef
    ? lenisRef.scrollTo(secs[i].offsetTop, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
    : scrollTo({ top: secs[i].offsetTop, behavior: 'smooth' });
}

export const debug = {
  L,
  view,
  drive,
  get stack() {
    return stack;
  },
  get stage() {
    return stage;
  },
  get camera() {
    return camera;
  },
  get renderer() {
    return renderer;
  },
  get gl() {
    return { renderer, scene, camera };
  },
  playBounce,
  THREE,
};
