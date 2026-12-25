/* Log in + Sign up. One module, two moods:
   login  - the Classic burger watches your cursor, closes its bun while you type a password,
            peeks when you show it, bounces when you get in, shakes when the details are wrong.
   signup - the burger builds itself one layer per completed field; the crown drops when the
            passwords match.
   Auth itself goes through services.login()/signup(), so a real backend slots in later. */
import * as THREE from 'three';
import { partNode } from '@/engine/three/stack3d';
import { KIT, cheeseModel } from '@/data/kit';
import { isVeg } from '@/state/diet';
import {
  getGL,
  loadGLB,
  finishAll,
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
import { login, signup, forgotPassword, currentUser, logout, DEMO_LOGIN } from '@/services/shop';
import { gsap } from '@/engine/core/gsap';
import { go } from '@/engine/core/transitions';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDER = ['plate', 'bun_bottom', 'sauce', 'patty', 'cheese', 'lettuce', 'tomato', 'onion', 'bun_top'];

/* ------------------------------------------------------------------ scene */
let renderer,
  scene,
  camera,
  root,
  turn,
  holder,
  built = false;
const L = {}; // layer -> { obj, restY, lift, hop, on }
async function build(onProgress) {
  renderer = getGL().renderer;
  scene = new THREE.Scene();
  scene.environment = getGL().env;
  scene.environmentIntensity = 0.6;
  camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const key = studioLights(scene, { shadow: 2048 });
  key.position.set(-6, 9, 4);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 30 });
  root = new THREE.Group();
  turn = new THREE.Group();
  holder = new THREE.Group();
  root.add(turn);
  turn.add(holder);
  scene.add(root);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.18 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = -0.015;
  catcher.receiveShadow = true;
  holder.add(blobShadow(), catcher);
  const gltf = await loadGLB(LITE ? 'models/burger-mobile.glb' : 'models/burger.glb', onProgress);
  const src = gltf.scene.clone(true);
  finishAll(renderer, src);
  for (const n of ORDER) {
    const obj = src.getObjectByName('layer_' + n);
    if (!obj) continue;
    holder.add(obj);
    L[n] = { obj, restY: obj.position.y, lift: 0, hop: 0, sq: 0, on: 1 };
  }
  // Veg: a crispy aloo patty with its own slice of cheddar takes the place of the meat (same layers, so every move stays the same)
  for (const [n, model] of [
    ['patty', KIT.aloo.model],
    ['cheese', cheeseModel('cheddar', 'aloo')],
  ]) {
    const l = L[n];
    if (!l) continue;
    const meat = l.obj,
      inner = new THREE.Group(),
      g = new THREE.Group();
    inner.position.y = 0.485;
    g.add(inner);
    holder.add(g);
    g.visible = false;
    Object.assign(l, { meat, meatY: l.restY, veg: g, inner, model });
  }
  holder.position.y = -1.0;
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  built = true;
}

async function dress() {
  for (const n of ['patty', 'cheese']) {
    const l = L[n];
    if (!l?.veg) continue;
    if (isVeg() && !l.inner.children.length) l.inner.add(await partNode(l.model));
    const veg = isVeg();
    l.obj = veg ? l.veg : l.meat;
    l.restY = veg ? 0 : l.meatY;
    (veg ? l.meat : l.veg).visible = false;
    l.rev = (l.rev || 0) + 1;
  }
}
/* ------------------------------------------------------------------ per frame */
const look = { x: 0, y: 0, tx: 0, ty: 0, face: 0, tface: 0 };
const mood = { shake: 0, spin: 0 };
let boxEl = null,
  t0 = performance.now();
function tick() {
  const t = (performance.now() - t0) / 1000;
  look.x += (look.tx - look.x) * 0.08;
  look.y += (look.ty - look.y) * 0.08;
  look.face += (look.tface - look.face) * 0.06;
  turn.rotation.y =
    -0.35 + look.x * 0.55 + look.face + mood.spin + (REDUCED || perf.low ? 0 : Math.sin(t * 0.6) * 0.05);
  turn.rotation.x = 0.18 + look.y * 0.18;
  root.position.x = Math.sin(t * 60) * 0.06 * mood.shake;
  for (const n of ORDER) {
    const l = L[n];
    if (!l) continue;
    l.obj.position.y = l.restY + l.lift + l.hop;
    l.obj.visible = l.on > 0.01;
    l.obj.scale.set(1 + l.sq * 0.06, Math.max(0.01, 1 - l.sq * 0.14) * Math.max(0.01, l.on), 1 + l.sq * 0.06);
  }
  // camera framing follows the box shape: a tall panel needs a little more distance
  const r = boxEl.getBoundingClientRect(),
    aspect = r.width / Math.max(1, r.height);
  const dist = Math.max(13, 13.2 / Math.min(1, aspect));
  // aim above the burger so it sits in the lower part of the panel, under the headline
  camera.position.set(0, Math.sin(0.3) * dist, Math.cos(0.3) * dist);
  camera.lookAt(0, 1.55, 0);
  let sig = rectSig(boxEl) + turn.rotation.y * 3 + turn.rotation.x * 5 + root.position.x * 7;
  for (const n of ORDER)
    if (L[n]) sig += (L[n].obj.position.y + (L[n].rev || 0) + L[n].obj.scale.y * 2) * (ORDER.indexOf(n) + 1);
  const draw = needsDraw(sig);
  if (draw) renderView(boxEl, scene, camera);
  frameSample(draw);
}

/* ------------------------------------------------------------------ moods */
const lidTo = (lift, sq = 0) =>
  L.bun_top && gsap.to(L.bun_top, { lift, sq, duration: 0.7, ease: lift > 0 ? 'back.out(2)' : 'elastic.out(1, 0.45)' });
function bounceAll() {
  ORDER.forEach((n, i) => {
    const l = L[n];
    if (!l || n === 'plate') return;
    gsap
      .timeline({ delay: i * 0.05 })
      .to(l, { hop: 0.55 + i * 0.04, duration: 0.28, ease: 'power2.out' })
      .to(l, { hop: 0, duration: 0.6, ease: 'bounce.out' });
  });
  gsap.fromTo(
    mood,
    { spin: 0 },
    { spin: Math.PI * 2, duration: 1.3, ease: 'power3.inOut', onComplete: () => (mood.spin = 0) },
  );
}
function shake() {
  gsap.fromTo(mood, { shake: 1 }, { shake: 0, duration: 0.7, ease: 'power2.out' });
}
function note(text) {
  const el = boxEl.parentElement.querySelector('.js-note');
  if (!el) return;
  if (!text) {
    gsap.to(el, { autoAlpha: 0, scale: 0.8, duration: 0.25 });
    return;
  }
  el.textContent = text;
  gsap.fromTo(
    el,
    { autoAlpha: 0, scale: 0.6, rotation: -14 },
    { autoAlpha: 1, scale: 1, rotation: -6, duration: 0.5, ease: 'back.out(2.4)' },
  );
}
function setLayer(n, on, delay = 0) {
  const l = L[n];
  if (!l || l.on > 0.5 === on) return;
  gsap.killTweensOf(l, 'on,lift');
  if (on)
    gsap
      .timeline({ delay })
      .set(l, { on: 1, lift: 1.6 })
      .to(l, { lift: 0, duration: 0.7, ease: 'bounce.out' })
      .fromTo(l, { sq: 0.6 }, { sq: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, 0.45);
  else gsap.to(l, { lift: 1.2, on: 0, duration: 0.4, ease: 'power2.in', delay });
}

/* ------------------------------------------------------------------ forms */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function strength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return p.length < 6 ? Math.min(s, 1) : s;
}
const errOf = (form, n) => form.querySelector(`#err-${n}`);
function setErr(form, n, msg) {
  const el = form.elements[n],
    e = errOf(form, n);
  if (e) e.textContent = msg || '';
  el?.setAttribute('aria-invalid', String(!!msg));
}
function busy(btn, on, label) {
  btn.disabled = on;
  btn.querySelector('span').textContent = label;
}

function after() {
  const to = sessionStorage.getItem('bb:after') || '/';
  sessionStorage.removeItem('bb:after');
  setTimeout(() => go(to), 1500);
}

function bindLogin(c) {
  const form = c.querySelector('.js-login'),
    pw = form.elements.password,
    em = form.elements.email;
  const eye = form.querySelector('.js-eye');
  const offs = [];
  const on = (el, ev, f) => {
    el.addEventListener(ev, f);
    offs.push(() => el.removeEventListener(ev, f));
  };
  on(em, 'focus', () => {
    look.tface = isTouch ? 0 : 0.5;
    note('');
    lidTo(0);
  });
  on(pw, 'focus', () => {
    look.tface = 0.9;
    if (pw.type === 'password') {
      lidTo(-0.06, 0.5);
      note('Not peeking!');
    } else {
      lidTo(1.0);
      note('Peeking…');
    }
  });
  on(pw, 'blur', () => {
    look.tface = 0;
    lidTo(0);
    note('');
  });
  on(eye, 'click', () => {
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    pw.focus();
    if (show) {
      lidTo(1.0);
      note('Peeking…');
    } else {
      lidTo(-0.06, 0.5);
      note('Not peeking!');
    }
  });
  on(form.querySelector('.js-demo-fill'), 'click', () => {
    em.value = DEMO_LOGIN.email;
    pw.value = DEMO_LOGIN.password;
    setErr(form, 'email');
    setErr(form, 'password');
  });
  // forgot password: inline panel
  const fp = c.querySelector('.js-forgot'),
    fpForm = fp.querySelector('form');
  on(form.querySelector('.js-forgot-open'), 'click', (e) => {
    e.preventDefault();
    fp.hidden = false;
    gsap.fromTo(fp, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.4 });
    fpForm.elements.femail.value = em.value;
    fpForm.elements.femail.focus();
  });
  on(fp.querySelector('.js-forgot-close'), 'click', () => {
    fp.hidden = true;
  });
  on(fpForm, 'submit', async (e) => {
    e.preventDefault();
    const v = fpForm.elements.femail.value.trim(),
      msg = fp.querySelector('.js-forgot-msg');
    if (!EMAIL.test(v)) {
      msg.textContent = 'Enter the email you signed up with.';
      msg.className = 'js-forgot-msg mt-2 font-sans text-[13px] text-ketchup';
      return;
    }
    await forgotPassword(v);
    msg.textContent = `If ${v} has an account, a reset link is on its way.`;
    msg.className = 'js-forgot-msg mt-2 font-sans text-[13px] text-pickle';
  });
  on(form, 'submit', async (e) => {
    e.preventDefault();
    let ok = true;
    if (!EMAIL.test(em.value.trim())) {
      setErr(form, 'email', 'Enter a valid email address.');
      ok = false;
    } else setErr(form, 'email');
    if (!pw.value) {
      setErr(form, 'password', 'Enter your password.');
      ok = false;
    } else setErr(form, 'password');
    if (!ok) {
      shake();
      form.querySelector('[aria-invalid=true]')?.focus();
      return;
    }
    const btn = form.querySelector('[type=submit]');
    busy(btn, true, 'Checking…');
    try {
      const u = await login({ email: em.value, password: pw.value, remember: form.elements.remember.checked });
      busy(btn, true, `Welcome back, ${u.name.split(' ')[0]}`);
      pw.blur();
      look.tface = 0;
      lidTo(0);
      bounceAll();
      note('Hi!');
      after();
    } catch (err) {
      busy(btn, false, 'Log in');
      setErr(form, err.field || 'password', err.message);
      shake();
      note('Hmm…');
    }
  });
  return () => offs.forEach((f) => f());
}

const STEPS = [
  { field: 'name', layers: ['sauce', 'patty'] },
  { field: 'email', layers: ['cheese'] },
  { field: 'phone', layers: ['lettuce', 'tomato'] },
  { field: 'password', layers: ['onion'] },
  { field: 'confirm', layers: ['bun_top'] },
];
function bindSignup(c) {
  const form = c.querySelector('.js-signup'),
    f = form.elements;
  const meter = form.querySelectorAll('.js-meter i'),
    meterLabel = form.querySelector('.js-meter-label'),
    count = c.querySelector('.js-count');
  const offs = [];
  const on = (el, ev, fn) => {
    el.addEventListener(ev, fn);
    offs.push(() => el.removeEventListener(ev, fn));
  };
  const valid = {
    name: () => f.name.value.trim().length >= 2,
    email: () => EMAIL.test(f.email.value.trim()),
    phone: () => /^[+(\d][\d\s().-]{7,17}$/.test(f.phone.value.trim()),
    password: () => strength(f.password.value) >= 3 && f.password.value.length >= 8,
    confirm: () => !!f.confirm.value && f.confirm.value === f.password.value,
  };
  const MSG = {
    name: 'Tell us your name.',
    email: 'Enter a valid email address.',
    phone: 'Use a phone number like +1 (212) 555-0142.',
    password: 'At least 8 characters with upper & lower case and a number.',
    confirm: 'The passwords don’t match yet.',
  };
  function sync() {
    let done = 0;
    STEPS.forEach((s, i) => {
      const ok = valid[s.field]();
      if (ok) done++;
      s.layers.forEach((n, k) => setLayer(n, ok, k * 0.12));
    });
    count.textContent = `${2 + STEPS.slice(0).reduce((a, s) => a + (valid[s.field]() ? s.layers.length : 0), 0)} / 9`;
    c.querySelector('.js-count-bar').style.transform = `scaleX(${done / STEPS.length})`;
    const sc = strength(f.password.value),
      labels = ['Too short', 'Weak', 'Okay', 'Strong', 'Very strong'];
    meter.forEach((m, i) => (m.dataset.on = String(f.password.value && i < Math.max(1, sc))));
    meter.forEach((m) => (m.dataset.lvl = String(sc)));
    meterLabel.textContent = f.password.value ? labels[sc] : '8+ characters, mix it up';
    if (done === STEPS.length && !sync.full) {
      sync.full = true;
      setTimeout(bounceAll, 650);
      note('Fully stacked!');
    }
    if (done < STEPS.length) {
      sync.full = false;
    }
  }
  on(form, 'input', (e) => {
    sync();
    if (e.target.getAttribute('aria-invalid') === 'true' && valid[e.target.name]?.()) setErr(form, e.target.name);
  });
  on(form, 'focusout', (e) => {
    const n = e.target.name;
    if (valid[n] && e.target.value && !valid[n]()) setErr(form, n, MSG[n]);
  });
  form.querySelectorAll('.js-eye').forEach((eye) =>
    on(eye, 'click', () => {
      const inp = eye.parentElement.querySelector('input');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(show));
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      inp.focus();
    }),
  );
  on(form, 'submit', async (e) => {
    e.preventDefault();
    const bad = Object.keys(valid).filter((n) => !valid[n]());
    bad.forEach((n) => setErr(form, n, MSG[n]));
    Object.keys(valid)
      .filter((n) => !bad.includes(n))
      .forEach((n) => setErr(form, n));
    if (bad.length) {
      shake();
      f[bad[0]].focus();
      return;
    }
    const btn = form.querySelector('[type=submit]');
    busy(btn, true, 'Stacking your account…');
    try {
      const u = await signup({
        name: f.name.value,
        email: f.email.value,
        phone: f.phone.value,
        password: f.password.value,
      });
      busy(btn, true, `Welcome, ${u.name.split(' ')[0]}!`);
      bounceAll();
      note('Welcome!');
      after();
    } catch (err) {
      busy(btn, false, 'Create account');
      setErr(form, err.field || 'email', err.message);
      shake();
    }
  });
  sync();
  return () => offs.forEach((fn) => fn());
}

/* signed-in notice on the login page */
function bindSession(c) {
  const box = c.querySelector('.js-session');
  if (!box) return () => {};
  const paint = () => {
    const u = currentUser();
    box.hidden = !u;
    if (u) box.querySelector('.js-session-name').textContent = u.name;
  };
  const out = () => {
    logout();
    paint();
  };
  box.querySelector('.js-logout').addEventListener('click', out);
  document.addEventListener('auth:change', paint);
  paint();
  return () => {
    box.querySelector('.js-logout').removeEventListener('click', out);
    document.removeEventListener('auth:change', paint);
  };
}

/* ------------------------------------------------------------------ lifecycle */
let ctx = null,
  cleanup = [];
export async function init(container, { setLoad, textDone = false } = {}) {
  // textDone: already on screen with a snapshot (light.js)
  const mode = container.dataset.page;
  boxEl = container.querySelector('.js-burger');
  if (!built) await build(setLoad);
  await dress().catch((e) => console.error(e));
  showCanvas(true);
  // layers: login shows the full burger, signup starts with plate + heel
  for (const n of ORDER)
    if (L[n])
      Object.assign(L[n], {
        lift: 0,
        hop: 0,
        sq: 0,
        on: mode === 'login' || n === 'plate' || n === 'bun_bottom' ? 1 : 0,
      });
  Object.assign(look, { x: 0, y: 0, tx: 0, ty: 0, face: 0, tface: 0 });
  mood.shake = 0;
  mood.spin = 0;
  const onMove = (e) => {
    look.tx = (e.clientX / innerWidth - 0.5) * 2;
    look.ty = (e.clientY / innerHeight - 0.5) * 2;
  };
  if (!isTouch) addEventListener('pointermove', onMove);
  const onDiet = () => dress().catch((e) => console.error(e));
  document.addEventListener('diet:change', onDiet);
  cleanup = [
    () => document.removeEventListener('diet:change', onDiet),
    () => removeEventListener('pointermove', onMove),
    mode === 'login' ? bindLogin(container) : bindSignup(container),
    bindSession(container),
  ];
  let hero;
  ctx = gsap.context(() => {
    if (textDone) return;
    hero = textTimeline(container.querySelector('.auth-hero'));
    scrollText(container, { skip: [container.querySelector('.auth-hero')] });
  }, container);
  gsap.ticker.add(tick);
  if (textDone) return { intro: gsap.timeline({ paused: true }) };
  const intro = gsap
    .timeline({ paused: true })
    .add(hero.play(), 0)
    .from(
      container.querySelectorAll('.auth-form > *'),
      { y: 24, autoAlpha: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out' },
      0.2,
    );
  // the burger stacks itself in as the page opens
  ORDER.forEach((n, i) => {
    const l = L[n];
    if (!l || !l.on) return;
    intro.fromTo(l, { lift: 2.4 + i * 0.25 }, { lift: 0, duration: 0.9, ease: 'bounce.out' }, 0.15 + i * 0.07);
  });
  return { intro };
}
export function destroy() {
  ctx?.revert();
  ctx = null;
  gsap.ticker.remove(tick);
  cleanup.forEach((f) => f());
  cleanup = [];
  showCanvas(false);
}
export const debug = {
  L,
  look,
  get camera() {
    return camera;
  },
};
