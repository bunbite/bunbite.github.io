/* Play & Save: catch the falling BUNBITE coins in the burger box, dodge the burnt patties.
   30 seconds, one control (mouse, finger or arrow keys). The score picks the discount tier and
   services.claimPromo() issues the code. */
import { icon } from '@/engine/core/icon';
import * as THREE from 'three';
import {
  getGL,
  loadGLB,
  isTouch,
  frameSample,
  needsDraw,
  renderView,
  rectSig,
  studioLights,
  showCanvas,
} from '@/engine/three/gl';
import { textTimeline, scrollText } from '@/engine/core/text';
import { GAME, gameBox, waitingBox } from '@/engine/three/fit';
import { claimPromo, TIERS, tierFor } from '@/services/shop';
import * as sfx from '@/engine/core/sfx';
import { RATIO, ticketTexture, ticketHTML, ticketData, makeFX } from '@/engine/three/reveal';
import { gsap } from '@/engine/core/gsap';
import { shared } from '@/engine/core/shared';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROUND = 30; // seconds
const FOV = GAME.fov,
  CAM_Z = GAME.z;

/* ------------------------------------------------------------------ scene */
let renderer,
  scene,
  camera,
  box,
  lid,
  boxW = 2,
  protos = {},
  pool = [],
  pile = [],
  fx,
  ticket,
  built = false;
async function build(onProgress) {
  renderer = getGL().renderer;
  scene = new THREE.Scene();
  scene.environment = getGL().env;
  scene.environmentIntensity = 0.9;
  camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);
  const key = studioLights(scene, { shadow: 0, key: 2.4 });
  key.position.set(-4, 8, 10);
  const g = await loadGLB('models/props.glb', onProgress);
  const take = (n) => g.scene.getObjectByName(n).clone(true);
  box = new THREE.Group();
  const bm = take('prop_box');
  bm.rotation.x = 0.42;
  box.add(bm);
  scene.add(box);
  lid = bm.getObjectByName('box_lid');
  lid.userData.open = lid.rotation.x;
  protos.coin = take('prop_coin');
  protos.burnt = take('prop_burnt');
  // ember glow on the burnt patty (vertex colours carry the cracks)
  protos.burnt.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.vertexColors = true;
      o.material.emissive = new THREE.Color(0x401000);
    }
  });
  // ruby coin: ketchup-red enamel face, bright gold rim and B
  protos.ruby = protos.coin.clone(true);
  const ruby = new THREE.MeshStandardMaterial({
    color: 0xc8231b,
    metalness: 0.55,
    roughness: 0.22,
    emissive: 0x5a0805,
    emissiveIntensity: 0.6,
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.2 });
  protos.ruby.traverse((o) => {
    if (o.isMesh) o.material = o.name.startsWith('coin_body') ? ruby : gold;
  });
  for (let i = 0; i < 26; i++) pool.push(makeItem('coin'));
  for (let i = 0; i < 4; i++) pool.push(makeItem('ruby'));
  for (let i = 0; i < 8; i++) pool.push(makeItem('burnt'));
  // coins that land in the box stay there as a growing pile
  for (let i = 0; i < 14; i++) {
    const c = protos.coin.clone(true);
    c.scale.setScalar(0.28);
    c.rotation.set(Math.PI / 2 + (Math.random() - 0.5) * 0.5, 0, Math.random() * 6);
    c.position.set((Math.random() - 0.5) * 1.0, 0.08 + Math.floor(i / 5) * 0.05, (Math.random() - 0.5) * 0.55);
    c.visible = false;
    bm.add(c);
    pile.push(c);
  }
  // reward reveal: glow, light rays, sparkles and the ticket card that rises out of the box
  fx = makeFX(scene);
  ticket = new THREE.Mesh(
    new THREE.PlaneGeometry(1, RATIO),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false }),
  );
  ticket.visible = false;
  scene.add(ticket);
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  built = true;
}
function makeItem(kind) {
  const o = protos[kind].clone(true);
  const holder = new THREE.Group();
  holder.add(o);
  holder.visible = false;
  scene.add(holder);
  return { kind, obj: holder, inner: o, live: false, big: false, x: 0, y: 0, v: 0, spin: 0, state: 'fall' };
}

/* ------------------------------------------------------------------ game state */
const G = {
  mode: 'idle',
  score: 0,
  caught: 0,
  dodged: 0,
  time: ROUND,
  spawnT: 0,
  boxX: 0,
  targetX: 0,
  vx: 0,
  shake: 0,
  t: 0,
  last: 0,
};
let stageEl = null,
  els = {},
  world = { hw: 5, hh: 5 };
function measure() {
  const r = stageEl.getBoundingClientRect();
  world.hh = GAME.hh;
  world.hw = world.hh * (r.width / Math.max(1, r.height));
  const p = gameBox(r);
  boxW = p.w;
  const at = G.mode === 'idle' ? waitingBox(r, els.startBtn, els.info) : p;
  box.scale.setScalar(at.s);
  box.position.y = at.y;
}
const boxTop = () => box.position.y + 0.25 * box.scale.y;

function spawn() {
  const hazard = G.mode === 'play' && Math.random() < 0.16 + 0.12 * (1 - G.time / ROUND);
  const r = Math.random();
  const kind = hazard ? 'burnt' : r < 0.045 && G.mode === 'play' ? 'ruby' : 'coin'; // ruby: rare (about 1 in 22)
  const it = pool.find((p) => !p.live && p.kind === kind);
  if (!it) return;
  it.live = true;
  it.state = 'fall';
  it.obj.visible = true;
  it.big = kind === 'coin' && r >= 0.045 && r < 0.125;
  const s = hazard ? 1.25 : kind === 'ruby' ? 1.35 : it.big ? 1.5 : 1.0;
  it.inner.scale.setScalar(s * THREE.MathUtils.clamp(world.hw / 4.2, 0.72, 1));
  it.x = THREE.MathUtils.randFloatSpread(world.hw * 1.6);
  it.y = world.hh + 1.2;
  if (G.mode === 'idle') {
    const wide = world.hw > world.hh;
    it.x = Math.sign(it.x || 1) * world.hw * (wide ? 0.62 + Math.random() * 0.33 : 0.86 + Math.random() * 0.1);
  } // not over the invitation
  const speed = 4.2 + (1 - G.time / ROUND) * 3.2; // falls faster as the clock runs down
  it.v = speed * (hazard ? 1.05 : 1) * (0.9 + Math.random() * 0.25);
  it.spin = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5);
  it.inner.rotation.set(hazard ? Math.random() * 3 : 0, Math.random() * 6, hazard ? Math.random() * 3 : 0);
  it.sway = Math.random() * 6;
}

function floatText(text, x, y, cls) {
  const v = new THREE.Vector3(x, y, 0).project(camera),
    r = stageEl.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = `pointer-events-none absolute z-[6] font-display text-[44px] leading-none ${cls}`;
  el.textContent = text;
  el.style.left = `${(v.x * 0.5 + 0.5) * r.width}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * r.height}px`;
  els.fx.appendChild(el);
  gsap.fromTo(
    el,
    { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 1 },
    { y: -70, scale: 1.1, autoAlpha: 0, duration: 0.9, ease: 'power2.out', onComplete: () => el.remove() },
  );
}

function catchItem(it) {
  it.state = 'in';
  if (it.kind !== 'burnt') {
    const type = it.kind === 'ruby' ? 'ruby' : it.big ? 'big' : 'coin';
    const pts = { coin: 1, big: 5, ruby: 10 }[type];
    G.score += pts;
    G.caught++;
    sfx.play(type); // each coin type has its own sound
    floatText(
      `+${pts}`,
      it.x,
      boxTop() + 0.8,
      type === 'ruby' ? 'text-mustard text-[60px]' : type === 'big' ? 'text-mustard' : 'text-paper',
    );
    if (type === 'ruby') {
      fx.burst(new THREE.Vector3(it.x, boxTop() + 0.3, 0), 0.45);
      fxUntil = performance.now() + 1500;
    }
    const n = Math.min(pile.length, G.caught);
    for (let i = 0; i < n; i++) pile[i].visible = true;
    gsap.fromTo(box.children[0].scale, { y: 0.9 }, { y: 1, duration: 0.45, ease: 'elastic.out(1.2, 0.4)' });
    gsap.to(it.inner.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.18, onComplete: () => free(it) });
    bumpScore();
  } else {
    G.score = Math.max(0, G.score - 3);
    G.shake = 1;
    floatText('−3', it.x, boxTop() + 0.8, 'text-ink');
    els.flash && gsap.fromTo(els.flash, { autoAlpha: 0.5 }, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' });
    // the patty bounces back out
    it.state = 'bounce';
    it.v = -7;
    it.vx = (it.x - G.boxX) * 3 + (Math.random() - 0.5) * 3;
    bumpScore(true);
  }
}
function free(it) {
  it.live = false;
  it.obj.visible = false;
}

function bumpScore(bad) {
  els.score.textContent = G.score;
  gsap.fromTo(els.score, { scale: bad ? 0.8 : 1.25 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.45)' });
  const next = [...TIERS].reverse().find((t) => t.min > G.score);
  els.next.textContent = next ? `${next.percent}% off at ${next.min}` : 'Top prize unlocked';
  els.tier.textContent = `${tierFor(G.score).percent}%`;
  const prev = [...TIERS]
    .reverse()
    .filter((t) => t.min <= G.score)
    .pop();
  const from = prev ? prev.min : 0,
    to = next ? next.min : from;
  els.meter.style.transform = `scaleX(${next ? (G.score - from) / Math.max(1, to - from) : 1})`;
}

/* ------------------------------------------------------------------ loop */
function tick() {
  const now = performance.now(),
    dt = Math.min(0.1, (now - (G.last || now)) / 1000);
  G.last = now;
  G.t += dt;
  const playing = G.mode === 'play';
  // spawning
  if (playing || G.mode === 'idle') {
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      if (playing) {
        spawn();
        G.spawnT = THREE.MathUtils.lerp(0.62, 0.3, 1 - G.time / ROUND);
      } else {
        const it = pool.find((p) => !p.live && p.kind === 'coin');
        if (it) {
          spawn();
        }
        G.spawnT = world.hw > world.hh ? 1.1 : 2.2;
      }
    }
  }
  if (playing) {
    G.time = Math.max(0, ROUND - (now - G.startAt) / 1000); // wall-clock: a slow phone still gets exactly 30 s
    els.time.textContent = Math.ceil(G.time);
    els.ring.style.strokeDashoffset = String(100 - (G.time / ROUND) * 100);
    if (G.time <= 0) endRound();
  }
  // the box follows the pointer with a little lag and leans into the move
  const prevX = G.boxX;
  if (G.mode !== 'end') {
    const keyV = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    if (keyV) G.targetX += keyV * world.hw * 1.6 * dt;
    if (G.mode === 'idle') G.targetX = Math.sin(G.t * 0.8) * Math.min(world.hw * 0.09, 1);
    G.targetX = THREE.MathUtils.clamp(G.targetX, -world.hw + boxW * 0.64, world.hw - boxW * 0.64);
    G.boxX += (G.targetX - G.boxX) * (1 - Math.pow(0.0006, dt));
  }
  G.vx = (G.boxX - prevX) / Math.max(dt, 1e-3);
  G.shake = Math.max(0, G.shake - dt * 3);
  box.position.x = G.boxX + (REDUCED ? 0 : Math.sin(G.t * 70) * 0.12 * G.shake);
  if (G.mode !== 'end') box.rotation.z = THREE.MathUtils.clamp(-G.vx * 0.018, -0.3, 0.3);
  const fxOn = fx.step(dt) || performance.now() < fxUntil;
  if (fxOn && fx.rays.visible) fx.rays.rotation.z = Math.sin(G.t * 0.5) * 0.08;
  if (ticket.visible && !REDUCED) ticket.position.x = Math.sin(G.t * 1.2) * 0.04;
  if (G.mode === 'end') placeReveal();
  // items
  for (const it of pool) {
    if (!it.live) continue;
    if (it.state === 'fall') {
      it.y -= it.v * dt;
      it.x += Math.sin(G.t * 2 + it.sway) * 0.15 * dt;
      if (it.kind !== 'burnt') it.inner.rotation.y += it.spin * dt * (it.kind === 'ruby' ? 1.6 : 1);
      else {
        it.inner.rotation.x += it.spin * dt * 0.6;
        it.inner.rotation.z += it.spin * dt * 0.4;
      }
      const top = boxTop();
      if (G.mode === 'play' && it.y < top + 0.25 && it.y > top - 0.6 && Math.abs(it.x - G.boxX) < boxW * 0.46)
        catchItem(it);
      else if (it.y < -world.hh - 1.5) {
        if (it.kind === 'burnt' && G.mode === 'play') G.dodged++;
        free(it);
      }
    } else if (it.state === 'in') {
      it.y += (boxTop() - 0.1 - it.y) * 0.4;
      it.x += (G.boxX - it.x) * 0.4;
    } else if (it.state === 'bounce') {
      it.v += 18 * dt;
      it.y -= it.v * dt;
      it.x += it.vx * dt;
      it.inner.rotation.z += 6 * dt;
      if (it.y < -world.hh - 1.5) free(it);
    }
    it.obj.position.set(it.x, it.y, 0);
  }
  const sig = rectSig(stageEl) + G.t; // the game is always moving while visible
  const draw = needsDraw(sig);
  if (draw) renderView(stageEl, scene, camera);
  frameSample(draw);
}

/* ------------------------------------------------------------------ input */
const keys = { left: false, right: false };
function pointerX(e) {
  const r = stageEl.getBoundingClientRect();
  G.targetX = (((e.clientX - r.left) / r.width) * 2 - 1) * world.hw;
}
function bindInput() {
  const pm = (e) => {
    if (G.mode === 'play' || e.pointerType === 'mouse') pointerX(e);
  };
  const pd = (e) => {
    if (G.mode === 'play') {
      pointerX(e);
      stageEl.setPointerCapture?.(e.pointerId);
    }
  };
  const kd = (e) => {
    if (G.mode !== 'play') return;
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      keys.left = true;
      e.preventDefault();
    }
    if (e.key === 'ArrowRight' || e.key === 'd') {
      keys.right = true;
      e.preventDefault();
    }
  };
  const ku = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  };
  const rs = () => measure();
  stageEl.addEventListener('pointermove', pm);
  stageEl.addEventListener('pointerdown', pd);
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  addEventListener('resize', rs);
  return () => {
    stageEl.removeEventListener('pointermove', pm);
    stageEl.removeEventListener('pointerdown', pd);
    removeEventListener('keydown', kd);
    removeEventListener('keyup', ku);
    removeEventListener('resize', rs);
  };
}

/* ------------------------------------------------------------------ screens */
let lenisRef = null,
  promo = null;
function show(name) {
  for (const [k, el] of Object.entries(els.screens)) {
    if (!el) continue;
    const on = k === name;
    el.inert = !on;
    el.setAttribute('aria-hidden', String(!on));
    if (on) {
      gsap.set(el, { display: 'flex' });
      gsap.fromTo(
        el.querySelectorAll('.js-in'),
        { y: 30, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' },
      );
      gsap.to(el, { autoAlpha: 1, duration: 0.3 });
    } else gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: () => gsap.set(el, { display: 'none' }) });
  }
}
async function startRound() {
  sfx.unlock(); // the Start tap lets the browser play sound
  resetReveal();
  pool.forEach(free);
  pile.forEach((c) => (c.visible = false));
  const from = { s: box.scale.x, y: box.position.y };
  Object.assign(G, { mode: 'count', score: 0, caught: 0, dodged: 0, time: ROUND, spawnT: 0.3 });
  const to = gameBox(stageEl.getBoundingClientRect());
  gsap.to(from, {
    s: to.s,
    y: to.y,
    duration: REDUCED ? 0 : 0.7,
    ease: 'power3.inOut',
    onUpdate: () => {
      box.scale.setScalar(from.s);
      box.position.y = from.y;
    },
  }); // the box takes its place
  gsap.to(lid.rotation, { x: lid.userData.open, duration: 0.4 });
  bumpScore();
  els.time.textContent = ROUND;
  els.ring.style.strokeDashoffset = '0';
  show('hud');
  // the game fills the screen while you play
  const top = stageEl.getBoundingClientRect().top + scrollY;
  lenisRef ? lenisRef.scrollTo(top, { immediate: true, force: true }) : scrollTo(0, top);
  stageEl.style.touchAction = 'none';
  lenisRef?.stop();
  const c = els.count;
  for (const n of ['3', '2', '1', 'Go!']) {
    c.textContent = n;
    await gsap
      .timeline()
      .fromTo(c, { scale: 1.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'back.out(2)' })
      .to(c, { autoAlpha: 0, scale: 0.7, duration: 0.3, delay: n === 'Go!' ? 0.1 : 0.25 });
    if (G.mode !== 'count') return; // left the page mid-countdown
  }
  G.mode = 'play';
  G.spawnT = 0;
  G.startAt = performance.now();
}
/* ------------------------------------------------------------------ the reward: it comes out of the box */
let fxUntil = 0;
async function endRound() {
  G.mode = 'end';
  stageEl.style.touchAction = '';
  lenisRef?.start();
  show('none');
  // clear the sky
  pool.forEach((it) => {
    if (it.live && it.state !== 'in')
      gsap.to(it.inner.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => free(it) });
  });
  const promoP = claimPromo(G.score); // issued while the box is sealed
  const D = REDUCED ? 0.2 : 1;
  const s0 = box.scale.x,
    s1 = s0 * 1.28,
    cy = -world.hh * (isTouch ? 0.34 : 0.3);
  // 1. the box glides to the centre, the lid closes, it shakes with anticipation
  await gsap
    .timeline()
    .to(G, { boxX: 0, duration: 0.8 * D, ease: 'power3.inOut' }, 0)
    .to(box.position, { y: cy, duration: 0.8 * D, ease: 'power3.inOut' }, 0)
    .to(box.scale, { x: s1, y: s1, z: s1, duration: 0.8 * D, ease: 'power3.inOut' }, 0)
    .to(box.rotation, { z: 0, duration: 0.4 }, 0)
    .to(lid.rotation, { x: 0.02, duration: 0.45 * D, ease: 'power3.in' }, 0.3 * D)
    .to(box.rotation, { z: 0.07, duration: 0.05, yoyo: true, repeat: REDUCED ? 1 : 11, ease: 'sine.inOut' }, 0.85 * D)
    .to(box.position, { y: cy + 0.35, duration: 0.22, ease: 'power2.out' }, 1.45 * D);
  promo = await promoP;
  const data = ticketData({ ...promo, score: G.score });
  ticket.material.map?.dispose();
  ticket.material.map = ticketTexture(data);
  ticket.material.needsUpdate = true;
  // 2. it bursts open: glow, rays, sparkles — and the ticket rises out of it
  const rim = new THREE.Vector3(0, cy + 0.3 * s1, 0);
  const W = Math.min(world.hw * (isTouch ? 1.8 : 1.45), 6.2),
    H = W * RATIO;
  const topY = Math.min(world.hh - H / 2 - (isTouch ? 1.6 : 1.2), rim.y + H / 2 + (isTouch ? 1.2 : 0.9));
  ticket.visible = true;
  ticket.position.set(0, cy + 0.02, -0.2);
  ticket.scale.setScalar(W * 0.28);
  ticket.rotation.set(-1.25, 0, 0.25);
  fx.glow.position.copy(rim);
  fx.rays.position.copy(rim).setZ(-1.2);
  fx.light.position.copy(rim).setY(rim.y + 0.4);
  fxUntil = performance.now() + 6000;
  sfx.play('ruby');
  await gsap
    .timeline()
    .to(box.position, { y: cy, duration: 0.4, ease: 'bounce.out' }, 0)
    .to(lid.rotation, { x: lid.userData.open - 0.2, duration: 0.6, ease: 'back.out(3)' }, 0.04)
    .fromTo(fx.glow.scale, { x: 0.5, y: 0.5 }, { x: W * 1.4, y: W * 1.4, duration: 0.9, ease: 'expo.out' }, 0.08)
    .fromTo(fx.glow.material, { opacity: 0 }, { opacity: 0.95, duration: 0.25 }, 0.08)
    .fromTo(fx.rayMat, { opacity: 0 }, { opacity: 0.5, duration: 0.6 }, 0.15)
    .fromTo(fx.rays.scale, { x: 0.3, y: 0.2 }, { x: W / 3.2, y: W / 4, duration: 1.4, ease: 'expo.out' }, 0.1)
    .fromTo(fx.light, { intensity: 0 }, { intensity: 40, duration: 0.3 }, 0.08)
    .add(() => fx.burst(rim, Math.max(0.7, W / 5)), 0.12)
    .to(ticket.material, { opacity: 1, duration: 0.15 }, 0.2)
    .to(ticket.position, { y: topY, z: 0.6, duration: 1.5 * D, ease: 'expo.out' }, 0.2)
    .to(ticket.scale, { x: W, y: W, z: W, duration: 1.5 * D, ease: 'expo.out' }, 0.2)
    .to(ticket.rotation, { x: 0, z: -0.03, duration: 1.6 * D, ease: 'expo.out' }, 0.2)
    .to(fx.glow.material, { opacity: 0.55, duration: 1.2 }, 1.0)
    .to(fx.light, { intensity: 14, duration: 1.2 }, 1.0);
  // 3. the readable, copyable ticket takes the 3D card's exact place
  handoff(data);
}
function screenRectOf(mesh) {
  const r = stageEl.getBoundingClientRect(),
    v = new THREE.Vector3();
  const pts = [
    [-0.5, -RATIO / 2],
    [0.5, -RATIO / 2],
    [0.5, RATIO / 2],
    [-0.5, RATIO / 2],
  ].map(([x, y]) => {
    v.set(x, y, 0).applyMatrix4(mesh.matrixWorld).project(camera);
    return [(v.x * 0.5 + 0.5) * r.width, (-v.y * 0.5 + 0.5) * r.height];
  });
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}
function placeReveal() {
  if (!ticket.visible && els.reveal.dataset.on !== 'true') return;
  ticket.updateMatrixWorld();
  const q = screenRectOf(ticket);
  Object.assign(els.card.style, {
    left: `${q.left}px`,
    top: `${q.top}px`,
    width: `${q.width}px`,
    height: `${q.width * RATIO}px`,
  });
  els.after.style.top = `${q.top + q.width * RATIO + 18}px`;
}
function handoff(data) {
  ticket.rotation.set(0, 0, 0); // flat to the screen so the HTML card lines up exactly
  els.card.innerHTML = ticketHTML(data); // the code exists in the page only from this moment
  els.reveal.dataset.on = 'true';
  els.reveal.inert = false;
  els.reveal.setAttribute('aria-hidden', 'false');
  placeReveal();
  const copy = els.card.querySelector('.js-copy');
  copy.addEventListener('click', copyCode);
  gsap
    .timeline()
    .set(els.reveal, { display: 'block', autoAlpha: 1 })
    .fromTo(els.card, { autoAlpha: 0, rotation: -1.7 }, { autoAlpha: 1, rotation: -1.7, duration: 0.18 })
    .to(
      ticket.material,
      {
        opacity: 0,
        duration: 0.18,
        onComplete: () => {
          ticket.visible = false;
        },
      },
      '<',
    )
    .to(els.card, { rotation: 0, duration: 0.6, ease: 'back.out(2)' })
    .fromTo(
      els.after.children,
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, stagger: 0.07, duration: 0.6, ease: 'expo.out' },
      '<0.05',
    );
  els.live.textContent = `Reward unlocked: ${promo.percent}% off your next order. Your code is ${promo.code}.`;
  copy.focus({ preventScroll: true });
}
async function copyCode() {
  const code = promo?.code;
  if (!code) return;
  const btn = els.card.querySelector('.js-copy'),
    codeEl = els.card.querySelector('.js-code');
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    const r = document.createRange();
    r.selectNodeContents(codeEl);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    document.execCommand?.('copy');
  }
  btn.innerHTML = `Copied ${icon('check', 'size-4')}`;
  gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' });
  els.toast.textContent = `Code ${code} copied — paste it at checkout.`;
  gsap.fromTo(els.toast, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' });
  gsap.to(els.toast, { autoAlpha: 0, duration: 0.4, delay: 3.2 });
}
function resetReveal() {
  gsap.killTweensOf([els.card, els.reveal]);
  els.reveal.dataset.on = 'false';
  els.reveal.inert = true;
  els.reveal.setAttribute('aria-hidden', 'true');
  gsap.set(els.reveal, { display: 'none' });
  els.card.innerHTML = '';
  ticket.visible = false;
  ticket.material.opacity = 0;
  fx.reset();
  box.rotation.z = 0;
  measure();
}

/* sound on/off */
function paintSound() {
  const on = sfx.isEnabled();
  els.sound.setAttribute('aria-pressed', String(on));
  els.sound.setAttribute('aria-label', on ? 'Sound on — turn off' : 'Sound off — turn on');
  els.sound.dataset.on = String(on);
}

/* ------------------------------------------------------------------ lifecycle */
let ctx = null,
  cleanup = [];
export async function init(container, { setLoad, lenis, textDone = false } = {}) {
  // textDone: already on screen with a snapshot (light.js)
  lenisRef = lenis;
  stageEl = container.querySelector('.js-stage');
  const q = (s) => container.querySelector(s);
  els = {
    score: q('.js-score'),
    time: q('.js-time'),
    ring: q('.js-ring'),
    next: q('.js-next'),
    tier: q('.js-tier'),
    meter: q('.js-meter'),
    count: q('.js-count'),
    fx: q('.js-fx'),
    flash: q('.js-flash'),
    live: q('.js-live'),
    sound: q('.js-sound'),
    startBtn: q('.js-start-main'),
    info: q('.js-info'),
    reveal: q('.js-reveal'),
    card: q('.js-card'),
    after: q('.js-after'),
    toast: q('.js-toast'),
    screens: { start: q('.js-screen-start'), hud: q('.js-screen-hud') },
  };
  sfx.preload(); // fetch the three sounds now; they decode on the first tap
  if (!built) await build(setLoad);
  shared.game = { G, pool, box, free };
  showCanvas(true);
  Object.assign(G, { mode: 'idle', boxX: 0, targetX: 0, last: 0 });
  measure();
  pool.forEach(free);
  pile.forEach((c) => (c.visible = false));
  lid.rotation.x = lid.userData.open;
  resetReveal();
  gsap.set(els.screens.hud, { display: 'none', autoAlpha: 0 });
  els.screens.hud.inert = true;
  const onStart = () => startRound();
  const onSound = () => {
    sfx.setEnabled(!sfx.isEnabled());
    if (sfx.isEnabled()) {
      sfx.unlock().then(() => sfx.play('coin'));
    }
    paintSound();
  };
  container.querySelectorAll('.js-start').forEach((b) => b.addEventListener('click', onStart));
  els.sound.addEventListener('click', onSound);
  paintSound();
  const onResize = () => placeReveal();
  addEventListener('resize', onResize);
  cleanup = [
    bindInput(),
    () => container.querySelectorAll('.js-start').forEach((b) => b.removeEventListener('click', onStart)),
    () => els.sound.removeEventListener('click', onSound),
    () => removeEventListener('resize', onResize),
  ];
  let hero;
  ctx = gsap.context(() => {
    if (textDone) return;
    hero = textTimeline(els.screens.start);
    scrollText(container, { skip: [q('.game')] });
  }, container);
  gsap.ticker.add(tick);
  if (textDone) return { intro: gsap.timeline({ paused: true }) };
  const intro = gsap
    .timeline({ paused: true })
    .add(hero.play(), 0)
    .fromTo(box.position, { y: -world.hh - 3 }, { y: box.position.y, duration: 1.2, ease: 'expo.out' }, 0.2);
  return { intro };
}
export function destroy() {
  G.mode = 'idle';
  stageEl && (stageEl.style.touchAction = '');
  lenisRef?.start();
  ctx?.revert();
  ctx = null;
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  showCanvas(false);
}
/* test hook: drop a specific item right above the box */
function drop(kind, big = false) {
  const it = pool.find((p) => !p.live && p.kind === kind);
  if (!it) return;
  it.live = true;
  it.state = 'fall';
  it.obj.visible = true;
  it.big = big;
  it.inner.scale.setScalar(1);
  it.x = G.boxX;
  it.y = boxTop() + 1.2;
  it.v = 6;
  it.spin = 2;
  it.sway = 0;
}
export const debug = {
  drop,
  sfx,
  get promo() {
    return promo;
  },
  get ticket() {
    return ticket;
  },
  finish: () => {
    G.startAt -= ROUND * 1000;
  },
  G,
  get pool() {
    return pool;
  },
  world,
  startRound,
  endRound,
  get box() {
    return box;
  },
};
