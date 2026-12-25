/* The page transition: a ketchup and an ink panel wipe up over the old page, the next page is swapped in behind them, and they
   wipe away again. The same look and timing as the first version of the site had with Barba.js. Next.js does the routing;
   this file decides when Next.js may swap the page:

     click on a link -> leave() closes the curtain and stops the old page -> router.push() -> the new <main> is there -> enter()

   The Back and Forward buttons take the same way.                                                                        */
import { gsap, ScrollTrigger } from './gsap';
import { shared, pageNow } from './shared';
import { scrollToHash, toTop } from './scroll';
import { setMenu, watchNav, unwatchNav, magnetic } from './nav';
import { pageCode, ready } from './pages';

const WORDS = {
  menu: 'The menu',
  burgers: 'The line-up',
  track: 'On its way',
  play: 'Play & save',
  contact: 'Say hello',
  login: 'Welcome back',
  signup: 'Join the club',
  orders: 'Your orders',
  customize: 'Make it yours',
  combos: 'Pack it up',
  kids: 'Here comes Bitey',
};
const OTHER_LAYOUT = /^\/(admin|rider)(\/|$)/; // the staff pages have a layout of their own: a normal page load
const PATIENCE = 8000;

let router = null; // { push, prefetch, again } from components/layout/SiteEngine.jsx
let curtain, word, panels;
let running = false;
let shown = ''; // the address of the page on screen
let missed = false; // Back or Forward was pressed while a transition was running
let opening = false; // the curtain is opening: the next page can be seen and used
let wanted = null; // a link that was clicked in that moment, opened right after
let passing = false; // a Back / Forward signal that is meant for Next.js

const path = (url) => url.pathname.replace(/\/index\.html$/, '/').replace(/(\.html|\/)$/, '') || '/';
const address = (url) => path(url) + url.search;
const samePath = (url) => url.origin === location.origin && path(url) === path(location);

/* ------------------------------------------------------------------ the two halves */
async function leave(container, url) {
  setMenu(false);
  shared.lenis?.stop();
  word.textContent = WORDS[Object.keys(WORDS).find((k) => url.pathname.includes(k))] || 'BUNBITE';
  await gsap
    .timeline()
    .fromTo(
      panels,
      { clipPath: 'inset(100% 0 0 0)' },
      { clipPath: 'inset(0% 0 0 0)', duration: 0.5, ease: 'expo.inOut', stagger: 0.07 },
    )
    .fromTo(
      word,
      { yPercent: 70, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: 'expo.out' },
      '-=0.25',
    );
  // nobody sees the old page any more: stop it
  const name = container.dataset.page;
  if (name === 'home' && shared.home) {
    shared.home.ctx.revert();
    shared.home = null;
  }
  shared.light?.ctx.revert();
  shared.light = null;
  if (shared.live === name) (await pageCode(name)).destroy(); // it may have been left before its 3D started
  shared.live = null;
  unwatchNav();
}

async function enter(container, url) {
  toTop();
  let intro;
  await ready(container);
  const name = (shared.live = container.dataset.page);
  try {
    intro = (await (await pageCode(name)).init(container, { lenis: shared.lenis }))?.intro;
  } catch (err) {
    console.error(err);
  }
  intro?.pause();
  opening = true; // the visitor sees the new page from here on
  watchNav(container);
  magnetic(container);
  ScrollTrigger.refresh();
  await gsap
    .timeline()
    .to(word, { yPercent: -70, autoAlpha: 0, duration: 0.25, ease: 'power3.in' })
    .to(
      [...panels].reverse(),
      { clipPath: 'inset(0 0 100% 0)', duration: 0.55, ease: 'expo.inOut', stagger: 0.06 },
      '-=0.05',
    )
    .add(() => intro?.play(0), '-=0.45');
  gsap.set(panels, { clipPath: 'inset(100% 0 0 0)' });
  document.dispatchEvent(new CustomEvent('page:entered'));
  shared.lenis?.start();
  if (url.hash) scrollToHash(url.hash);
}

/** Next.js has put the new page in place of the old one */
function arrived(old) {
  const until = Date.now() + PATIENCE;
  return new Promise((done, fail) => {
    const look = () => {
      const page = pageNow();
      if (page && page !== old) done(page);
      else if (Date.now() > until) fail(new Error('The next page did not arrive'));
      else setTimeout(look, 16);
    };
    look();
  });
}

/** target() gives the address, turn() asks Next.js for it. With Back and Forward the address can change once more while the curtain closes */
async function travel(target, turn) {
  running = true;
  const old = pageNow();
  try {
    await leave(old, target());
    missed = false;
    const url = target();
    turn();
    await enter(await arrived(old), url);
  } catch (err) {
    console.error(err);
    location.assign(target().href); // a normal page load always works
    return;
  }
  running = opening = false;
  if (missed) return back(); // Back was pressed while the page opened
  shown = address(location);
  const next = wanted;
  wanted = null;
  if (next && address(new URL(next)) !== shown) return go(next); // a link was clicked while the curtain opened
  later();
}

/* ------------------------------------------------------------------ links */
/** open a page of this site, with the transition */
export function go(href) {
  const url = new URL(href, location.href);
  if (running) {
    if (opening) wanted = url.href;
    return;
  }
  travel(
    () => url,
    () => {
      router.push(url.pathname + url.search + url.hash);
      if (samePath(url)) router.again(); // /customize -> /customize?burger=fire is the same route, but a fresh page
    },
  );
}

function onClick(e) {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target === '_blank' || a.hasAttribute('download') || a.closest('[data-order]')) return;
  const url = new URL(a.getAttribute('href'), location.href);
  if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) || OTHER_LAYOUT.test(url.pathname)) return;
  // remember where the visitor was, so logging in brings them back there
  if (/\/(login|signup)/.test(url.pathname) && !/\/(login|signup)/.test(location.pathname))
    sessionStorage.setItem('bb:after', location.pathname);
  e.preventDefault(); // from here on it is ours: next/link leaves a prevented click alone
  if (url.hash && samePath(url)) {
    setMenu(false);
    scrollToHash(url.hash);
    return;
  }
  go(url.href);
}

/* ------------------------------------------------------------------ Back and Forward */
function back() {
  travel(
    () => new URL(location.href),
    () => {
      passing = true;
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      passing = false;
      if (shown.split('?')[0] === path(location)) router.again(); // from one order to another: the same route
    },
  );
}
/** true: we take it. Next.js would swap the page at once, without the curtain */
function onPopState() {
  if (passing || address(location) === shown) return false; // our own signal, or only the #part changed: Next.js handles it
  if (running) missed = true;
  else back();
  return true;
}

/* ------------------------------------------------------------------ the pages this one links to are fetched ahead, so the switch is instant */
let ahead = false;
function later() {
  if (!ahead || navigator.connection?.saveData) return;
  (window.requestIdleCallback || setTimeout)(() => {
    const links = [...document.querySelectorAll('a[href]')].filter(
      (a) => a.origin === location.origin && !a.search && !a.target && !a.closest('[data-order]'),
    );
    const pages = new Set(
      links.map((a) => a.pathname).filter((p) => !OTHER_LAYOUT.test(p) && !samePath(new URL(p, location.href))),
    );
    pages.forEach((p) => router.prefetch(p));
  });
}
/** called when the page is up and running: never in the way of the first picture */
export function fetchAhead() {
  ahead = true;
  later();
}

export function setupTransitions(r) {
  router = r;
  curtain = document.getElementById('curtain');
  word = curtain.querySelector('.curtain-word');
  panels = curtain.querySelectorAll('.curtain-a, .curtain-b');
  shown = address(location);
  // on <html>, so everything else on the page (the bag, the menu) has seen the click before, and next/link sees it after
  document.documentElement.addEventListener('click', onClick);
  window.__back = onPopState; // called by the listener in components/layout/HeadScripts.jsx
}
