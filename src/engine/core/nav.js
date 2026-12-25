/* The bar on top: its colours follow the section under it, the link of the page is marked, the account link knows the name.
   Also here: the phone menu and the magnetic buttons.                                                                    */
import { gsap, ScrollTrigger } from './gsap';
import { shared } from './shared';
import { currentUser } from '@/services/shop';

let nav, menuBtn, mobileMenu;
let ctx = null;

function setNav(bg, theme) {
  const root = document.documentElement.style;
  root.setProperty('--nav-bg', bg);
  root.setProperty('--nav-fg', theme === 'dark' ? '#f4efe7' : '#151312');
  nav.dataset.dark = String(theme === 'dark');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
}

const navH = () => nav.offsetHeight;

/** follow the sections of this page. Every section says what it wants: data-bg="#c8231b" data-theme="dark" */
export function watchNav(container) {
  ctx?.revert();
  ctx = gsap.context(() => {
    const blocks = [...container.querySelectorAll('[data-bg]')];
    if (blocks[0]) setNav(blocks[0].dataset.bg, blocks[0].dataset.theme);
    blocks.forEach((b) =>
      ScrollTrigger.create({
        trigger: b,
        start: () => `top ${navH()}`,
        end: () => `bottom ${navH()}`,
        onToggle: (s) => s.isActive && setNav(b.dataset.bg, b.dataset.theme),
      }),
    );
    // pages with content right under the bar (the tracking map) keep it solid
    const solid = container.hasAttribute('data-nav-solid');
    nav.dataset.scrolled = String(solid || scrollY > 24);
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (s) => {
        nav.dataset.scrolled = String(solid || s.scroll() > 24);
      },
    });
    // mark the link of this page, on the homepage the link of the section in view
    const links = [...document.querySelectorAll('.nav-link')];
    const mark = (id) => links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.nav === id)));
    const page = container.dataset.page;
    if (page !== 'home') mark(page === 'signup' ? 'login' : page);
    else {
      const LINK = { sear: 'sauce', fresh: 'sauce', stack: 'craft', bite: 'craft' };
      container.querySelectorAll('section[id], footer[id]').forEach((s) =>
        ScrollTrigger.create({
          trigger: s,
          start: 'top 50%',
          end: 'bottom 50%',
          onToggle: (st) => st.isActive && mark(LINK[s.id] || s.id),
        }),
      );
    }
  });
}
export const unwatchNav = () => ctx?.revert();

/* ------------------------------------------------------------------ the phone menu */
export function setMenu(open) {
  mobileMenu.dataset.open = String(open);
  mobileMenu.inert = !open;
  nav.dataset.menu = open ? 'open' : '';
  menuBtn.setAttribute('aria-expanded', String(open));
  if (open) shared.lenis?.stop();
  else shared.lenis?.start();
  if (open)
    gsap.fromTo(
      mobileMenu.querySelectorAll('a'),
      { y: 26, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, stagger: 0.035, duration: 0.8, ease: 'expo.out', delay: 0.15 },
    );
}

/* ------------------------------------------------------------------ magnetic pills (desktop) */
export function magnetic(scope) {
  if (matchMedia('(pointer: coarse)').matches) return;
  scope.querySelectorAll('.pill, .btn-mag').forEach((p) => {
    if (p.dataset.mag) return;
    p.dataset.mag = '1';
    const xTo = gsap.quickTo(p, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(p, 'y', { duration: 0.5, ease: 'power3' });
    p.addEventListener('pointermove', (e) => {
      const r = p.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    p.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

export function setupNav() {
  nav = document.getElementById('nav');
  menuBtn = document.getElementById('menu-btn');
  mobileMenu = document.getElementById('mobile-menu');
  menuBtn.addEventListener('click', () => setMenu(mobileMenu.dataset.open !== 'true'));
  // pages (like the slider) can recolour the bar when their background changes
  document.addEventListener('nav:color', (e) => setNav(e.detail.bg, e.detail.theme));
  // "Log in", or the name of who is logged in
  const paint = (u) =>
    document.querySelectorAll('.js-account').forEach((a) => {
      (a.querySelector('.js-account-name') || a).textContent = u ? `Hi, ${u.name.split(' ')[0]}` : 'Log in';
    });
  paint(currentUser());
  document.addEventListener('auth:change', (e) => paint(e.detail));
}
