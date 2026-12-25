/* Contact: the BUNBITE town as an explorable 3D map (drag to orbit, scroll / pinch to zoom),
   a pin that drops onto the shop, live opening hours and a message form.
   Shop details come from data/config.js, the form posts through services.sendMessage(). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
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
import { SHOP, TOWN } from '@/data/config';
import { fillInfo } from '@/engine/core/shop-info';
import { project } from '@/data/geo';
import { sendMessage } from '@/services/shop';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (p, h = 0) => new THREE.Vector3(p[0], h, -p[1]);
const FOG = new THREE.Color(0xf4ecdd); // tuned in tick() against tone mapping

/* ------------------------------------------------------------------ scene */
let renderer,
  scene,
  camera,
  pin,
  ring,
  shopPos,
  built = false;
async function build(onProgress) {
  renderer = getGL().renderer;
  scene = new THREE.Scene();
  scene.environment = getGL().env;
  scene.environmentIntensity = 0.55;
  // distance haze in the page colour: the far side of the town dissolves into the page
  scene.fog = new THREE.Fog(FOG, 30, 90);
  camera = new THREE.PerspectiveCamera(32, 1, 0.5, 500);
  const key = studioLights(scene, { shadow: 0, key: 2.2 });
  key.position.set(-30, 50, 25);
  const [tg, pg] = await Promise.all([
    loadGLB(`models/town${LITE ? '-mobile' : ''}.glb`, onProgress),
    loadGLB('models/props.glb'),
  ]);
  const town = tg.scene.clone(true);
  town.traverse((o) => {
    if (o.isMesh) o.material.envMapIntensity = 0.45;
  });
  scene.add(town);
  shopPos = V(project([SHOP.lat, SHOP.lng]));
  pin = new THREE.Group();
  const p = pg.scene.getObjectByName('prop_pin_shop').clone(true);
  pin.add(p);
  pin.scale.setScalar(1.9);
  pin.add(blobShadow(1.2));
  pin.position.copy(shopPos).add(new THREE.Vector3(0.6, 0.07, -1.0));
  scene.add(pin);
  ring = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.05, 56),
    new THREE.MeshBasicMaterial({ color: 0xc8231b, transparent: true, opacity: 0, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(pin.position).setY(0.1);
  scene.add(ring);
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  built = true;
}

/* ------------------------------------------------------------------ camera + controls */
let controls = null,
  mapEl = null,
  tipEl = null,
  tipOpen = false,
  last = performance.now(),
  t0 = performance.now();
const HOME = { dist: 28, az: 0.55, pol: 0.9 };
function homeView(target = pin.position) {
  const d = HOME.dist * (camera.aspect < 0.9 ? 1.3 : 1);
  return {
    target: target.clone().setY(0.6),
    pos: new THREE.Vector3(
      target.x + Math.sin(HOME.az) * Math.sin(HOME.pol) * d,
      Math.cos(HOME.pol) * d,
      target.z + Math.cos(HOME.az) * Math.sin(HOME.pol) * d,
    ),
  };
}
function fly(to, dur = 1.6) {
  const from = { t: controls.target.clone(), p: camera.position.clone() },
    k = { v: 0 };
  controls.enabled = false;
  return gsap.to(k, {
    v: 1,
    duration: REDUCED ? 0.01 : dur,
    ease: 'expo.inOut',
    onUpdate: () => {
      controls.target.lerpVectors(from.t, to.target, k.v);
      camera.position.lerpVectors(from.p, to.pos, k.v);
    },
    onComplete: () => {
      controls.enabled = true;
    },
  });
}
function zoom(f) {
  const dir = camera.position.clone().sub(controls.target);
  const len = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
  const to = controls.target.clone().add(dir.setLength(len));
  gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: 0.6, ease: 'power3.out' });
}
function makeControls() {
  controls?.dispose();
  controls = new OrbitControls(camera, mapEl);
  Object.assign(controls, {
    enableDamping: true,
    dampingFactor: 0.08,
    minDistance: 7,
    maxDistance: 34,
    minPolarAngle: 0.25,
    maxPolarAngle: 1.12,
    rotateSpeed: 0.7,
    zoomSpeed: 0.8,
    panSpeed: 0.8,
    screenSpacePanning: false,
    autoRotate: false,
    autoRotateSpeed: 0.35,
  });
  controls.zoomToCursor = true;
  if (isTouch) {
    // one finger scrolls the page, two fingers move the map
    controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    mapEl.style.touchAction = 'pan-y';
  }
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    hint(false);
  });
  // mouse: the wheel scrolls the page until you click into the map (then it zooms), like an embedded map
  if (!isTouch) {
    const arm = (on) => {
      controls.enableZoom = on;
      on ? mapEl.setAttribute('data-lenis-prevent', '') : mapEl.removeAttribute('data-lenis-prevent');
    };
    arm(false);
    mapEl.addEventListener('pointerdown', () => arm(true));
    mapEl.addEventListener('pointerleave', () => arm(false));
  }
  // keep the target over the town
  controls.addEventListener('change', () => {
    const e = TOWN.extent - 14;
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -e, e);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -e, e);
    controls.target.y = 0.6;
  });
}
const hint = (on) =>
  mapEl?.querySelector('.js-hint') &&
  gsap.to(mapEl.querySelector('.js-hint'), { autoAlpha: on ? 1 : 0, duration: 0.4 });

/* tap / click the pin: fly in and open the info card */
const ray = new THREE.Raycaster(),
  ndc = new THREE.Vector2();
let downAt = null;
function onDown(e) {
  downAt = [e.clientX, e.clientY];
}
function onUp(e) {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const r = mapEl.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(pin, true).length) {
    openTip(true);
    fly(homeView(), 1.2);
  } else if (tipOpen) openTip(false);
}
function openTip(on) {
  tipOpen = on;
  tipEl.inert = !on;
  gsap.to(tipEl, {
    autoAlpha: on ? 1 : 0,
    scale: on ? 1 : 0.9,
    duration: on ? 0.5 : 0.25,
    ease: on ? 'back.out(2)' : 'power2.in',
  });
}

/* ------------------------------------------------------------------ per frame */
const tmp = new THREE.Vector3();
function tick() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - t0) / 1000;
  controls.update(dt);
  const cd = camera.position.distanceTo(controls.target);
  scene.fog.near = cd * 1.25;
  scene.fog.far = cd * 2.9;
  const idle = !(REDUCED || perf.low); // slow devices: no idle motion, so frames are only drawn when something moves
  if (!idle && controls.autoRotate) controls.autoRotate = false;
  pin.children[0].position.y = 0.6 + (idle ? Math.sin(t * 2) * 0.14 : 0);
  pin.children[0].rotation.y = Math.atan2(camera.position.x - pin.position.x, camera.position.z - pin.position.z);
  const q = (t * 0.6) % 1;
  ring.scale.setScalar(1 + q * 2.6);
  ring.material.opacity = idle ? (1 - q) * 0.6 * (pin.scale.x / 1.9) : 0;
  // info card follows the pin's head
  tmp.copy(pin.position).setY(5.4).project(camera);
  const r = mapEl.getBoundingClientRect();
  tipEl.style.left = `${THREE.MathUtils.clamp((tmp.x * 0.5 + 0.5) * r.width, 150, r.width - 150)}px`;
  tipEl.style.top = `${THREE.MathUtils.clamp((-tmp.y * 0.5 + 0.5) * r.height, tipEl.offsetHeight + 22, r.height - 20)}px`;
  const sig =
    rectSig(mapEl) +
    camera.position.x * 3 +
    camera.position.y * 5 +
    camera.position.z * 7 +
    pin.scale.x * 11 +
    (perf.low ? 0 : t * 0.01) +
    ring.material.opacity;
  const draw = needsDraw(sig);
  if (draw) renderView(mapEl, scene, camera);
  frameSample(draw);
}

/* ------------------------------------------------------------------ shop info */
/* ------------------------------------------------------------------ form */
const RULES = {
  name: (v) => (v.trim().length >= 2 ? '' : 'Tell us your name.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'That email doesn’t look right.'),
  phone: (v) =>
    !v.trim() || /^[+(\d][\d\s().-]{7,17}$/.test(v.trim()) ? '' : 'Use a phone number like +1 (212) 555-0142.',
  message: (v) => (v.trim().length >= 10 ? '' : 'A little more detail, please (10+ characters).'),
};
function bindForm(form) {
  const field = (n) => form.elements[n];
  const check = (n, show = true) => {
    const el = field(n);
    if (!el || !RULES[n]) return true;
    const msg = RULES[n](el.value),
      err = form.querySelector(`#err-${n}`);
    if (show) {
      err.textContent = msg;
      el.setAttribute('aria-invalid', String(!!msg));
    }
    return !msg;
  };
  const onBlur = (e) => {
    if (RULES[e.target.name] && e.target.value) check(e.target.name);
  };
  const onInput = (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name);
  };
  const onSubmit = async (e) => {
    e.preventDefault();
    const bad = Object.keys(RULES).filter((n) => !check(n));
    if (bad.length) {
      field(bad[0]).focus();
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.3)' });
      return;
    }
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Sending…';
    try {
      const data = Object.fromEntries(new FormData(form));
      const { ticket } = await sendMessage(data);
      const done = form.parentElement.querySelector('.js-sent');
      done.querySelector('.js-ticket').textContent = ticket;
      done.querySelector('.js-sent-name').textContent = data.name.trim().split(' ')[0];
      gsap
        .timeline()
        .to(form, { autoAlpha: 0, y: -20, duration: 0.35, ease: 'power2.in' })
        .set(form, { display: 'none' })
        .set(done, { display: 'flex' })
        .fromTo(
          done.children,
          { y: 30, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.7, ease: 'expo.out' },
        )
        .fromTo(
          done.querySelector('.js-stamp'),
          { scale: 2.4, rotation: -30, autoAlpha: 0 },
          { scale: 1, rotation: -10, autoAlpha: 1, duration: 0.35, ease: 'power4.in' },
          0.5,
        );
      done.focus?.();
    } catch (err) {
      form.querySelector('#err-form').textContent = err.message || 'Something went wrong — please try again.';
    } finally {
      btn.disabled = false;
      btn.querySelector('span').textContent = 'Send message';
    }
  };
  const again = form.parentElement.querySelector('.js-again');
  const onAgain = () => {
    const done = form.parentElement.querySelector('.js-sent');
    form.reset();
    gsap.set(done, { display: 'none' });
    gsap.set(form, { display: '', autoAlpha: 1, y: 0 });
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    form.querySelectorAll('[id^=err-]').forEach((el) => (el.textContent = ''));
  };
  form.addEventListener('focusout', onBlur);
  form.addEventListener('input', onInput);
  form.addEventListener('submit', onSubmit);
  again?.addEventListener('click', onAgain);
  return () => {
    form.removeEventListener('focusout', onBlur);
    form.removeEventListener('input', onInput);
    form.removeEventListener('submit', onSubmit);
    again?.removeEventListener('click', onAgain);
  };
}

/* ------------------------------------------------------------------ lifecycle */
let ctx = null,
  cleanup = [];
export async function init(container, { setLoad, textDone = false } = {}) {
  // textDone: already on screen with a snapshot (light.js)
  mapEl = container.querySelector('.js-map');
  tipEl = container.querySelector('.js-tip');
  fillInfo(container);
  if (!built) await build(setLoad);
  showCanvas(true);
  camera.aspect = mapEl.clientWidth / Math.max(1, mapEl.clientHeight);
  camera.updateProjectionMatrix();
  makeControls();
  const v = homeView();
  controls.target.copy(v.target);
  camera.position.copy(v.pos).multiplyScalar(1.0);
  gsap.set(tipEl, { autoAlpha: 0, scale: 0.9, xPercent: -50, yPercent: -100 });
  tipOpen = false;
  tipEl.inert = true;
  const zin = () => zoom(0.7),
    zout = () => zoom(1.4),
    reset = () => {
      controls.autoRotate = false;
      openTip(false);
      fly(homeView());
    };
  const q = (s) => container.querySelector(s);
  q('.js-zin').addEventListener('click', zin);
  q('.js-zout').addEventListener('click', zout);
  q('.js-reset').addEventListener('click', reset);
  const closeTip = () => openTip(false);
  q('.js-tip-close').addEventListener('click', closeTip);
  mapEl.addEventListener('pointerdown', onDown);
  mapEl.addEventListener('pointerup', onUp);
  const onResize = () => {
    camera.aspect = mapEl.clientWidth / Math.max(1, mapEl.clientHeight);
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', onResize);
  cleanup = [
    bindForm(q('.js-form')),
    () => {
      q('.js-zin').removeEventListener('click', zin);
      q('.js-zout').removeEventListener('click', zout);
      q('.js-reset').removeEventListener('click', reset);
      q('.js-tip-close').removeEventListener('click', closeTip);
      mapEl.removeEventListener('pointerdown', onDown);
      mapEl.removeEventListener('pointerup', onUp);
      removeEventListener('resize', onResize);
    },
  ];
  let hero;
  ctx = gsap.context(() => {
    if (textDone) return;
    hero = textTimeline(q('.contact-info'));
    scrollText(container, { skip: [q('.contact-hero')] });
  }, container);
  gsap.ticker.add(tick);
  if (textDone) {
    pin.position.y = 0.07;
    pin.scale.setScalar(1.9);
    return {
      intro: gsap.timeline({ paused: true }).add(() => {
        openTip(true);
        if (!REDUCED && controls) controls.autoRotate = true;
      }, 0.35),
    };
  }
  // entrance: the camera swoops down from high above, then the pin drops onto the shop
  const start = homeView();
  const high = start.pos.clone().sub(start.target).multiplyScalar(2.4).add(start.target);
  const intro = gsap
    .timeline({ paused: true })
    .add(hero.play(), 0)
    .fromTo(
      camera.position,
      { x: high.x - 20, y: high.y, z: high.z },
      { x: start.pos.x, y: start.pos.y, z: start.pos.z, duration: 2.4, ease: 'expo.out' },
      0,
    )
    .fromTo(pin.position, { y: 14 }, { y: 0.07, duration: 0.9, ease: 'bounce.out' }, 0.9)
    .fromTo(
      pin.scale,
      { x: 0.01, y: 0.01, z: 0.01 },
      { x: 1.9, y: 1.9, z: 1.9, duration: 0.35, ease: 'back.out(2)' },
      0.9,
    )
    .add(() => {
      openTip(true);
      if (!REDUCED && controls) controls.autoRotate = true;
    }, 2.1)
    .from(container.querySelectorAll('.map-ui > *'), { autoAlpha: 0, y: 12, stagger: 0.06, duration: 0.5 }, 1.4);
  return { intro };
}
export function destroy() {
  ctx?.revert();
  ctx = null;
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  controls?.dispose();
  controls = null;
  showCanvas(false);
}
export const debug = {
  get camera() {
    return camera;
  },
  get controls() {
    return controls;
  },
  openTip,
  zoom,
};
