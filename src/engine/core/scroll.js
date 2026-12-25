/* Smooth scrolling. Only where there is a wheel: touch devices keep their native scrolling. */
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';
import { shared } from './shared';

export function setupScroll() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    shared.lenis = lenis;
  }
  history.scrollRestoration = 'manual';
}

export function toTop() {
  scrollTo(0, 0);
  shared.lenis?.scrollTo(0, { immediate: true, force: true });
}

export function scrollToHash(hash, immediate) {
  const el = hash && hash.length > 1 && document.querySelector(hash);
  if (!el) return;
  if (shared.lenis) shared.lenis.scrollTo(el, { duration: 1.6, immediate, force: true });
  else el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
}
