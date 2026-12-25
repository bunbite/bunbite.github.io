/* The first page of a visit: the loading screen, then the page. (Every page after that comes through transitions.js.)
   The page is shown straight away, text first: fast to paint. The 3D pages stand there with still pictures of the same 3D models
   (light.js), and the live 3D takes over from the same pose as soon as it is ready (awake.js decides when).               */
import { gsap } from './gsap';
import { shared, pageNow, breathe } from './shared';
import { scrollToHash } from './scroll';
import { watchNav, magnetic } from './nav';
import { textTimeline, scrollText } from './text';
import { awake, arm, warm } from './awake';
import { LIGHT, heroSnapshot } from './light';
import { dressShell } from './dress';
import { pageCode, ready } from './pages';

const frames = async (n) => {
  for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
};
const atMost = (ms, p) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);

/* ------------------------------------------------------------------ the counter
   The inline script in <head> already runs it (components/layout/HeadScripts.jsx); real progress only pushes it further      */
const setLoad = (f) => {
  window.__realLoad = Math.max(window.__realLoad || 0, Math.min(99, f * 100));
};
function finishCounter(loader) {
  const num = loader.querySelector('.js-load-num');
  const bar = loader.querySelector('.js-load-bar');
  window.__loadDone = true;
  const p = { v: Math.max(window.__fakeLoad || 0, window.__realLoad || 0) };
  return gsap.to(p, {
    v: 100,
    duration: 0.35,
    ease: 'power2.out',
    onUpdate: () => {
      num.textContent = String(Math.round(p.v)).padStart(3, '0');
      bar.style.transform = `scaleX(${p.v / 100})`;
    },
  });
}

/* ------------------------------------------------------------------ homepage: text now, the live 3D bun falls into it later */
function startHomeLight(container) {
  let hero;
  const h = container.querySelector('#craft');
  const ctx = gsap.context(() => {
    hero = textTimeline(h);
  }, container);
  // ingredient controls: usable before the 3D is in
  import('@/engine/shop/picks').then((m) => container.isConnected && m.mount(container)).catch((e) => console.error(e));
  scrollText(container, { skip: [h], ctx }); // off-screen sections are prepared in idle time
  shared.home = { ctx };
  return hero;
}
async function startHome3D(container) {
  try {
    // with a graphics chip the bun falls in straight away; without one a snapshot holds its place until the page is used
    let snapshot = null;
    arm(60).then((ok) => {
      if (!ok && container.isConnected && !shared.live) snapshot = heroSnapshot(container);
    });
    await awake;
    if (!container.isConnected) return;
    const code = await pageCode('home');
    if (!container.isConnected || !shared.home) return;
    shared.live = 'home';
    const res = await code.init(container, { first: true, lenis: shared.lenis, textDone: true });
    // a few frames with the bun still above the screen first: the GPU finishes its first-draw work there, not mid-fall
    await frames(3);
    snapshot?.();
    if (container.isConnected) res?.intro?.play(0);
  } catch (err) {
    console.error(err);
  }
}

/* ------------------------------------------------------------------ other 3D pages: the live 3D takes over from the snapshots */
async function goLive(container, name) {
  arm(1500);
  await awake;
  try {
    const code = await pageCode(name);
    if (!container.isConnected || !shared.light) return;
    shared.live = name;
    const res = await code.init(container, { first: true, lenis: shared.lenis, textDone: true });
    container.dataset.live = 'true';
    await frames(3);
    if (!container.isConnected || !shared.light) return;
    shared.light.done();
    res?.intro?.play(0);
  } catch (err) {
    console.error(err);
  }
}

export async function firstLoad(menuReady) {
  const container = pageNow();
  const name = container.dataset.page;
  const loader = document.getElementById('loader');
  shared.lenis?.stop();
  scrollTo(0, 0);
  gsap.set(container, { autoAlpha: 0 });
  const late =
    (await atMost(
      1500,
      menuReady.then(() => 'here'),
    )) !== 'here';
  if (late) menuReady.then(() => document.dispatchEvent(new CustomEvent('catalog:change')));
  dressShell();
  await ready(container);
  if (name !== 'home') setLoad(0.9);
  await breathe();

  let intro;
  if (name === 'home') {
    intro = startHomeLight(container);
    await atMost(900, document.fonts.ready);
  } else if ((shared.light = LIGHT[name]?.(container) || null)) {
    intro = shared.light.intro;
    await atMost(900, document.fonts.ready);
  } else {
    shared.live = name;
    try {
      const code = await pageCode(name);
      intro = (await code.init(container, { first: true, lenis: shared.lenis, setLoad: (f) => setLoad(f * 0.96) }))
        ?.intro;
    } catch (err) {
      console.error(err);
    }
  }
  intro?.pause();
  await breathe();
  watchNav(container);
  magnetic(document);
  await finishCounter(loader);

  // quick exit: content lifts out, the loader wipes up, the hero starts while it is still moving
  await gsap
    .timeline()
    .to(['.loader-inner', '.loader-foot'], { yPercent: -40, autoAlpha: 0, duration: 0.4, ease: 'power3.in' })
    .set(container, { autoAlpha: 1 })
    .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.75, ease: 'expo.inOut' }, '-=0.1')
    .add(() => {
      document.body.dataset.loading = 'false';
      intro?.play(0);
      if (shared.light || name === 'home') warm(name);
    }, '-=0.5')
    .from(
      document.getElementById('nav').children,
      { y: -24, autoAlpha: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out' },
      '<',
    );
  loader.style.display = 'none';
  shared.lenis?.start();

  // the page is on screen; now set up the 3D, in small steps
  if (name === 'home') startHome3D(container);
  else if (shared.light) goLive(container, name);
  if (location.hash) scrollToHash(location.hash, true);
}
