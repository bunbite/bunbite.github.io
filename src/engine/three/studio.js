/* Live 3D on ordinary cards (menu, burger list, packaging, toys).

   Every card is a small 2D canvas that scrolls with the page like a picture would, but what is in it is rendered live from the
   3D model: it turns, hops, follows a drag and changes with the size buttons. One hidden WebGL canvas renders them all, and only
   the cards that are on screen and really moving are drawn again. A page at rest costs nothing.

     const st = studio(container);  st.card(el, { load: () => product('fries', 'm'), ... });  st.stop();                     */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { isTouch, LITE, blobShadow } from '@/engine/three/gl';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let R = null,
  scene,
  camera,
  key,
  blob,
  stand,
  W = 0,
  H = 0;
function setup() {
  if (R) return;
  const cv = document.createElement('canvas');
  R = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.08;
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  R.setClearColor(0, 0);
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04, 0.1, 100, {
    size: 128,
  }).texture;
  scene.environmentIntensity = 0.58;
  camera = new THREE.PerspectiveCamera(22, 1, 0.1, 80);
  key = new THREE.DirectionalLight(0xfff1e0, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(LITE ? 512 : 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 4;
  const fill = new THREE.DirectionalLight(0xffe6cc, 0.75);
  fill.position.set(5, 3, 8);
  const rim = new THREE.DirectionalLight(0xf2f6ff, 1.2);
  rim.position.set(4, 5, -7);
  blob = blobShadow(1);
  blob.position.y = -0.01;
  stand = new THREE.Group();
  scene.add(key, key.target, fill, rim, new THREE.HemisphereLight(0xfff8ee, 0x8a7560, 0.4), blob, stand);
}
const DPR = () => Math.min(devicePixelRatio || 1, isTouch ? 1.75 : 2);

/** one card's picture, now */
function paint(c) {
  const el = c.canvas,
    dpr = DPR(),
    w = Math.round(el.clientWidth * dpr),
    h = Math.round(el.clientHeight * dpr);
  if (w < 8 || h < 8) return;
  if (w > W || h > H) {
    W = Math.max(W, w);
    H = Math.max(H, h);
    R.setPixelRatio(1);
    R.setSize(W, H, false);
  }
  if (el.width !== w || el.height !== h) {
    el.width = w;
    el.height = h;
  }
  const v = c.v,
    o = c.obj,
    a = w / h,
    tall = c.tall,
    wide = c.wide,
    el_ = c.look;
  stand.add(o.group);
  o.group.visible = true;
  o.group.position.set(0, v.y, 0);
  o.group.rotation.set(v.tilt, v.spin, 0);
  const k = (o.k || 1) * v.s,
    sq = v.sq;
  o.group.scale.set(k * (1 + sq * 0.06), k * (1 - sq * 0.12), k * (1 + sq * 0.06));
  // the camera steps back until the model, a little air for the hop above it and its whole floor shadow fit
  const B = wide * 0.6,
    up = tall * (c.room || 1.12) * Math.cos(el_) + wide * 0.22 * Math.sin(el_),
    down = B * Math.sin(el_) + tall * 0.02,
    need = Math.max(up + down, (B * 2) / a) / 2,
    D = need / Math.tan((11 * Math.PI) / 180) + wide * 0.35,
    cy = ((up + down) / 2 - down) / Math.cos(el_);
  camera.aspect = a;
  camera.position.set(0, cy + Math.sin(el_) * D, Math.cos(el_) * D);
  camera.lookAt(0, cy, 0);
  camera.updateProjectionMatrix();
  const r = Math.max(tall, wide) * 0.75;
  key.position.set(-r * 1.5, r * 2.9 + cy, r * 0.95);
  key.target.position.set(0, cy * 0.8, 0);
  Object.assign(key.shadow.camera, {
    left: -r * 1.2,
    right: r * 1.2,
    top: r * 1.2,
    bottom: -r * 1.2,
    near: 0.1,
    far: r * 7,
  });
  key.shadow.camera.updateProjectionMatrix();
  blob.scale.setScalar(wide * 1.18 * (1 - Math.min(0.4, v.y * 0.25)) * (0.2 + 0.8 * Math.min(1, v.s)));
  blob.material.opacity = 0.85 - Math.min(0.5, v.y * 0.4);
  R.setViewport(0, 0, w, h);
  R.setScissor(0, 0, w, h);
  R.setScissorTest(true);
  R.shadowMap.needsUpdate = true;
  R.clear();
  R.render(scene, camera);
  const g = el.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.drawImage(R.domElement, 0, H - h, w, h, 0, 0, w, h);
  stand.remove(o.group);
  c.sig = sigOf(c);
  if (!c.shown) {
    c.shown = true;
    el.dataset.ready = 'true';
  }
}
const sigOf = (c) =>
  `${c.v.spin.toFixed(3)},${c.v.y.toFixed(3)},${c.v.sq.toFixed(3)},${c.v.s.toFixed(3)},${c.v.tilt.toFixed(3)},${c.rev},${c.canvas.clientWidth},${c.canvas.clientHeight}`;

export function studio(container) {
  const cards = [],
    off = [],
    on = (t, e, f, o) => {
      t.addEventListener(e, f, o);
      off.push(() => t.removeEventListener(e, f, o));
    };
  let alive = true,
    last = performance.now(),
    turn = 0;
  const near = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        const c = cards.find((x) => x.canvas === e.target);
        if (!c) return;
        c.near = e.isIntersecting;
        if (c.near && !c.asked) {
          c.asked = true;
          queue.push(c);
          pump();
        }
      }),
    { rootMargin: '60% 0px 60% 0px' },
  );
  const seen = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        const c = cards.find((x) => x.canvas === e.target);
        if (c) {
          c.seen = e.isIntersecting;
          if (c.seen) enter(c);
        }
      }),
    { threshold: 0.35 },
  );
  /* models load one after another, so the page stays smooth */
  const queue = [];
  let busy = false;
  async function pump() {
    if (busy) return;
    busy = true;
    while (queue.length && alive) {
      const i = Math.max(
          0,
          queue.findIndex((x) => x.seen),
        ),
        c = queue.splice(i, 1)[0]; // what is on screen goes first
      try {
        setup();
        const o = await c.load();
        if (!alive) break;
        c.obj = o;
        c.tall = c.opts.tall || o.tall;
        c.wide = c.opts.wide || o.wide;
        await R.compileAsync?.(o.group, camera, scene).catch(() => {});
        c.ready = true;
        c.opts.onReady?.(c);
        if (c.seen) enter(c);
      } catch (err) {
        console.error(err);
        c.asked = false;
      }
      await new Promise((r) => setTimeout(r, 16));
    }
    busy = false;
  }
  /* first time on screen: it drops onto the counter, loose food rains into its box */
  function enter(c) {
    if (!c.ready || c.entered) return;
    c.entered = true;
    const l = c.obj.loose,
      v = c.v;
    if (REDUCED) {
      c.rev++;
      return;
    }
    const d = c.opts.delay || 0;
    gsap
      .timeline({ delay: d })
      .fromTo(
        v,
        { y: 1.5, s: 0.7, spin: c.spin0 - 1.4 },
        { y: 0, s: 1, duration: 0.5, ease: 'power2.in', immediateRender: true },
        0,
      )
      .to(v, { spin: c.spin0, duration: 1.5, ease: 'expo.out' }, 0)
      .to(v, { sq: 0.9, duration: 0.07 }, 0.5)
      .to(v, { sq: 0, duration: 0.8, ease: 'elastic.out(1, .4)' }, 0.57);
    if (l) rain(c, 0.35 + d);
  }
  const rain = (c, delay = 0) => {
    const l = c.obj.loose,
      t = { p: 0 };
    l.pose(() => ({ s: 0 }));
    gsap.fromTo(
      t,
      { p: 0 },
      {
        p: 1,
        delay,
        duration: 0.95,
        ease: 'none',
        onUpdate() {
          fall(l, t.p);
          c.rev++;
        },
      },
    );
  };
  function fall(l, p) {
    const n = Math.max(1, l.show - 1);
    l.pose((x) => {
      const u = Math.min(1, Math.max(0, (p - (x.i / n) * 0.62) / 0.3));
      if (u <= 0) return { s: 0 };
      if (p >= 1) return null;
      const b = Math.max(0, (p - (x.i / n) * 0.62 - 0.3) / 0.08),
        hop = b > 0 && b < 1 ? Math.sin(b * Math.PI) * 0.05 : 0;
      return { y: (1 - u * u) * 2.6 + hop, tilt: (1 - u) * 1.2 * (x.i % 2 ? 1 : -1) };
    });
  }
  /** it jumps, and the loose pieces jump higher than their box */
  function hop(c, power = 1) {
    if (!c.ready || REDUCED) return;
    const l = c.obj.loose;
    gsap.killTweensOf(c.v, 'y,sq');
    gsap
      .timeline()
      .to(c.v, { y: 0.34 * power, sq: -0.4, duration: 0.2, ease: 'power2.out' })
      .to(c.v, { y: 0, sq: 0, duration: 0.19, ease: 'power2.in' })
      .to(c.v, { sq: 0.7 * power, duration: 0.06 })
      .to(c.v, { sq: 0, duration: 0.7, ease: 'elastic.out(1, .4)' });
    if (l) {
      const t = { p: 0 };
      gsap.to(t, {
        p: 1,
        duration: 0.72,
        ease: 'none',
        onUpdate() {
          l.pose(
            t.p >= 1
              ? null
              : (x) => {
                  const h = 0.16 + ((x.i * 7919) % 10) / 34,
                    u = Math.min(1, t.p / (0.62 + ((x.i * 31) % 10) / 28));
                  return {
                    y: 4 * u * (1 - u) * h * power * (0.4 + x.h),
                    tilt: Math.sin(u * Math.PI) * 0.12 * (x.i % 2 ? 1 : -1),
                  };
                },
          );
          c.rev++;
        },
      });
    }
    c.opts.onHop?.(c);
  }
  function card(canvas, opts) {
    const c = {
      canvas,
      opts,
      load: opts.load,
      look: opts.look ?? 0.3,
      room: opts.room,
      aim: opts.aim,
      spin0: opts.spin ?? -0.35,
      v: { spin: opts.spin ?? -0.35, y: 0, s: 1, sq: 0, tilt: 0 },
      vel: 0,
      hot: 0,
      rev: 0,
      sig: '',
      near: false,
      seen: false,
      ready: false,
      hop: (p) => hop(c, p),
      rain: () => rain(c),
      touch() {
        c.rev++;
      },
      async swap(load) {
        c.load = load;
        if (!c.ready) return;
        const o = await load();
        if (!alive || c.load !== load) return;
        gsap
          .timeline()
          .to(c.v, { s: 0.6, duration: 0.18, ease: 'power2.in' })
          .add(() => {
            c.obj = o;
            c.tall = opts.tall || o.tall;
            c.wide = opts.wide || o.wide;
            c.rev++;
          })
          .to(c.v, { s: 1, duration: 0.5, ease: 'back.out(1.8)' });
      },
    };
    const zone = opts.zone || canvas;
    cards.push(c);
    near.observe(canvas);
    seen.observe(canvas);
    if (!isTouch) {
      on(zone, 'pointerenter', () => {
        gsap.to(c, { hot: 1, duration: 0.5 });
        if (opts.hover !== false) hop(c, 0.6);
      });
      on(zone, 'pointerleave', () => {
        gsap.to(c, { hot: 0, duration: 0.6 });
        if (!drag) home(c);
      });
    }
    on(canvas, 'pointerdown', (e) => {
      drag = { c, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now() };
      gsap.killTweensOf(c.v, 'spin');
    });
    return c;
  }
  // after a spin it turns back to its good side
  const home = (c) => {
    const T = Math.PI * 2,
      n = Math.round((c.v.spin - c.spin0) / T);
    gsap.to(c.v, { spin: c.spin0 + n * T, duration: 1.1, ease: 'power3.out', overwrite: 'auto' });
  };
  let drag = null;
  on(window, 'pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.c.v.spin += dx * 0.012;
  });
  const up = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) hop(d.c);
    if (isTouch || !d.c.hot) gsap.delayedCall(0.5, () => home(d.c));
  };
  on(window, 'pointerup', up);
  on(window, 'pointercancel', up);
  const tick = () => {
    const now = performance.now(),
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let n = 0;
    const list = cards.filter((c) => c.ready && c.near && (c.entered || REDUCED));
    if (!list.length) return;
    for (const c of list) if (c.hot > 0.01 && drag?.c !== c && !REDUCED) c.v.spin += dt * 0.7 * c.hot;
    for (let i = 0; i < list.length && n < (LITE ? 2 : 4); i++) {
      const c = list[(i + turn) % list.length];
      if (c.sig !== sigOf(c)) {
        paint(c);
        n++;
      }
    } // a few per frame, taking turns
    turn = (turn + 1) % 997;
  };
  gsap.ticker.add(tick);
  return {
    card,
    cards,
    stop() {
      alive = false;
      gsap.ticker.remove(tick);
      near.disconnect();
      seen.disconnect();
      off.forEach((f) => f());
      cards.forEach((c) => gsap.killTweensOf([c, c.v]));
      cards.length = 0;
    },
  };
}
