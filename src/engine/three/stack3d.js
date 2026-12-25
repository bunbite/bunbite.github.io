/* The 3D stack: shows any burger build as separate ingredient models and animates only what changed.

     const stack = new BurgerStack(holder, { scene, camera, air: () => 6 });
     await stack.set(getBuild(), { animate: false });     // build it
     await stack.set(getBuild());                          // later: swap, add, remove with animation
     stack.apply();                                        // every frame (it also runs the physics)

   An ingredient is made of loose PIECES (leaves, slices, rings, blocks: see blender/pieces.py). When it is added the
   burger opens like a lid and every piece falls on its own: slices tumble, hit on an edge, hop and rock flat; leaves
   flutter down; the crisp shallots rain. Then the lid drops shut and the whole burger takes the hit.
   Pieces of one shape share one mesh (InstancedMesh), so 150 shallots are 7 draw calls.
   The bottom bun is the exception: everything rests on it, so it never comes from above. When it is changed the whole burger lifts, the
   old bun slides out sideways and the new one slides in underneath (gone.side, fall.side).
   Parts are loaded once, on demand, and shared between the burger, the double stack and the little previews.     */
import * as THREE from 'three';
import { getGL, loadGLB, finish, prepare, LITE } from '@/engine/three/gl';
import { layersOf, KIT } from '@/data/kit';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const url = (file) => `models/${file}${LITE ? '-mobile' : ''}.glb`;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const V3 = THREE.Vector3,
  UP = new V3(0, 1, 0);

/* ------------------------------------------------------------------ parts (cached) */
const masters = new Map();
function master([file, node, seat, look]) {
  const key = `${file}|${node}`;
  if (!masters.has(key))
    masters.set(
      key,
      (async () => {
        const gltf = await loadGLB(url(file)),
          { renderer } = getGL();
        const src = gltf.scene.getObjectByName(node);
        if (!src) throw new Error(`${file}: no "${node}"`);
        const own = src.clone(true),
          texs = new Set(),
          loose = own.children.filter((c) => /^p\d+$/.test(c.name) && c.isMesh);
        const dress = (o) => {
          finish(renderer, o, look);
          for (const k of ['map', 'normalMap', 'roughnessMap']) if (o.material[k]) texs.add(o.material[k]);
        };
        let out;
        if (loose.length) {
          dress(loose[0]);
          const shapes = new Map(); // one shape -> every place it is used
          loose.forEach((m, i) => {
            if (!shapes.has(m.geometry)) {
              m.geometry.computeBoundingBox();
              const s = m.geometry.boundingBox.getSize(new V3());
              shapes.set(m.geometry, { geo: m.geometry, r: Math.max(s.x, s.z) / 2, at: [] });
            }
            shapes.get(m.geometry).at.push({ i, pos: m.position.clone(), quat: m.quaternion.clone(), s: m.scale.x });
          });
          out = { shapes: [...shapes.values()], mat: loose[0].material, n: loose.length };
        } else {
          own.traverse((o) => o.isMesh && dress(o));
          own.position.y -= seat;
          const g = new THREE.Group();
          g.add(own);
          out = { solid: g };
        }
        // hand the textures to the GPU one by one, not all inside the frame that first shows them
        for (const t of texs) {
          await new Promise((r) => setTimeout(r, 0));
          renderer.initTexture?.(t);
        }
        return out;
      })().catch((e) => {
        masters.delete(key);
        throw e;
      }),
    );
  return masters.get(key);
}

/* repeatable randomness: the same piece always falls the same way */
const rand = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const M4 = new THREE.Matrix4(),
  P = new V3(),
  S = new V3(),
  AX = new V3(),
  QA = new THREE.Quaternion(),
  QB = new THREE.Quaternion(),
  QC = new THREE.Quaternion();

/** the loose pieces of one ingredient: a group of instanced meshes and where every piece belongs */
class Pieces {
  constructor(m) {
    this.group = new THREE.Group();
    this.meshes = [];
    this.list = [];
    for (const sh of m.shapes) {
      const im = new THREE.InstancedMesh(sh.geo, m.mat, sh.at.length);
      im.frustumCulled = false;
      im.castShadow = im.receiveShadow = true;
      this.group.add(im);
      this.meshes.push(im);
      sh.at.forEach((a, j) =>
        this.list.push({
          im,
          j,
          k: a.i,
          pos: a.pos,
          quat: a.quat,
          s: a.s,
          r: sh.r * a.s,
          now: { pos: a.pos.clone(), quat: a.quat.clone(), s: a.s },
          a: rand(a.i, 1) * 6.283,
          b: rand(a.i, 2),
          c: rand(a.i, 3),
          d: rand(a.i, 4),
        }),
      );
    }
    this.list.sort((a, b) => a.k - b.k);
    this.rest();
  }
  put(p, pos, quat, s) {
    p.now.pos.copy(pos);
    p.now.quat.copy(quat);
    p.now.s = s;
    p.im.setMatrixAt(p.j, M4.compose(pos, quat, S.setScalar(Math.max(s, 1e-4))));
  }
  flush() {
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
  rest() {
    for (const p of this.list) this.put(p, p.pos, p.quat, p.s);
    this.flush();
    this.still = true;
  }
}
/** a fresh copy of one ingredient, standing on y = 0. Loose ingredients carry their Pieces in userData.pieces */
export const partNode = async (model) => {
  const m = await master(model);
  if (m.solid) return m.solid.clone(true);
  const p = new Pieces(m);
  p.group.userData.pieces = p;
  return p.group;
};
/** fetch parts ahead of time (hovering a card, the next tab) */
export const preload = (models) => Promise.all(models.map((m) => master(m).catch(() => null)));
export const preloadBuild = (b) => preload(layersOf(b).map((l) => l.model));

/* ------------------------------------------------------------------ how things fall
   T: seconds to fall about 5 units. gap: seconds between two pieces. hop: height of the first bounce.
   mass: how hard the burger feels it. leaf: flutters instead of tumbling                                       */
const FALL = {
  slice: { T: 0.62, gap: 0.13, hop: 0.15, mass: 0.34, tumble: 3.6 },
  ring: { T: 0.6, gap: 0.085, hop: 0.17, mass: 0.12, tumble: 4.6 },
  small: { T: 0.58, gap: 0.055, hop: 0.2, mass: 0.1, tumble: 5.4 },
  crisp: { T: 0.56, gap: 0.0075, hop: 0.16, mass: 0.018, tumble: 7 },
  leaf: { T: 0.96, gap: 0.06, hop: 0, mass: 0.05, tumble: 0, leaf: true },
  block: { T: 0.55, gap: 0.15, hop: 0.09, mass: 0.7, tumble: 1.1 },
  solid: { T: 0.55, gap: 0, hop: 0.1, mass: 1.15, tumble: 0.5 },
  sheet: { T: 0.74, gap: 0, hop: 0, mass: 0.3, tumble: 0, leaf: true },
};
const KIND = {
  lettuce: 'leaf',
  rocket: 'leaf',
  tomato: 'slice',
  pickles: 'slice',
  mushroom: 'slice',
  avocado: 'slice',
  pepper: 'slice',
  onion: 'ring',
  jalapeno: 'small',
  shallots: 'crisp',
  paneer: 'block',
  halloumi: 'block',
  cheddar: 'sheet',
  jack: 'sheet',
};
const kindOf = (id) => KIND[id] || 'solid';

/* where a falling thing is. f: 0 (top) .. 1 (touches down); tau: seconds since it touched down; H: drop height.
   Writes into OUT. e = { a, b, c, d } its own random numbers, r its half size                                   */
const OUT = { x: 0, y: 0, z: 0, ang: 0, ax: 0, yaw: 0, flat: 1 };
function fallAt(K, e, r, f, tau, H, height) {
  const o = OUT;
  o.flat = 1;
  const side = e.a + 1.7;
  if (K.leaf) {
    const u = 1 - f,
      w = 6.283 * (1.15 + e.b * 0.5) * u + e.c * 6.283,
      sway = 0.4 * Math.min(1, u * 2.2);
    if (tau <= 0) {
      o.y = height ?? H * (1 - Math.pow(f, 1.14));
      o.ang = 0.62 * Math.cos(w) * Math.min(1, u * 3 + 0.28) + 0.16 * f;
      o.yaw = (e.d - 0.5) * 3.4 * u;
      o.x = Math.cos(side) * Math.sin(w) * sway;
      o.z = Math.sin(side) * Math.sin(w) * sway;
    } else {
      const q = Math.exp(-6.5 * tau);
      o.y = 0;
      o.ang = (0.62 * Math.cos(e.c * 6.283) * 0.28 + 0.16) * q * Math.cos(11 * tau);
      o.yaw = 0;
      o.x = o.z = 0;
      o.flat = 1 + 0.5 * q * Math.sin(16 * tau) * Math.min(1, tau * 20);
    }
    o.ax = e.a;
    o.y += Math.abs(Math.sin(o.ang)) * r * 0.55 * Math.min(1, f * f * f);
    return o;
  }
  // it lands on one edge (lean), hops, and rocks until it lies flat
  const lean = (0.2 + 0.3 * e.b) * (K.tumble > 1 ? 1 : 0.3),
    dir = e.c > 0.5 ? 1 : -1,
    slide = 0.05 + 0.12 * e.d;
  if (tau <= 0) {
    const u = 1 - f;
    o.y = height ?? H * (1 - f * f);
    o.ang = dir * (lean + K.tumble * (0.65 + 0.7 * e.d) * u);
    o.yaw = (e.b - 0.5) * 2.6 * u * Math.min(1, K.tumble);
    o.x = Math.cos(side) * (slide + 0.34 * u * e.c);
    o.z = Math.sin(side) * (slide + 0.34 * u * e.c);
  } else {
    const t1 = 0.13 + 0.42 * Math.sqrt(K.hop) * (0.7 + 0.6 * e.d),
      h1 = K.hop * (0.5 + e.d);
    let hop = 0;
    if (tau < t1) {
      const x = tau / t1;
      hop = h1 * 4 * x * (1 - x);
    } else if (tau < t1 * 1.55) {
      const x = (tau - t1) / (t1 * 0.55);
      hop = h1 * 0.22 * 4 * x * (1 - x);
    }
    o.y = hop;
    o.ang = dir * lean * Math.exp(-7.5 * tau) * Math.cos(17 * tau);
    o.yaw = (e.b - 0.5) * 0.24 * Math.exp(-6 * tau) * Math.min(1, tau * 12);
    const q = slide * Math.exp(-9 * tau);
    o.x = Math.cos(side) * q;
    o.z = Math.sin(side) * q;
  }
  o.ax = e.a;
  o.y += Math.abs(Math.sin(o.ang)) * r * 0.8 * (tau > 0 ? 1 : f * f * f * f);
  return o;
}
const SETTLED = 0.8; // seconds after touch-down when a piece is exactly where it belongs

/* ------------------------------------------------------------------ the stack */
const CROWN_H = 0.86;
const LID = { up: 0.62, back: 0.85, angle: 0.66, bun: 0.9 }; // bun: how high the burger lifts while its bottom bun is changed
const SLIDE = { out: 0.5, in: 0.8, over: 0.26 }; // the bottom bun: seconds out, seconds in, height at which it passes over the plate's rim
let dropGeo = null;
const dropMats = new Map();

export class BurgerStack {
  /* air(y): how far a piece falls. pace: fixed speed for a whole build. onLand(layer): the last piece of a layer has touched down */
  /* side(): how far to the viewer's right the bottom bun starts, out of sight */
  constructor(holder, { scene, camera, air, side, lid, pace = 0, onLand = null } = {}) {
    Object.assign(this, {
      pace,
      onLand,
      holder,
      scene,
      camera,
      air: air || (() => 5.5),
      side: side || (() => 5),
      lidCfg: { ...LID, ...lid },
      layers: [],
      leaving: [],
      spread: 0,
      token: 0,
      plan: layersOf,
      h: 2.05,
      target: 2.05,
      busy: 0,
      time: 0,
      last: performance.now(),
      jolt: 0,
      jv: 0,
      rev: 0,
      back: new V3(0, 0, -1),
      right: new V3(1, 0, 0),
    });
  }
  /** total height of the finished burger, eased while it changes */
  get height() {
    return this.h;
  }

  async set(build, { animate = true, from = null } = {}) {
    const want = layersOf(build),
      token = ++this.token;
    this.busy++;
    try {
      const have = new Map(this.layers.map((l) => [l.key, l]));
      const objs = await Promise.all(want.map((w) => (have.has(w.key) ? null : partNode(w.model))));
      if (token !== this.token) return false; // a newer choice was made while this one loaded
      const fresh = objs.filter(Boolean);
      if (fresh.length && this.camera) {
        const g = new THREE.Group();
        fresh.forEach((o) => g.add(o));
        await prepare(g, this.camera, this.scene);
      }
      if (token !== this.token) return false;
      this.#change(want, objs, animate && !REDUCED, from);
      return true;
    } finally {
      this.busy--;
    }
  }
  kill() {
    this.token++;
    gsap.killTweensOf(this);
  }
  /** everything flies off; the next set(build, { from: true }) starts on an empty plate */
  clear() {
    this.token++;
    this.layers.forEach((l, i) => {
      if (l.fall) {
        l.fall = null;
        if (l.drops) {
          this.holder.remove(l.drops);
          l.drops = null;
        }
      }
      l.gone = { at: null, wait: this.time - i * 0.04 };
      this.leaving.push(l);
    });
    this.layers = [];
  }

  #change(want, objs, animate, from) {
    const old = this.layers,
      had = new Map(old.map((l) => [l.key, l]));
    let seed = 0.7;
    this.layers = want.map((w, i) => {
      seed = -seed * 1.13;
      const wob = Math.sign(seed) * (0.6 + (Math.abs(seed) % 0.4)),
        k = had.get(w.key);
      if (k) return Object.assign(k, { rest: w.y, h: w.h, group: w.group, i, wob });
      const obj = objs[i],
        pieces = obj.userData.pieces || null,
        sauce = KIT[w.id].cat === 'sauce';
      const l = {
        key: w.key,
        id: w.id,
        group: w.group,
        obj,
        pieces,
        sauce,
        kind: FALL[w.key.startsWith('heel') ? 'solid' : kindOf(w.id)],
        rest: w.y,
        y: w.y,
        h: w.h,
        i,
        wob,
        e: { a: rand(i + w.id.length, 5) * 6.283, b: rand(i, 6), c: rand(i, 7), d: rand(i + 3, 8) },
        p: 1,
        hop: 0,
        sq: 0,
        tilt: 0,
        lid: 0,
        lv: 0,
        hy: 0,
        fall: null,
        gone: null,
      };
      this.holder.add(obj);
      return l;
    });
    const wanted = new Set(want.map((w) => w.key)),
      gone = old.filter((l) => !wanted.has(l.key)),
      fresh = this.layers.filter((l) => !had.has(l.key));
    this.target = want.height + CROWN_H;
    gsap.killTweensOf(this, 'h');
    if (!animate || (!from && !old.some((l) => l.p > 0.002 && l.obj.visible))) {
      gone.forEach((l) => this.#drop(l));
      this.settle();
      this.h = this.target;
      return;
    }
    gsap.to(this, { h: this.target, duration: 0.8, ease: 'power2.inOut' });
    const newBun = gone.some((l) => l.group === 'heel') && fresh.some((l) => l.group === 'heel');
    gone.forEach((l) => {
      l.gone = { at: null, wait: this.time, side: newBun && l.group === 'heel' ? Math.max(3, this.side()) : 0 };
      this.leaving.push(l);
    });
    // many changes at once (another diet, another burger) play faster
    const rush = this.pace || (fresh.length > 3 ? 0.62 : fresh.length > 1 ? 0.82 : 1);
    fresh.forEach((l) => {
      l.fall = { t0: null, rush, wait: this.time, side: newBun && l.group === 'heel' };
    });
  }
  #drop(l) {
    this.holder.remove(l.obj);
    if (l.drops) this.holder.remove(l.drops);
    this.leaving = this.leaving.filter((x) => x !== l);
    l.pieces?.meshes.forEach((m) => m.dispose());
  }
  /** everything exactly where it belongs, now */
  settle() {
    [...this.leaving].forEach((l) => this.#drop(l));
    this.layers.forEach((l) => {
      l.y = l.rest;
      l.lid = l.lv = 0;
      if (l.drops) {
        this.holder.remove(l.drops);
        l.drops = null;
      }
      l.fall = null;
      l.pieces?.rest();
      l.obj.scale.setScalar(1);
    });
    this.jolt = this.jv = 0;
    this.rev++;
  }

  /* -------------------------------------------------------------- the physics, once per frame */
  #begin(l) {
    const f = l.fall,
      K = l.kind,
      H = Math.max(2.4, Math.min(9, this.air(l.rest))),
      T = K.T * Math.sqrt(H / 5);
    f.t0 = this.time;
    f.H = H;
    f.T = T;
    if (f.side) {
      f.from = Math.max(3, this.side());
      f.T = SLIDE.in;
      f.at = [0];
      f.hit = new Uint8Array(1);
      f.lastHit = f.T;
      f.end = f.T + SETTLED;
      return;
    }
    if (l.sauce) {
      this.#pour(l);
      return;
    }
    const n = l.pieces ? l.pieces.list.length : 1,
      gap = K.gap * f.rush;
    f.at = [];
    for (let k = 0; k < n; k++) f.at.push(l.pieces ? k * gap + (rand(k, 9) - 0.5) * gap * 0.8 : 0);
    const first = Math.min(...f.at);
    f.at = f.at.map((a) => a - first);
    f.hit = new Uint8Array(n);
    f.lastHit = Math.max(...f.at) + T;
    f.end = f.lastHit + SETTLED;
  }
  /** sauce: a few thick drops fall first, the pool spreads from where they land */
  #pour(l) {
    const f = l.fall;
    f.T = 0.42 * Math.sqrt(f.H / 5) + 0.06;
    f.at = Array.from({ length: 9 }, (_, k) => k * 0.055);
    f.hit = new Uint8Array(9);
    f.lastHit = f.at[8] + f.T;
    f.end = f.lastHit + 0.7;
    dropGeo ||= new THREE.SphereGeometry(0.085, 20, 14);
    if (!dropMats.has(l.id))
      dropMats.set(
        l.id,
        new THREE.MeshPhysicalMaterial({
          color: KIT[l.id].dot,
          roughness: 0.25,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
        }),
      );
    l.drops = new THREE.InstancedMesh(dropGeo, dropMats.get(l.id), 9);
    l.drops.frustumCulled = false;
    l.drops.castShadow = true;
    this.holder.add(l.drops);
  }
  #step(dt) {
    this.time += dt;
    const t = this.time,
      Ls = this.layers;
    // the burger's own springiness: every hit makes it dip and come back
    this.jv += (-420 * this.jolt - 17 * this.jv) * dt;
    this.jolt += this.jv * dt;
    if (Math.abs(this.jolt) < 1e-4 && Math.abs(this.jv) < 1e-3) this.jolt = this.jv = 0;
    else this.rev++;
    const open = []; // heights where something is being taken out or put in
    for (const l of this.leaving) open.push(l.y);
    for (const l of Ls) if (l.fall && (l.fall.t0 === null || t < l.fall.t0 + l.fall.lastHit + 0.1)) open.push(l.rest);
    const low = open.length ? Math.min(...open) : Infinity;
    // which layers make room: everything above the lowest place that is open
    const lifted = Ls.filter(
      (l) =>
        !(l.fall && l.fall.t0 === null) &&
        l.rest > low - 1e-6 &&
        open.some((y) => y < l.rest - 1e-6 || (y <= l.rest + 1e-6 && !l.fall)) &&
        !(l.fall && t < l.fall.t0 + l.fall.lastHit),
    );
    const hy = lifted.length ? Math.min(...lifted.map((l) => l.y)) : 0,
      tall = lifted.length ? this.target - CROWN_H - hy : 0,
      whole = low < 0.01;
    for (const l of Ls) {
      const up = lifted.includes(l);
      if (Math.abs(l.y - l.rest) > 1e-4) {
        l.y += (l.rest - l.y) * (1 - Math.exp(-dt * 11));
        this.rev++;
      } else l.y = l.rest;
      if (up) {
        if (l.lid === 0) l.hy = hy;
        else l.hy += (hy - l.hy) * (1 - Math.exp(-dt * 12));
        l.amt = whole ? 0 : Math.max(0.32, 1 - Math.max(0, tall - 0.25) / 1.9);
        l.lv = 0;
        if (l.lid < 0.9995) {
          l.lid += (1 - l.lid) * (1 - Math.exp(-dt * 10));
          this.rev++;
        }
      } else if (l.lid > 0) {
        // the lid falls shut
        l.lv += 26 * dt;
        l.lid -= l.lv * dt;
        this.rev++;
        if (l.lid <= 0) {
          l.lid = 0;
          if (l.i === Ls.length - 1) this.#kick(1.1);
        }
      }
    }
    const room = !lifted.length || lifted.every((l) => l.lid > 0.72),
      clear = !lifted.length || lifted.every((l) => l.lid > 0.94);
    // what leaves goes first
    for (const l of [...this.leaving]) {
      const g = l.gone;
      if (g.at === null) {
        const above = Ls.some((x) => x.y > l.y + 1e-3 && !x.fall);
        if (!above || (g.side ? clear : room || t - g.wait > 0.5)) {
          g.at = t;
          l.pieces?.list.forEach((p) => {
            p.from = { pos: p.now.pos.clone(), quat: p.now.quat.clone() };
          });
        }
      }
      if (g.at !== null && t - g.at > (g.side ? SLIDE.out : 0.72)) {
        this.#drop(l);
        this.rev++;
      }
    }
    // then the new ones fall, from the bottom up: the next starts while the last few pieces of the one below still settle
    for (const l of Ls) {
      const f = l.fall;
      if (!f) continue;
      if (f.t0 === null) {
        const wait =
          this.leaving.some(
            (x) => x.y <= l.rest + 0.3 && (x.gone.at === null || t - x.gone.at < (x.gone.side ? SLIDE.out * 0.9 : 0.2)),
          ) ||
          Ls.some(
            (x) =>
              x.i < l.i &&
              ((x.fall && (x.fall.t0 === null || t < x.fall.t0 + x.fall.lastHit * 0.72)) ||
                (x.lid > 0.04 && x.rest < l.rest)),
          );
        if (!wait && (f.side ? clear : room)) this.#begin(l);
      } else {
        f.at.forEach((a, k) => {
          if (!f.hit[k] && t - f.t0 - a >= f.T) {
            f.hit[k] = 1;
            this.#kick(l.sauce ? 0.05 : f.side ? 0 : l.kind.mass);
          }
        });
        if (!f.told && t > f.t0 + f.lastHit) {
          f.told = true;
          this.onLand?.(l);
        }
        if (t > f.t0 + f.end) {
          if (l.drops) {
            this.holder.remove(l.drops);
            l.drops.dispose();
            l.drops = null;
          }
          l.fall = null;
          l.pieces?.rest();
          l.obj.scale.setScalar(1);
        }
        this.rev++;
      }
    }
    if (this.leaving.length) this.rev++;
  }
  #kick(m) {
    this.jv += 3.6 * m;
  }
  get moving() {
    return this.leaving.length > 0 || this.layers.some((l) => l.fall || l.lid > 0);
  }

  /** the whole burger hops once: higher layers jump higher, squash and settle; loose pieces come apart a little in the air */
  bounce(power = 1) {
    if (REDUCED) return gsap.timeline();
    const tl = gsap.timeline();
    this.layers.forEach((l, i) => {
      const up = 0.26 + i * 0.022,
        down = up * 0.92,
        at = i * 0.012;
      tl.to(
        l,
        {
          hop: (0.16 + i * 0.075) * power,
          sq: -0.35,
          tilt: (i % 2 ? 1 : -1) * power,
          duration: up,
          ease: 'power2.out',
        },
        at,
      )
        .to(l, { hop: 0, sq: 0, tilt: 0, duration: down, ease: 'power2.in' }, at + up)
        .to(l, { sq: 0.55 * power, duration: 0.07, ease: 'power1.out' }, at + up + down)
        .to(l, { sq: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, at + up + down + 0.07);
    });
    return tl;
  }

  /** write the animated values into the scene. fall(p) = drop height of a layer that is still coming down with the scroll (homepage) */
  apply(fall = null) {
    const now = performance.now(),
      dt = Math.min(0.3, (now - this.last) / 1000);
    this.last = now; // slow machines drop frames, not speed
    if (this.moving || this.jolt || this.jv) {
      // away from the viewer and to the viewer's right, in the burger's own (turning) space
      this.holder.getWorldQuaternion(QA).invert();
      this.back.set(0, 0, -1);
      if (this.camera) this.camera.getWorldDirection(this.back);
      this.back.applyQuaternion(QA).setY(0).normalize();
      this.right.crossVectors(this.back, UP).normalize();
      for (let left = dt; left > 0; left -= 0.02) this.#step(Math.min(0.02, left));
    }
    this.layers.forEach((l) => this.#put(l, fall));
    this.leaving.forEach((l) => this.#put(l, null));
  }
  #put(l, fall) {
    const o = l.obj,
      waiting = l.fall && l.fall.t0 === null;
    o.visible = l.p > 0.002 && !waiting;
    if (l.drops) l.drops.visible = o.visible;
    if (!o.visible) return;
    const scrolling = !l.fall && !l.gone && l.p < 1 && fall,
      sq = l.sq + (l.fall ? 0 : this.jolt),
      C = this.lidCfg;
    let y = l.y + l.hop + l.i * this.spread * 0.42 - this.jolt * 0.1 * (l.rest + 0.2),
      x = 0,
      z = 0,
      sx = 1,
      sy = 1;
    QB.identity();
    if (l.lid > 0) {
      // part of the lid: turns around a hinge at the back of the burger
      const ang = l.lid * C.angle * (l.amt ?? 1),
        hx = this.back.x * 1.05,
        hz = this.back.z * 1.05;
      QB.setFromAxisAngle(AX.crossVectors(UP, this.back), ang);
      P.set(-hx, y - l.hy, -hz).applyQuaternion(QB);
      const b = C.back * l.lid * (l.amt ?? 1);
      x = hx + P.x + this.back.x * b;
      z = hz + P.z + this.back.z * b;
      y = l.hy + P.y + l.lid * (l.amt ? C.up : C.bun);
    }
    if (l.gone) return this.#leave(l, x, y, z);
    if (l.fall) {
      if (l.sauce) this.#sauce(l, y);
      else this.#fall(l, y);
      return;
    }
    if (scrolling && !l.pieces) {
      const drop = fall(l.p),
        air = 1 - clamp01(l.p / 0.86);
      y += drop;
      QC.setFromEuler(EU.set(air * 0.35 * l.wob, air * 1.2 * l.wob, air * 0.22));
      QB.multiply(QC);
    }
    if (l.tilt) {
      QC.setFromEuler(EU.set(l.tilt * 0.06, l.tilt * 0.1, -l.tilt * 0.05));
      QB.multiply(QC);
    }
    o.position.set(x, y, z);
    o.quaternion.copy(QB);
    sx = 1 + sq * 0.05;
    sy = 1 - sq * 0.11;
    o.scale.set(sx, sy, sx);
    const ps = l.pieces;
    if (!ps) return;
    if (scrolling) {
      const n = ps.list.length,
        w = 0.5;
      ps.still = false;
      for (const p of ps.list) {
        const u = clamp01((l.p - (p.k / Math.max(1, n - 1)) * (1 - w)) / w),
          f = Math.min(1, u / 0.86);
        this.#pose(
          ps,
          p,
          l.kind,
          f,
          u > 0.86 ? (u - 0.86) * 4 : 0,
          9,
          u > 0.002 ? fall(u) : null,
          u > 0.002 && u < 1,
          u >= 1,
        );
        if (u <= 0.002) ps.put(p, p.pos, p.quat, 0);
      }
      ps.flush();
      this.rev++;
    } else if (l.hop > 0.004 || this.spread > 0.002) {
      ps.still = false;
      const wide = Math.min(0.13, this.spread * 0.16);
      for (const p of ps.list) {
        const j = l.hop * (p.d - 0.3) * 0.55;
        P.copy(p.pos);
        P.x *= 1 + wide + l.hop * 0.12;
        P.z *= 1 + wide + l.hop * 0.12;
        P.y = P.y * (1 + this.spread * 0.8) + j;
        QA.setFromAxisAngle(AX.set(Math.cos(p.a), 0, Math.sin(p.a)), l.hop * (p.c - 0.5) * 1.1).multiply(p.quat);
        ps.put(p, P, QA, p.s);
      }
      ps.flush();
    } else if (!ps.still) {
      ps.rest();
      this.rev++;
    }
  }
  /* one piece at one moment of its fall */
  #pose(ps, p, K, f, tau, H, height, alive, home) {
    if (home) {
      ps.put(p, p.pos, p.quat, p.s);
      return;
    }
    if (!alive) {
      ps.put(p, p.pos, p.quat, 0);
      return;
    }
    const o = fallAt(K, p, p.r, f, tau, H, height ?? undefined);
    P.set(p.pos.x + o.x, p.pos.y + o.y, p.pos.z + o.z);
    QA.setFromAxisAngle(AX.set(Math.cos(o.ax), 0, Math.sin(o.ax)), o.ang);
    QC.setFromAxisAngle(UP, o.yaw);
    QA.multiply(QC).multiply(p.quat);
    ps.put(p, P, QA, p.s);
  }
  /* the bottom bun, sliding in over the plate: level all the way, a slow quarter turn, down onto its place at the end, then it settles */
  #slide(o, f, t, y) {
    const u = clamp01(t / f.T),
      e = 1 - Math.pow(1 - u, 3),
      d = f.from * (1 - e),
      low = clamp01((e - 0.72) / 0.28),
      tau = t - f.T,
      q = tau > 0 ? Math.exp(-7 * tau) * Math.sin(17 * tau) : 0;
    o.position.set(this.right.x * d, y + SLIDE.over * (1 - low * low * (3 - 2 * low)), this.right.z * d);
    o.quaternion.setFromAxisAngle(UP, -1.5 * (1 - e));
    o.scale.set(1 + 0.012 * q, 1 - 0.035 * q, 1 + 0.012 * q);
  }
  #fall(l, y) {
    const o = l.obj,
      f = l.fall,
      t = this.time - f.t0,
      K = l.kind,
      ps = l.pieces;
    if (f.side) {
      this.#slide(o, f, t, y);
      return;
    }
    if (ps) {
      o.position.set(0, y, 0);
      o.quaternion.identity();
      o.scale.setScalar(1);
      ps.still = false;
      for (const p of ps.list) {
        const u = t - f.at[p.k];
        this.#pose(ps, p, K, Math.min(1, u / f.T), u - f.T, f.H, null, u > 0, u > f.T + SETTLED);
      }
      ps.flush();
      return;
    }
    const a = fallAt(K, l.e, 1.1, Math.min(1, t / f.T), t - f.T, f.H),
      tau = t - f.T;
    o.position.set(a.x * 0.5, y + a.y, a.z * 0.5);
    o.quaternion.setFromAxisAngle(AX.set(Math.cos(a.ax), 0, Math.sin(a.ax)), a.ang * (K.leaf ? 0.55 : 1));
    QC.setFromAxisAngle(UP, a.yaw);
    o.quaternion.multiply(QC);
    const q = tau > 0 ? Math.exp(-7 * tau) * Math.cos(19 * tau) : 0; // weight: it flattens on impact and springs back
    if (K === FALL.sheet) o.scale.set(1, tau > 0 ? 1 - 0.45 * Math.exp(-8 * tau) * Math.cos(13 * tau) : 0.55, 1);
    else o.scale.set(1 + 0.035 * q, 1 - 0.09 * q, 1 + 0.035 * q);
  }
  #sauce(l, y) {
    const o = l.obj,
      f = l.fall,
      t = this.time - f.t0;
    let landed = 0;
    for (let k = 0; k < 9; k++) {
      const u = (t - f.at[k]) / f.T,
        r = Math.sqrt(rand(k, 1)) * 0.62,
        a = rand(k, 2) * 6.283,
        s = 0.75 + 0.7 * rand(k, 3);
      if (u >= 1) {
        landed++;
      }
      const on = u > 0 && u < 1.05;
      P.set(r * Math.cos(a), y + 0.04 + f.H * (1 - Math.min(1, u) ** 2), r * Math.sin(a));
      M4.compose(P, QA.identity(), S.set(s, s * (1.1 + 1.2 * Math.min(1, u)), s).multiplyScalar(on ? 1 : 1e-4));
      l.drops.setMatrixAt(k, M4);
    }
    l.drops.instanceMatrix.needsUpdate = true;
    const g = clamp01((t - f.T) / (f.lastHit - f.T + 0.42)),
      e = g <= 0 ? 0 : 1 - Math.pow(1 - g, 3),
      w = Math.sin(g * 9) * (1 - g) * 0.05;
    o.visible = landed > 0;
    o.position.set(0, y, 0);
    o.quaternion.identity();
    const sxz = Math.max(0.02, (0.16 + 0.84 * e) * (1 + w));
    o.scale.set(sxz, 1 + 2.2 * (1 - e), sxz * (1 - w * 0.6));
  }
  /* taken off: every piece flicks up and out to the left, one after another */
  #leave(l, x, y, z) {
    const o = l.obj,
      g = l.gone,
      ps = l.pieces,
      u = g.at === null ? 0 : this.time - g.at,
      dir = this.right;
    if (g.side) {
      // the old bottom bun: a little up, over the rim and out to the side
      const e = clamp01(u / SLIDE.out),
        d = g.side * e * e,
        up = clamp01(e / 0.45);
      o.position.set(x + dir.x * d, y + SLIDE.over * up * up * (3 - 2 * up), z + dir.z * d);
      o.quaternion.setFromAxisAngle(UP, -0.9 * e * e);
      return;
    }
    const go = (v, s, d) => {
      const e = clamp01((u - d) / 0.46),
        a = e * e;
      P.x = v.x - dir.x * 4.2 * a;
      P.z = v.z - dir.z * 4.2 * a;
      P.y = v.y + 0.95 * Math.sin(Math.min(1, e * 1.25) * 2.2) * (0.5 + 0.5 * s);
      return e;
    };
    if (!ps) {
      const e = go({ x: 0, y: 0, z: 0 }, 0.4, 0);
      o.position.set(x + P.x, y + P.y, z + P.z);
      o.quaternion.setFromAxisAngle(AX.set(dir.x * 0.2, 1, dir.z * 0.2).normalize(), -1.7 * e * e);
      o.scale.setScalar(Math.max(1e-3, 1 - clamp01((e - 0.62) / 0.38)));
      return;
    }
    o.position.set(x, y, z);
    o.quaternion.identity();
    o.scale.setScalar(1);
    ps.still = false;
    const n = ps.list.length;
    for (const p of ps.list) {
      const b = p.from || p,
        e = go(b.pos, p.d, (p.k / n) * 0.22);
      QA.setFromAxisAngle(AX.set(this.back.x, p.c - 0.5, this.back.z).normalize(), 5 * e * (0.5 + p.b)).multiply(
        b.quat,
      );
      ps.put(p, P, QA, p.s * (1 - clamp01((e - 0.6) / 0.4)));
    }
    ps.flush();
  }
  /** one number that changes whenever something moved (for needsDraw) */
  sig() {
    let s = this.spread * 3 + this.h + this.rev * 0.618,
      k = 19;
    const add = (l) => {
      s +=
        (l.obj.position.y +
          l.obj.position.x * 2 +
          l.obj.rotation.x +
          l.obj.rotation.y +
          l.obj.scale.y +
          (l.obj.visible ? 1 : 0)) *
        k++;
    };
    this.layers.forEach(add);
    this.leaving.forEach(add);
    return s;
  }
}
const EU = new THREE.Euler();
