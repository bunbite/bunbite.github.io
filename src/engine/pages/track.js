/* Track order: the BUNBITE town in 3D, a route that draws itself from the shop to your door, and a
   scooter that rides it as the order moves through Confirmed -> Preparing -> Out for delivery -> Delivered.
   All data comes from services.watchOrder(), so live GPS can replace the demo without touching this file. */
import { icon } from '@/engine/core/icon';
import * as THREE from 'three';
import {
  getGL,
  loadGLB,
  blobShadow,
  isTouch,
  LITE,
  perf,
  frameSample,
  needsDraw,
  renderView,
  rectSig,
  studioLights,
  showCanvas,
} from '@/engine/three/gl';
import { textTimeline, scrollText } from '@/engine/core/text';
import { getOrder, watchOrder, reorder, flowOf, TYPES } from '@/services/shop';
import { money } from '@/data/menu';
import { openBag } from '@/engine/shop/bag';
import { itemsHTML, whereOf, billHTML, couponHTML, copyCode } from '@/engine/pages/orders';
import { mountChat } from '@/engine/shop/chat';
import { mountTip } from '@/engine/shop/tip';
import { esc } from '@/engine/shop/allergy';
import { project } from '@/data/geo';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (p, h = 0) => new THREE.Vector3(p[0], h, -p[1]); // town map (x east, y north) -> three
const LANE = 0.6; // keep left (India): ride 0.6 units left of the centre line

/* ------------------------------------------------------------------ scene (built once, kept between visits) */
let renderer,
  scene,
  camera,
  world,
  town,
  pins = {},
  scooter,
  ringShop,
  confetti,
  built = false;
async function build(onProgress) {
  renderer = getGL().renderer;
  scene = new THREE.Scene();
  scene.environment = getGL().env;
  scene.environmentIntensity = 0.55;
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  const key = studioLights(scene, { shadow: 0, key: 2.2 });
  key.position.set(-30, 50, 25);
  world = new THREE.Group();
  scene.add(world);
  const [tg, pg] = await Promise.all([
    loadGLB(`models/town${LITE ? '-mobile' : ''}.glb`, onProgress),
    loadGLB('models/props.glb'),
  ]);
  town = tg.scene.clone(true);
  town.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    m.envMapIntensity = 0.45;
    if (o.name.includes('plain')) m.roughness = Math.min(m.roughness, 0.6);
  });
  world.add(town);
  const prop = (n) => {
    const o = pg.scene.getObjectByName(n).clone(true);
    o.traverse((c) => {
      if (c.isMesh) c.castShadow = false;
    });
    return o;
  };
  pins.shop = new THREE.Group().add(prop('prop_pin_shop'));
  pins.home = new THREE.Group().add(prop('prop_pin_home'));
  for (const k of ['shop', 'home']) {
    const p = pins[k];
    p.scale.setScalar(1.5);
    p.add(blobShadow(1.2));
    world.add(p);
  }
  scooter = new THREE.Group();
  const sm = prop('prop_scooter');
  sm.scale.setScalar(isTouch ? 1.15 : 1.0);
  scooter.add(sm);
  const sb = blobShadow(2.2);
  sb.scale.set(1, 0.6, 1);
  scooter.add(sb);
  world.add(scooter);
  // pulsing ring at the shop while the kitchen works
  ringShop = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.0, 48),
    new THREE.MeshBasicMaterial({ color: 0xc8231b, transparent: true, opacity: 0, depthWrite: false }),
  );
  ringShop.rotation.x = -Math.PI / 2;
  world.add(ringShop);
  confetti = makeConfetti();
  world.add(confetti.group);
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  built = true;
}

/* ------------------------------------------------------------------ route: offset to the left lane, rounded corners */
function lanePath(points) {
  // points in town units; offset every segment to the left of travel, mitre the joins
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      a = points[i - 1],
      b = points[i + 1];
    const dir = (u, v) => {
      const dx = v[0] - u[0],
        dy = v[1] - u[1],
        l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    };
    const nIn = a ? dir(a, p) : null,
      nOut = b ? dir(p, b) : null;
    const left = (d) => [-d[1], d[0]];
    let n;
    if (nIn && nOut) {
      const l1 = left(nIn),
        l2 = left(nOut);
      const m = [l1[0] + l2[0], l1[1] + l2[1]];
      const ml = Math.hypot(...m) || 1;
      const cos = (l1[0] * m[0] + l1[1] * m[1]) / ml;
      n = [m[0] / ml / Math.max(0.35, cos), m[1] / ml / Math.max(0.35, cos)];
    } else n = left(nIn || nOut);
    out.push([p[0] + n[0] * LANE, p[1] + n[1] * LANE]);
  }
  return out;
}
function roundedCurve(pts, r = 1.1, h = 0.07) {
  const path = new THREE.CurvePath();
  const P = pts.map((p) => V(p, h));
  let prev = P[0];
  for (let i = 1; i < P.length - 1; i++) {
    const c = P[i],
      dIn = c.clone().sub(P[i - 1]),
      dOut = P[i + 1].clone().sub(c);
    const rr = Math.min(r, dIn.length() / 2, dOut.length() / 2);
    const a = c.clone().addScaledVector(dIn.normalize(), -rr),
      b = c.clone().addScaledVector(dOut.normalize(), rr);
    if (prev.distanceTo(a) > 1e-3) path.add(new THREE.LineCurve3(prev, a));
    path.add(new THREE.QuadraticBezierCurve3(a, c, b));
    prev = b;
  }
  path.add(new THREE.LineCurve3(prev, P[P.length - 1]));
  return path;
}

let curve = null,
  tubeAhead = null,
  tubeBehind = null,
  tubeSegs = 0,
  radial = 8;
const R_TUBE = 0.14;
function setRoute(order) {
  for (const t of [tubeAhead, tubeBehind])
    if (t) {
      world.remove(t);
      t.geometry.dispose();
    }
  const shopP = project([order.shop.lat, order.shop.lng]),
    homeP = project([order.customer.lat, order.customer.lng]);
  const road = lanePath(order.route.map(project));
  curve = roundedCurve([shopP, ...road, homeP]);
  tubeSegs = Math.max(120, Math.round(curve.getLength() * 8));
  const geo = new THREE.TubeGeometry(curve, tubeSegs, R_TUBE, radial, false);
  tubeAhead = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: 0xc8231b, emissive: 0xc8231b, emissiveIntensity: 0.35, roughness: 0.4 }),
  );
  tubeBehind = new THREE.Mesh(
    geo.clone(),
    new THREE.MeshStandardMaterial({
      color: 0x141110,
      roughness: 0.6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  world.add(tubeAhead, tubeBehind);
  // pins stand on the pavement just beside each door, where the camera (from the south-east) can see them
  pins.shop.position.copy(V([shopP[0] + 0.25, shopP[1] + 1.25], 0.07));
  pins.home.position.copy(V([homeP[0] - 0.25, homeP[1] - 1.4], 0.07));
  ringShop.position.copy(V(shopP, 0.09)).add(new THREE.Vector3(0.9, 0, 0));
  // frame: the whole journey with some air
  const pts = curve.getSpacedPoints(48);
  const box = new THREE.Box3().setFromPoints(pts);
  frame.center.copy(box.getCenter(new THREE.Vector3()));
  frame.size = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) + 6;
  // what must stay on screen: the route, the pins with their labels, a little air around them
  fitPts = [
    ...pts,
    ...['shop', 'home'].flatMap((k) => [
      pins[k].position.clone().setY(4.6),
      pins[k].position.clone().add(new THREE.Vector3(1.5, 0, 1.5)),
      pins[k].position.clone().add(new THREE.Vector3(-1.5, 0, -1.5)),
    ]),
  ];
  fitKey = '';
}
/** route [0..1] -> index range for drawRange */
const idx = (u) => Math.round(THREE.MathUtils.clamp(u, 0, 1) * tubeSegs) * radial * 6;

/* ------------------------------------------------------------------ confetti for the delivery moment */
function makeConfetti() {
  const group = new THREE.Group();
  const bits = [];
  const cols = [0xc8231b, 0xf2b32a, 0x1f4a33, 0xf4ecdd];
  const geo = new THREE.PlaneGeometry(0.16, 0.26);
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: cols[i % 4], side: THREE.DoubleSide, transparent: true }),
    );
    m.visible = false;
    group.add(m);
    bits.push({ m, v: new THREE.Vector3(), s: new THREE.Vector3() });
  }
  let t = -1;
  return {
    group,
    burst(at) {
      t = 0;
      bits.forEach((b) => {
        b.m.position.copy(at).add(new THREE.Vector3(0, 2.6, 0));
        b.m.visible = true;
        b.m.material.opacity = 1;
        b.v.set((Math.random() - 0.5) * 7, 5 + Math.random() * 6, (Math.random() - 0.5) * 7);
        b.s.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      });
    },
    step(dt) {
      if (t < 0) return false;
      t += dt;
      bits.forEach((b) => {
        b.v.y -= 14 * dt;
        b.v.multiplyScalar(0.985);
        b.m.position.addScaledVector(b.v, dt);
        b.m.rotation.x += b.s.x * dt;
        b.m.rotation.y += b.s.y * dt;
        b.m.material.opacity = Math.max(0, 1 - Math.max(0, t - 1.6) / 0.8);
      });
      if (t > 2.6) {
        t = -1;
        bits.forEach((b) => (b.m.visible = false));
      }
      return true;
    },
  };
}

/* ------------------------------------------------------------------ camera: frames the trip, follows the rider; drag to look around */
const frame = { center: new THREE.Vector3(), size: 30 };
const cam = { az: 0.3, pol: 0.88, dist: 60, target: new THREE.Vector3(), userAz: 0, userPol: 0, zoom: 1, follow: 0 };
/* distance at which every point of the trip (plus the pins' heads) fits inside the box, found by bisection */
const fitCam = new THREE.PerspectiveCamera(30, 1, 0.5, 400),
  fp = new THREE.Vector3();
let fitKey = '',
  fitVal = 60,
  fitPts = [];
function fitDist(aspect, target = frame.center, az = cam.az + cam.userAz, pol = cam.pol + cam.userPol) {
  const key = [
    aspect.toFixed(3),
    az.toFixed(3),
    pol.toFixed(3),
    target.x.toFixed(1),
    target.z.toFixed(1),
    fitPts.length,
  ].join();
  if (key === fitKey) return fitVal;
  fitCam.fov = camera.fov;
  fitCam.aspect = aspect;
  fitCam.updateProjectionMatrix();
  const mx = aspect < 1 ? 0.8 : 0.78,
    my = aspect < 1 ? 0.8 : 0.72;
  let lo = 5,
    hi = 260;
  for (let i = 0; i < 16; i++) {
    const d = (lo + hi) / 2;
    fitCam.position.set(
      target.x + Math.sin(az) * Math.sin(pol) * d,
      Math.cos(pol) * d,
      target.z + Math.cos(az) * Math.sin(pol) * d,
    );
    fitCam.lookAt(target);
    fitCam.updateMatrixWorld();
    const ok = fitPts.every((p) => {
      fp.copy(p).project(fitCam);
      return Math.abs(fp.x) <= mx && Math.abs(fp.y) <= my && fp.z < 1;
    });
    ok ? (hi = d) : (lo = d);
  }
  fitKey = key;
  fitVal = hi;
  return hi;
}
const baseAz = () => (camera.aspect < 0.95 ? -0.62 : 0.3);
function placeCamera(dt) {
  cam.az += (baseAz() - cam.az) * 0.2;
  const k = 1 - Math.pow(0.0025, dt); // smooth follow
  const rider = scooter.position;
  const tx = frame.center.x + (rider.x - frame.center.x) * cam.follow * 0.6;
  const tz = frame.center.z + (rider.z - frame.center.z) * cam.follow * 0.6;
  cam.target.x += (tx - cam.target.x) * k;
  cam.target.z += (tz - cam.target.z) * k;
  const dist = fitDist(camera.aspect) * (1 - cam.follow * 0.18) * cam.zoom;
  cam.dist += (dist - cam.dist) * k;
  const az = cam.az + cam.userAz,
    pol = THREE.MathUtils.clamp(cam.pol + cam.userPol, 0.55, 1.1);
  camera.position.set(
    cam.target.x + Math.sin(az) * Math.sin(pol) * cam.dist,
    Math.cos(pol) * cam.dist,
    cam.target.z + Math.cos(az) * Math.sin(pol) * cam.dist,
  );
  camera.lookAt(cam.target);
}

/* ------------------------------------------------------------------ per frame */
const S = { reveal: 0, progress: 0, shown: 0, status: 'confirmed', bob: 0 };
let mapEl = null,
  t0 = performance.now(),
  last = performance.now(),
  labels = {};
const tmp = new THREE.Vector3();
function tick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - t0) / 1000;
  if (!curve) return;
  // ease the rider toward the reported progress (GPS updates arrive in steps)
  S.shown += (S.progress - S.shown) * (1 - Math.pow(0.02, dt));
  const u = S.status === 'delivered' ? 1 : S.status === 'out' ? S.shown : 0;
  const p = curve.getPointAt(u),
    tan = curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)));
  scooter.position
    .copy(p)
    .setY(0.02 + (S.status === 'out' && !REDUCED && !perf.low ? Math.abs(Math.sin(t * 9)) * 0.03 : 0));
  const head = Math.atan2(-tan.z, tan.x);
  scooter.rotation.y = S.status === 'out' ? head : S.status === 'delivered' ? Math.PI : 0;
  // route: travelled part dims, the rest stays ketchup; `reveal` draws it on at the start
  const from = idx(u),
    to = idx(S.reveal);
  tubeAhead.geometry.setDrawRange(Math.min(from, to), Math.max(0, to - from));
  tubeBehind.geometry.setDrawRange(0, Math.min(from, to));
  tubeBehind.visible = from > 0;
  // pins: face the camera, gentle float
  for (const [k, pin] of Object.entries(pins)) {
    pin.children[0].position.y = 0.55 + (REDUCED || perf.low ? 0 : Math.sin(t * 2 + (k === 'home' ? 1.4 : 0)) * 0.12);
    pin.children[0].rotation.y = Math.atan2(camera.position.x - pin.position.x, camera.position.z - pin.position.z);
  }
  // kitchen pulse
  if ((S.status === 'preparing' || S.status === 'confirmed') && !perf.low) {
    const q = (t * 0.7) % 1;
    ringShop.scale.setScalar(1 + q * 2.2);
    ringShop.material.opacity = (1 - q) * 0.55;
  } else ringShop.material.opacity = 0;
  const confettiOn = confetti.step(dt);
  cam.follow += ((S.status === 'out' ? 1 : 0) - cam.follow) * (1 - Math.pow(0.1, dt));
  if (!drag.on) {
    cam.userAz *= 1 - (1 - Math.pow(0.4, dt)) * (now - drag.at > 2500 ? 1 : 0);
    cam.userPol *= 1 - (1 - Math.pow(0.4, dt)) * (now - drag.at > 2500 ? 1 : 0);
  }
  placeCamera(dt);
  // html labels above the pins
  for (const [k, el] of Object.entries(labels)) {
    tmp.copy(pins[k].position).setY(4.1).project(camera);
    const r = mapEl.getBoundingClientRect();
    el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * r.width}px, ${(-tmp.y * 0.5 + 0.5) * r.height}px) translate(-50%, -100%)`;
    el.style.opacity = tmp.z < 1 ? 1 : 0;
  }
  const sig =
    rectSig(mapEl) +
    camera.position.x * 3 +
    camera.position.z * 5 +
    camera.position.y * 7 +
    u * 11 +
    S.reveal * 13 +
    ringShop.material.opacity * 17 +
    (confettiOn ? t : 0) +
    (REDUCED || perf.low ? 0 : t * 0.001);
  const draw = needsDraw(sig);
  if (draw) renderView(mapEl, scene, camera);
  frameSample(draw);
}

/* drag to look around (snaps back after a moment); disabled on touch so the page still scrolls */
const drag = { on: false, x: 0, y: 0, at: 0 };
function bindDrag(el) {
  if (isTouch) return () => {};
  const down = (e) => {
    drag.on = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    el.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.on) return;
    cam.userAz = THREE.MathUtils.clamp(cam.userAz - (e.clientX - drag.x) * 0.005, -0.9, 0.9);
    cam.userPol = THREE.MathUtils.clamp(cam.userPol - (e.clientY - drag.y) * 0.004, -0.3, 0.2);
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.at = performance.now();
  };
  const up = () => {
    drag.on = false;
    drag.at = performance.now();
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}

/* ------------------------------------------------------------------ panel */
const fmtTime = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const dotted = (a, b) => `${a}<span class="whitespace-nowrap">${b}<span class="dot">.</span></span>`;
const TITLES = {
  ready: dotted('Ready for ', 'you'),
  collected: dotted('Picked ', 'up'),
  served: dotted('', 'Served'),
  cancelled: dotted('', 'Cancelled'),
  confirmed: 'Order <span class="whitespace-nowrap">confirmed<span class="dot">.</span></span>',
  preparing: 'In the <span class="whitespace-nowrap">kitchen<span class="dot">.</span></span>',
  out: 'On its <span class="whitespace-nowrap">way<span class="dot">.</span></span>',
  delivered: '<span class="whitespace-nowrap">Delivered<span class="dot">.</span></span>',
};
let els = {},
  unwatch = null,
  order = null,
  lastStatus = null,
  titleTl = null,
  chat = null,
  tip = null,
  talk = null;

const CIRCLE = {
  confirmed: 'check',
  preparing: 'skillet',
  out: 'two_wheeler',
  delivered: 'home',
  ready: 'storefront',
  collected: 'check',
  served: 'table_restaurant',
};
function renderOrder() {
  const ride = order.type === 'delivery',
    flow = flowOf(order),
    [wl, wt] = whereOf(order);
  els.id.textContent = order.id;
  els.items.innerHTML = itemsHTML(order);
  els.bill.innerHTML = billHTML(order);
  els.total.textContent = money(order.total);
  els.from.textContent = order.shop.address;
  els.to.textContent = wt;
  els.toLabel.textContent = ride ? order.customer.label || 'Home' : wl;
  els.fromRow.hidden = !ride;
  els.kind.textContent = TYPES[order.type] || 'Delivery';
  if (labels.home) labels.home.textContent = `You · ${order.customer.label || 'Home'}`;
  // the steps of this kind of order
  els.steps.forEach((li, i) => {
    const s = flow[i];
    li.hidden = !s;
    if (!s) return;
    li.querySelector('.js-step-label').textContent = s.label;
    li.querySelector('.js-step-icon use')?.setAttribute('href', `#ms-${CIRCLE[s.key]}`);
  });
  els.riderRow.hidden = !ride || !order.rider;
  if (order.rider) {
    const r = order.rider;
    els.riderInitial.textContent = r.name[0];
    els.rider.textContent = r.name;
    els.vehicle.innerHTML = `${esc(r.vehicle || '')}${r.rating ? ` · ${icon('star-fill', 'size-[1.1em] text-mustard')} ${esc(String(r.rating))}` : ''}`;
    els.call.hidden = !r.phone;
    els.call.href = `tel:${String(r.phone || '').replace(/[^\d+]/g, '')}`;
    els.call.setAttribute('aria-label', `Call ${r.name}`);
  }
  els.distance.textContent =
    ride && order.distanceM
      ? `${(order.distanceM / 1609.34).toFixed(1)} miles`
      : `${order.items.reduce((a, l) => a + l.qty, 0)} items`;
  els.demo.hidden = order.auto === false;
  els.replay.hidden = order.auto === false || !ride;
  paintReward();
}
let shownReward = null;
function paintReward() {
  const c = order.rewardCoupon;
  if ((c?.code || null) === shownReward) return;
  shownReward = c?.code || null;
  els.reward.innerHTML = c
    ? `<p class="mb-2 font-display text-[26px] leading-none uppercase">You earned a reward</p>${couponHTML(c)}`
    : '';
  if (c) gsap.fromTo(els.reward, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' });
}
let riderId = null;
function onState(st, o, c) {
  if (!els.steps) return;
  if (o.rider && o.rider.id !== riderId) {
    riderId = o.rider.id;
    renderOrder();
    talk?.();
  }
  chat?.update(c, st);
  tip?.update(st);
  paintReward();
  if (!els.demo.hidden && o.auto === false) {
    els.demo.hidden = true;
    els.replay.hidden = true;
  }
  S.status = st.status;
  S.progress = st.progress;
  const gone = st.status === 'cancelled';
  els.etaRow.hidden = gone;
  const ready = st.status === 'ready';
  els.eta.textContent = ready ? 'Now' : String(st.etaMinutes);
  els.etaUnit.hidden = ready;
  els.etaLabel.textContent = st.over
    ? 'Done'
    : order.type === 'delivery'
      ? 'Estimated arrival'
      : order.type === 'pickup'
        ? 'Ready for you'
        : 'At your table';
  els.etaTime.textContent = st.over ? fmtTime(st.etaTime) : `${ready ? 'Since' : 'By'} ${fmtTime(st.etaTime)}`;
  els.bar.style.transform = `scaleX(${st.overall})`;
  els.steps.forEach((li, i) => {
    const s = st.steps[i];
    if (!s) return;
    li.dataset.state = s.done ? 'done' : s.active ? 'active' : 'todo';
    li.querySelector('.js-time').textContent = s.done || s.active ? fmtTime(s.at) : '—';
  });
  if (st.status !== lastStatus) {
    const first = lastStatus === null;
    lastStatus = st.status;
    els.note.textContent = st.note;
    swapTitle(TITLES[st.status], first);
    if (st.status === 'delivered' && !first && curve) {
      confetti.burst(pins.home.position);
      gsap.fromTo(
        pins.home.scale,
        { x: 1.5, y: 1.5, z: 1.5 },
        { x: 1.8, y: 1.8, z: 1.8, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' },
      );
    }
    els.live.textContent = `Status: ${st.label}`; // screen readers
  }
}
function swapTitle(html, first) {
  if (first) {
    els.title.innerHTML = html;
    return;
  }
  titleTl?.kill();
  gsap.to(els.title, {
    yPercent: -30,
    autoAlpha: 0,
    duration: 0.3,
    ease: 'power2.in',
    onComplete: () => {
      els.title._split?.revert();
      els.title.innerHTML = html;
      gsap.set(els.title, { yPercent: 0, autoAlpha: 1 });
      titleTl = textTimeline(els.title.parentElement.querySelector('.js-title-wrap') || els.title.parentElement);
      titleTl.play();
    },
  });
}

/* ------------------------------------------------------------------ lifecycle */
let ctx = null,
  cleanup = [];
export async function init(container, { setLoad, textDone = false } = {}) {
  // textDone: "no orders yet" is already on screen with a snapshot (light.js)
  mapEl = container.querySelector('.js-map');
  const q = (s) => container.querySelector(s);
  els = {
    id: q('.js-order-id'),
    items: q('.js-items'),
    from: q('.js-from'),
    to: q('.js-to'),
    rider: q('.js-rider'),
    vehicle: q('.js-vehicle'),
    distance: q('.js-distance'),
    eta: q('.js-eta'),
    etaUnit: q('.js-eta-unit'),
    etaTime: q('.js-eta-time'),
    bar: q('.js-bar'),
    steps: [...container.querySelectorAll('.js-step')],
    note: q('.js-note'),
    title: q('.js-title'),
    live: q('.js-live'),
    demo: q('.js-demo'),
    total: q('.js-total'),
    toLabel: q('.js-to-label'),
    riderInitial: q('.js-rider-initial'),
    riderRow: q('.js-rider-row'),
    call: q('.js-call'),
    fromRow: q('.js-from-row'),
    kind: q('.js-kind'),
    bill: q('.js-bill'),
    etaRow: q('.js-eta-row'),
    etaLabel: q('.js-eta-label'),
    reward: q('.js-reward'),
    replay: q('.js-replay'),
  };
  labels = { shop: q('.js-label-shop'), home: q('.js-label-home') };
  const at = new URLSearchParams(location.search),
    id = at.get('order'),
    key = at.get('k');
  let lost = null;
  const [o] = await Promise.all([
    getOrder(id, key).catch((e) => {
      lost = e;
      return null;
    }),
    built ? null : build(setLoad),
  ]);
  order = o;
  if (o && key) o.k = key;
  lastStatus = null;
  riderId = o?.rider?.id || null;
  shownReward = null;
  if (!els.steps) return {};
  showCanvas(true);
  // no such order (or no orders yet): say so — never show made-up tracking
  const missing = !order;
  q('.js-track-missing').classList.toggle('hidden', !missing);
  q('.js-track-missing').classList.toggle('flex', missing);
  q('.js-track-body').classList.toggle('hidden', missing);
  [pins.shop, pins.home, scooter, ringShop].forEach((m) => (m.visible = !missing));
  if (missing) {
    if (lost) {
      q('.js-missing-title').textContent = 'One moment.';
      q('.js-missing-text').textContent = lost.message;
    } else if (!id) {
      q('.js-missing-title').innerHTML =
        'No orders <span class="whitespace-nowrap">yet<span class="dot">.</span></span>';
      q('.js-missing-text').textContent = 'Place an order and follow it here — from the kitchen to your door.';
    }
    Object.values(labels).forEach((l) => (l.style.display = 'none'));
    return emptyState(container, textDone);
  }
  Object.values(labels).forEach((l) => (l.style.display = ''));
  renderOrder();
  const ride = order.type === 'delivery';
  pins.home.visible = scooter.visible = ride;
  labels.home.style.display = ride ? '' : 'none';
  ride ? setRoute(order) : setShop(order);
  S.reveal = 0;
  S.shown = 0;
  S.progress = 0;
  cam.target.copy(frame.center);
  cam.follow = 0;
  cam.userAz = 0;
  cam.userPol = 0;
  camera.aspect = mapEl.clientWidth / Math.max(1, mapEl.clientHeight);
  camera.updateProjectionMatrix();
  cam.dist = fitDist(camera.aspect) * 1.25;
  talk = ride
    ? () => {
        chat?.stop();
        tip?.stop?.();
        chat = mountChat(container, order, () => unwatch);
        tip = mountTip(q('.js-tip-box'), order, (n) => {
          Object.assign(order, n);
          renderOrder();
        });
      }
    : null;
  chat = tip = null;
  talk?.(); // again when the restaurant sends another rider
  unwatch = watchOrder(order, onState);
  if (debug.fast) unwatch.now();
  let hero;
  ctx = gsap.context(() => {
    hero = textTimeline(q('.track-panel'));
    scrollText(container, { skip: [q('.track-hero')] });
  }, container);
  cleanup = [bindDrag(mapEl)];
  const again = q('.js-reorder');
  const onReorder = () => {
    const { first } = reorder(order);
    openBag(first || undefined);
  };
  const onCopy = (e) => {
    const b = e.target.closest('.js-copy');
    if (b) copyCode(b);
  };
  container.addEventListener('click', onCopy);
  cleanup.push(() => container.removeEventListener('click', onCopy));
  again?.addEventListener('click', onReorder);
  cleanup.push(() => again?.removeEventListener('click', onReorder));
  const replay = q('.js-replay');
  // the same ride once more, only on this screen: the real order is not touched
  const onReplay = () => {
    unwatch.stop();
    chat?.stop();
    chat = null;
    const film = {
      ...order,
      auto: true,
      old: true,
      status: 'confirmed',
      placedAt: Date.now(),
      rewardCoupon: order.rewardCoupon,
    };
    unwatch = watchOrder(film, onState);
    lastStatus = null;
    S.shown = 0;
    gsap.fromTo(S, { reveal: 0 }, { reveal: 1, duration: 1.6, ease: 'power2.inOut' });
  };
  replay?.addEventListener('click', onReplay);
  cleanup.push(() => replay?.removeEventListener('click', onReplay));
  gsap.ticker.add(ride ? tick : shopTick);
  const intro = gsap
    .timeline({ paused: true })
    .add(hero.play(), 0)
    .fromTo(cam, { dist: cam.dist }, { dist: fitDist(camera.aspect), duration: 2.2, ease: 'expo.out' }, 0)
    .fromTo(world.position, { y: -3 }, { y: 0, duration: 1.6, ease: 'expo.out' }, 0)
    .to(S, { reveal: ride ? 1 : 0, duration: REDUCED ? 0.01 : 2.0, ease: 'power2.inOut' }, 0.5)
    .from(
      ride ? [pins.shop.scale, pins.home.scale] : [pins.shop.scale],
      { x: 0.01, y: 0.01, z: 0.01, duration: 0.9, ease: 'back.out(2.4)', stagger: 0.25 },
      0.6,
    )
    .from(Object.values(labels), { autoAlpha: 0, y: 10, duration: 0.6, stagger: 0.2 }, 1.2);
  return { intro };
}

/* pickup and dine-in: nobody rides anywhere, so the camera looks at the restaurant */
function setShop(o) {
  for (const t of [tubeAhead, tubeBehind]) if (t) t.visible = false;
  curve = null;
  const p = project([o.shop.lat, o.shop.lng]),
    c = V(p, 0);
  pins.shop.position.copy(V([p[0] + 0.25, p[1] + 1.25], 0.07));
  ringShop.position.copy(V(p, 0.09)).add(new THREE.Vector3(0.9, 0, 0));
  frame.center.copy(c);
  frame.size = 14;
  fitPts = [
    [-8, -7],
    [8, -7],
    [-8, 7],
    [8, 7],
  ]
    .map(([x, z]) => c.clone().add(new THREE.Vector3(x, 0, z)))
    .concat(c.clone().setY(4.8));
  fitKey = '';
}
function shopTick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - t0) / 1000,
    busy = ['confirmed', 'preparing', 'ready'].includes(S.status) && !perf.low;
  cam.follow = 0;
  if (!drag.on) {
    const k = now - drag.at > 2500 ? 1 - Math.pow(0.4, dt) : 0;
    cam.userAz *= 1 - k;
    cam.userPol *= 1 - k;
  }
  placeCamera(dt);
  const pin = pins.shop;
  pin.children[0].position.y = 0.55 + (REDUCED || perf.low ? 0 : Math.sin(t * 2) * 0.12);
  pin.children[0].rotation.y = Math.atan2(camera.position.x - pin.position.x, camera.position.z - pin.position.z);
  if (busy) {
    const q = (t * 0.7) % 1;
    ringShop.scale.setScalar(1 + q * 2.2);
    ringShop.material.opacity = (1 - q) * 0.55;
  } else ringShop.material.opacity = 0;
  tmp.copy(pin.position).setY(4.1).project(camera);
  const r = mapEl.getBoundingClientRect();
  labels.shop.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * r.width}px, ${(-tmp.y * 0.5 + 0.5) * r.height}px) translate(-50%, -100%)`;
  labels.shop.style.opacity = 1;
  const draw = needsDraw(
    rectSig(mapEl) +
      camera.position.x * 3 +
      camera.position.z * 5 +
      camera.position.y * 7 +
      ringShop.material.opacity * 17 +
      pin.children[0].position.y * 3,
  );
  if (draw) renderView(mapEl, scene, camera);
  frameSample(draw);
}
function emptyState(container, textDone) {
  for (const t of [tubeAhead, tubeBehind]) if (t) t.visible = false;
  curve = null;
  const pts = [
    new THREE.Vector3(-14, 0, -14),
    new THREE.Vector3(14, 0, 14),
    new THREE.Vector3(-14, 0, 14),
    new THREE.Vector3(14, 0, -14),
  ];
  fitPts = pts;
  fitKey = '';
  frame.center.set(0, 0, 0);
  cam.target.set(0, 0, 0);
  cam.follow = 0;
  camera.aspect = mapEl.clientWidth / Math.max(1, mapEl.clientHeight);
  camera.updateProjectionMatrix();
  cam.dist = fitDist(camera.aspect);
  let hero;
  gsap.ticker.add(emptyTick);
  if (textDone) {
    world.position.y = 0;
    return { intro: gsap.timeline({ paused: true }) };
  }
  ctx = gsap.context(() => {
    hero = textTimeline(container.querySelector('.js-track-missing'));
  }, container);
  return {
    intro: gsap
      .timeline({ paused: true })
      .add(hero.play(), 0)
      .fromTo(world.position, { y: -3 }, { y: 0, duration: 1.6, ease: 'expo.out' }, 0),
  };
}
function emptyTick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  placeCamera(dt);
  const sig = rectSig(mapEl) + camera.position.x * 3 + camera.position.z * 5 + world.position.y * 7;
  const draw = needsDraw(sig);
  if (draw) renderView(mapEl, scene, camera);
  frameSample(draw);
}

export function destroy() {
  gsap.ticker.remove(emptyTick);
  gsap.ticker.remove(shopTick);
  unwatch?.stop();
  unwatch = null;
  chat?.stop();
  chat = tip = talk = null;
  els = {};
  ctx?.revert();
  ctx = null;
  titleTl?.kill();
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  showCanvas(false);
}

export const debug = {
  S,
  get order() {
    return order;
  },
  cam,
};
