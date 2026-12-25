/* The kitchen pass on the menu page ("Layer by layer"): each burger on the menu is built live, bottom to top, on a plate.
   The order ticket beside it ticks a line off when that layer's last piece has landed, gets its "Ready!" stamp, and a
   few seconds later the next ticket goes up. Everything uses the same loose 3D pieces as the builder.
   Loaded by menu.js only when the section comes near, and it draws only while the section is on screen.          */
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
  plateDone,
  studioLights,
  showCanvas,
  halfH,
  LITE,
  perf,
  frameSample,
  needsDraw,
} from '@/engine/three/gl';
import { BurgerStack, preloadBuild } from '@/engine/three/stack3d';
import { KIT, BASES, layersOf } from '@/data/kit';
import { money } from '@/data/menu';
import { getDiet } from '@/state/diet';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isStack = () => matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5)').matches;
const ORDER = { nonveg: ['classic', 'double', 'fire', 'garden'], veg: ['garden', 'paneer', 'aloo', 'forest'] },
  REST = 4.6; // four tickets for each side; seconds a finished burger stays
const PLATE = 0.82,
  PLATE_R = 2.4 * PLATE;

let scene,
  camera,
  key,
  wrap,
  turn,
  holder,
  plate,
  stack,
  els = null,
  off = [],
  cur = 0,
  seen = false,
  done = false,
  next = null,
  spin = 0,
  plateP = 0,
  entry = 0,
  s = 1,
  last = 0;
const right = new THREE.Vector3(),
  up = new THREE.Vector3(),
  fwd = new THREE.Vector3(),
  LEAN = new THREE.Quaternion(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3();

async function setup() {
  const gl = getGL();
  if (!scene) {
    scene = new THREE.Scene();
    scene.environment = gl.env;
    scene.environmentIntensity = 0.58;
    camera = makeCamera();
    key = studioLights(scene, { shadow: LITE ? 1024 : 2048 });
    key.shadow.radius = 5;
    wrap = new THREE.Group();
    turn = new THREE.Group();
    holder = new THREE.Group();
    scene.add(wrap);
    wrap.add(turn);
    turn.add(holder);
  }
  if (!plate) {
    const gltf = await loadGLB(LITE ? 'models/classic-mobile.glb' : 'models/classic.glb');
    plate = gltf.scene.getObjectByName('layer_plate').clone(true);
    finishAll(gl.renderer, plate);
    premiumPlate(plate, true);
    plate.traverse((o) => {
      if (o.name === 'plate_shadow') o.scale.setScalar(0.9);
    });
    holder.add(plate);
  }
  await plateDone();
}

function place(dt) {
  const r = els.stage.getBoundingClientRect(),
    h = halfH(),
    wpp = (2 * h) / vh(),
    st = isStack();
  camera.matrixWorld.extractBasis(right, up, fwd);
  const tall = 2.35 * 0.93,
    below = PLATE_R * 0.47;
  s = Math.min((r.height * (st ? 0.8 : 0.56) * wpp) / (tall + below), (r.width * 0.9 * wpp) / (PLATE_R * 2), 1.5);
  const cx = r.left + r.width / 2,
    cy = r.top + r.height * (st ? 0.56 : 0.55);
  wrap.position
    .copy(right)
    .multiplyScalar(((cx / vw()) * 2 - 1) * h * camera.aspect)
    .addScaledVector(up, (1 - (cy / vh()) * 2) * h);
  LEAN.setFromUnitVectors(
    A.copy(camera.position).negate().normalize(),
    B.copy(wrap.position).sub(camera.position).normalize(),
  );
  wrap.quaternion.copy(LEAN);
  wrap.scale.setScalar(s);
  if (!REDUCED && !perf.low) spin += dt * 0.16;
  turn.rotation.set(0.2, spin, 0);
  holder.position.y = -(tall - below) / 2;
  plate.visible = plateP > 0.01;
  plate.scale.setScalar(PLATE * (0.6 + 0.4 * plateP));
  plate.position.y = -0.03 - (1 - plateP) * 1.4;
  plate.rotation.y = (1 - plateP) * -1.6;
  // pieces start just above the section's own edge (or the screen's, when that is lower): everything they do is seen inside it
  entry = ((cy - Math.max(0, els.section.getBoundingClientRect().top) + 60) * wpp) / Math.max(0.05, s);
  key.target.position.copy(wrap.position);
  key.position.copy(wrap.position).add(A.set(-6, 9, 2));
  const q = 2.9 * s + 0.3;
  if (Math.abs(key.shadow.camera.right - q) > 0.02) {
    Object.assign(key.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 30 });
    key.shadow.camera.updateProjectionMatrix();
  }
}
let blank = true;
/** The 3D canvas lies over the whole page, so `overflow: hidden` on the section cannot reach it. This is the same thing for the canvas:
    nothing is drawn outside the section's box. Its text and buttons are not touched. */
function paint(b) {
  const { renderer } = getGL(),
    top = Math.max(0, b.top),
    bottom = Math.min(vh(), b.bottom);
  renderer.setScissorTest(false);
  renderer.clear();
  if (bottom - top < 1) return;
  renderer.setScissor(0, vh() - bottom, vw(), bottom - top);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
}
function tick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const b = els.section.getBoundingClientRect(),
    on = b.bottom > 0 && b.top < vh();
  if (!on) {
    if (!blank) {
      getGL().renderer.clear();
      blank = true;
    }
    frameSample(false);
    return;
  }
  place(dt);
  stack.apply();
  const draw = needsDraw(b.top * 0.37 + b.left + camera.aspect + spin * 13 + plateP * 7 + stack.sig());
  if (draw || blank) {
    paint(b);
    blank = false;
  }
  frameSample(draw);
}

/* ------------------------------------------------------------------ the ticket */
const lineOf = (l) => {
  const k = KIT[l.id];
  return l.key.startsWith('heel') ? `${k.short} heel` : l.key.startsWith('crown') ? `${k.short} crown` : k.short;
};
const CHECK = `<span class="js-check grid size-[18px] place-items-center rounded-[4px] border-2 border-ink/70">${icon('check', 'js-tick size-[17px] text-ketchup [clip-path:inset(0_100%_0_0)]')}</span>`;
function write(id, i) {
  const b = BASES[id],
    rows = layersOf(b);
  els.no.textContent = String(i + 1).padStart(2, '0');
  els.name.textContent = b.name;
  els.kcal.textContent = `${b.kcal} kcal`;
  els.price.textContent = money(b.price);
  els.make.href = `/customize?burger=${id}`;
  els.lines.innerHTML = rows
    .map(
      (l, k) =>
        `<li class="js-line flex items-center gap-2.5 py-[5px]" data-key="${l.key}"><span class="w-5 opacity-60">${String(k + 1).padStart(2, '0')}</span><span class="flex-1 truncate">${lineOf(l)}</span>${CHECK}</li>`,
    )
    .join('');
  gsap.set(els.lines.children, { opacity: 0.5 });
  gsap.set(els.stamp, { autoAlpha: 0 });
}
function tickOff(l) {
  const row = els?.lines.querySelector(`[data-key="${l.key}"]`);
  if (!row) return;
  gsap.to(row, { opacity: 1, duration: 0.2 });
  gsap.to(row.querySelector('.js-tick'), { clipPath: 'inset(0 0% 0 0)', duration: 0.3, ease: 'power2.out' });
  gsap.fromTo(row, { x: -5 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.4)' });
  if (l.i === stack.layers.length - 1) finished();
}
function finished() {
  done = true;
  gsap
    .timeline()
    .fromTo(
      els.stamp,
      { autoAlpha: 0, scale: 2.4, rotation: 10 },
      { autoAlpha: 1, scale: 1, rotation: -12, duration: 0.28, ease: 'power3.in' },
      0.25,
    )
    .fromTo(els.paper, { y: 0 }, { y: 5, duration: 0.06, yoyo: true, repeat: 1 }, 0.53);
  if (!REDUCED) {
    next?.kill();
    next = gsap.delayedCall(REST, () => {
      if (seen) go(1);
      else next = null;
    });
  }
}
let busy = false,
  side = 'nonveg';
async function show(i, first) {
  if (busy) return;
  busy = true;
  next?.kill();
  next = null;
  done = false;
  const orders = ORDER[(side = getDiet())];
  cur = (i + orders.length) % orders.length;
  const id = orders[cur];
  try {
    const ready = preloadBuild(BASES[id]);
    if (REDUCED) {
      await ready;
      write(id, cur);
      plateP = 1;
      await stack.set(BASES[id], { animate: false });
      els?.lines.querySelectorAll('.js-tick').forEach((t) => {
        t.style.clipPath = 'none';
      });
      gsap.set(els.lines.children, { opacity: 1 });
      return;
    }
    if (!first) {
      stack.clear();
      await Promise.all([
        ready,
        gsap
          .timeline()
          .to(els.stamp, { autoAlpha: 0, duration: 0.15 })
          .to(els.paper, { y: -40, rotation: -5, autoAlpha: 0, duration: 0.34, ease: 'power3.in' }, 0)
          .then(),
      ]);
    } else await ready;
    if (!els) return;
    write(id, cur);
    gsap.fromTo(
      els.paper,
      { y: 70, rotation: 7, autoAlpha: 0 },
      { y: 0, rotation: 1.6, autoAlpha: 1, duration: 0.8, ease: 'back.out(1.5)' },
    );
    if (first)
      gsap.to(
        { v: 0 },
        {
          v: 1,
          duration: 0.8,
          ease: 'back.out(1.4)',
          onUpdate() {
            plateP = this.targets()[0].v;
          },
        },
      );
    await new Promise((r) => setTimeout(r, first ? 550 : 250));
    if (els) await stack.set(BASES[id], { from: true });
  } catch (e) {
    console.error(e);
  } finally {
    busy = false;
    if (els && side !== getDiet()) show(0);
  }
}
const go = (d) => show(cur + d);
/** the header's switch: this side's first ticket goes up */
export const restart = () => {
  if (els && stack?.layers.length) show(0);
};

/* ------------------------------------------------------------------ lifecycle */
export async function start(section) {
  const q = (x) => section.querySelector(x);
  await setup();
  if (!section.isConnected) return;
  els = {
    section,
    stage: q('.js-pass-stage'),
    paper: q('.js-ticket-paper'),
    no: q('.js-no'),
    name: q('.js-name'),
    lines: q('.js-lines'),
    kcal: q('.js-kc'),
    price: q('.js-pr'),
    make: q('.js-make'),
    stamp: q('.js-stamp'),
  };
  stack = new BurgerStack(holder, { scene, camera, pace: 0.9, air: (y) => entry + 1 - y, onLand: tickOff });
  camera.aspect = vw() / vh();
  camera.updateProjectionMatrix();
  plateP = 0;
  spin = -0.5;
  cur = 0;
  blank = true;
  busy = false;
  const on = (t, e, f) => {
    t.addEventListener(e, f);
    off.push(() => t.removeEventListener(e, f));
  };
  on(window, 'resize', () => {
    camera.aspect = vw() / vh();
    camera.updateProjectionMatrix();
  });
  on(q('.js-next'), 'click', () => go(1));
  on(q('.js-prev'), 'click', () => go(-1));
  on(els.stage, 'click', () => {
    if (!stack.moving) stack.bounce(1);
  });
  let begun = false;
  const io = new IntersectionObserver(
    (es) => {
      seen = es[es.length - 1].isIntersecting; // a busy browser reports several at once, oldest first
      if (seen && !begun) {
        begun = true;
        show(0, true);
      } else if (seen && done && !next && !REDUCED) next = gsap.delayedCall(1.2, () => go(1));
    },
    { threshold: isStack() ? 0.3 : 0.4 },
  );
  io.observe(isStack() ? els.stage : section);
  off.push(() => io.disconnect());
  showCanvas(true);
  last = performance.now();
  gsap.ticker.add(tick);
}
export function stop() {
  gsap.ticker.remove(tick);
  next?.kill();
  next = null;
  off.forEach((f) => f());
  off = [];
  if (stack) {
    stack.kill();
    stack.layers.concat(stack.leaving).forEach((l) => holder.remove(l.obj));
    stack = null;
  }
  els = null;
  seen = false;
  showCanvas(false);
}
export const debug = {
  get stack() {
    return stack;
  },
  get cur() {
    return cur;
  },
  go,
  get state() {
    return {
      busy,
      seen,
      done,
      begun: !!stack && stack.layers.length,
      visible: els && els.section.getBoundingClientRect().top,
    };
  },
};
