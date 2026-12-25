/* Word-by-word text animation for every [data-split] element.
   data-split="head"  big serif titles  — words rise out of a mask with a slight rotation
   data-split="line"  labels / numbers  — words slide up out of a mask
   data-split="body"  paragraphs        — words fade in from a soft blur, one after another
   data-reveal        buttons / groups  — fade + lift as one piece                                    */

import { gsap, ScrollTrigger, SplitText } from '@/engine/core/gsap';
const STEP = { line: 0.07, head: 0.22, body: 0.16, reveal: 0.1 };
const BLUR = matchMedia('(pointer: fine)').matches;

function split(el) {
  const type = el.dataset.split;
  const masked = type === 'head' || type === 'line';
  const s = SplitText.create(el, { type: 'words', wordsClass: 'w', aria: 'none', mask: masked ? 'words' : undefined });
  if (masked) s.masks.forEach((m) => m.classList.add('w-mask'));
  el._split = s;
  return { type, words: s.words };
}

function add(tl, el, at) {
  if (el.hasAttribute('data-reveal')) {
    tl.fromTo(el, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out' }, at);
    return STEP.reveal;
  }
  const { type, words } = split(el);
  if (type === 'head') {
    tl.fromTo(
      words,
      { yPercent: 118, rotate: 7, transformOrigin: '0% 100%' },
      { yPercent: 0, rotate: 0, duration: 1.35, ease: 'expo.out', stagger: 0.085 },
      at,
    );
  } else if (type === 'line') {
    tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.05 }, at);
  } else {
    // soft blur on desktop; phones skip the (costly) filter and keep the fade + rise
    tl.fromTo(
      words,
      BLUR ? { autoAlpha: 0, y: 16, filter: 'blur(8px)' } : { autoAlpha: 0, y: 16 },
      BLUR
        ? { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.05, ease: 'power3.out', stagger: 0.02 }
        : { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.02 },
      at,
    );
  }
  return STEP[type] ?? 0.1;
}

/** Build one timeline that plays all text inside `group` in reading order. */
export function textTimeline(group, opts = {}) {
  const tl = gsap.timeline({ paused: true, ...opts });
  let at = 0;
  group.querySelectorAll('[data-split], [data-reveal]').forEach((el) => {
    at += add(tl, el, at);
  });
  group.querySelectorAll('.note').forEach((n, i) => {
    tl.fromTo(n, { '--ln': 0 }, { '--ln': 1, duration: 1.1, ease: 'expo.out' }, 0.25 + i * 0.12);
  });
  return tl;
}

/** Scroll-triggered reveals for every section/footer/row in `scope`.
    Inside a gsap.context by default; pass { ctx } to build each section lazily as it nears the viewport
    (nothing runs at load for content further down). */
export function scrollText(scope, { skip = [], ctx = null } = {}) {
  const groups = [...scope.querySelectorAll('section, footer, .menu-row')].filter(
    (g) => !skip.includes(g) && !(g.tagName === 'SECTION' && g.querySelector('.menu-row')),
  );
  const build = (g) => {
    const tl = textTimeline(g);
    if (!tl.getChildren().length) return;
    const st = ScrollTrigger.create({
      trigger: g,
      start: g.classList.contains('menu-row') ? 'top 90%' : 'top 68%',
      onEnter: () => tl.play(),
      onLeaveBack: () => tl.reverse(),
    });
    if (st.scroll() > st.start) tl.progress(1); // already scrolled past (reload / hash link)
  };
  if (!ctx) {
    groups.forEach(build);
    return;
  }
  // lazy: a section's words are split and its trigger created only as it comes near the viewport, one section per free
  // moment (never several in one go: that would hold up scrolling on a phone)
  const queue = [];
  let busy = false,
    gone = false;
  const free = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 16);
  const next = () => {
    const g = queue.shift();
    if (!g || gone) {
      busy = false;
      return;
    }
    ctx.add(() => build(g));
    free(next);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          queue.push(e.target);
        }
      });
      if (queue.length && !busy) {
        busy = true;
        free(next);
      }
    },
    { rootMargin: '0px 0px 75% 0px' },
  );
  groups.forEach((g) => io.observe(g));
  ctx.add(() => () => {
    gone = true;
    io.disconnect();
  });
}
