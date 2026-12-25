/* One simple dialog for the whole site: a card in the middle, a sheet from below on phones. const m = modal({ label, body, wide }); m.close() */
import { icon } from '@/engine/core/icon';
import { gsap } from '@/engine/core/gsap';
import { shared } from '@/engine/core/shared';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let open = null;
export function modal({ label, body, wide = false, onClose }) {
  open?.close(true);
  const last = document.activeElement,
    root = document.createElement('div'),
    locked = document.documentElement.style.overflow === 'hidden';
  root.className = 'modal fixed inset-0 z-[73]';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', label);
  root.innerHTML = `<div class="m-back absolute inset-0 bg-ink/60 backdrop-blur-[4px]"></div><div class="m-wrap absolute inset-0 flex items-center justify-center p-4 max-sm:items-end max-sm:p-0" data-lenis-prevent>
    <div class="m-card relative flex max-h-[min(860px,calc(100dvh-32px))] w-full ${wide ? 'max-w-[900px]' : 'max-w-[480px]'} flex-col overflow-hidden rounded-[30px] bg-paper text-ink shadow-[0_40px_90px_-30px_rgba(0,0,0,.7)] max-sm:max-h-[92dvh] max-sm:rounded-b-none">
      <button type="button" class="m-close absolute top-3 right-3 z-[5] grid size-11 place-items-center rounded-full bg-ink text-paper transition-transform duration-300 hover:rotate-90" aria-label="Close">${icon('close', 'size-[21px]')}</button>${body}</div></div>`;
  document.body.append(root);
  document.documentElement.style.overflow = 'hidden';
  shared.lenis?.stop();
  const card = root.querySelector('.m-card');
  if (!REDUCED)
    gsap
      .timeline()
      .fromTo(root.querySelector('.m-back'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
      .fromTo(
        card,
        { y: 60, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out', clearProps: 'transform' },
        0.03,
      );
  const api = {
    root,
    card,
    close(fast) {
      if (open !== api) return;
      open = null;
      removeEventListener('keydown', key, true);
      const done = () => root.remove();
      fast || REDUCED
        ? done()
        : gsap
            .timeline({ onComplete: done })
            .to(card, { y: 40, autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
            .to(root.querySelector('.m-back'), { autoAlpha: 0, duration: 0.18 }, 0.06);
      if (!locked) {
        document.documentElement.style.overflow = '';
        shared.lenis?.start();
      }
      last?.focus?.({ preventScroll: true });
      onClose?.();
    },
  };
  const key = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      api.close();
    }
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button, input, textarea, select, a[href]')].filter(
        (x) => x.offsetParent && !x.disabled,
      ),
      a = document.activeElement;
    if (!f.length) return;
    if (!root.contains(a)) {
      e.preventDefault();
      f[0].focus();
    } else if (e.shiftKey && a === f[0]) {
      e.preventDefault();
      f.at(-1).focus();
    } else if (!e.shiftKey && a === f.at(-1)) {
      e.preventDefault();
      f[0].focus();
    }
  };
  addEventListener('keydown', key, true);
  root.addEventListener('click', (e) => {
    if (e.target.closest('.m-close') || e.target.matches('.m-wrap, .m-back')) api.close();
  });
  open = api;
  root.querySelector('.m-close').focus({ preventScroll: true });
  return api;
}
export const modalOpen = () => !!open;
