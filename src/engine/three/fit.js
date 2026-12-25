/* Where the burgers sit on screen. Shared by the live 3D pages and by the first-paint snapshots (light.js), so the
   snapshot and the 3D that takes over are in exactly the same place. No three.js in here.                         */
import { layersOf, BASES, KIT } from '@/data/kit';

export const FOV = 24,
  CAM_DIST = 15,
  CROWN_H = 0.86;
/** world units per half screen height at the burger's depth */
export const HALF_H = Math.tan(((FOV / 2) * Math.PI) / 180) * CAM_DIST;
export const isStack = () => matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5)').matches; // same as the CSS "stack" variant
export const isShort = () => innerHeight <= 560 && innerWidth > innerHeight;

/* ------------------------------------------------------------------ the builder
   how much of its stage the burger fills: half of what would fit, so there is air for the falling pieces, the ring
   and the controls. Small stages (phones) get a bit more                                                          */
export const PLATE = 0.82,
  PLATE_R = 2.4 * PLATE,
  REST_TILT = 0.2;
export const VIEW = () => (isStack() ? 0.62 : isShort() ? 0.7 : 0.5);
/** the free box inside the stage (the "See inside" button keeps the bottom strip) */
export const stageBox = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height - (isStack() || isShort() ? 0 : 54) });
/** pixels per unit for a burger `height` units tall in a box of W x H pixels */
export function stagePx(W, H, height, tilt = REST_TILT) {
  const below = PLATE_R * Math.sin(0.297 + tilt),
    wpp = (2 * HALF_H) / (document.documentElement.clientHeight || innerHeight);
  return Math.min((H * 0.94) / (height * 0.93 + below), (W * 0.9) / (PLATE_R * 2), 1.75 / wpp);
}
export const heightOf = (build) => layersOf(build).height + CROWN_H;
/** the plate never moves while a burger is being changed: size and place are worked out for this height, and the burger grows up from there */
export const REF_H = heightOf(BASES.classic);

/* the Stack Tray and Bitey: what the camera has to fit into their stage. Used by the live 3D and by the first picture, so both are the same size */
export const isTall = () =>
  matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5), (max-height: 560px) and (orientation: landscape)').matches; // the text sits above the stage, not beside it
export const VIEW3D = {
  combos: () => ({
    tall: 3.75,
    wide: 8.6,
    room: isTall() ? 1.4 : 1.5,
    aim: isTall() ? 0.27 : 0.36,
    elev: 0.36,
    spin: -0.2,
  }),
  kids: () => ({ tall: 3.3, wide: 8.7, room: isTall() ? 1.45 : 1.75, aim: 0.42, elev: 0.3, spin: -0.22 }),
};
/** half of the scene's height that a stage of this shape shows */
export const halfView = (v, w, h) =>
  Math.max(v.tall * v.room, (v.wide * h) / w) / 2 + v.wide * 0.3 * Math.tan((11 * Math.PI) / 180);

/* the game's box. Used by the live game and by the first picture, so both are in the same place. All in 3D units; r = the stage on screen */
export const GAME = { fov: 30, z: 22 };
GAME.hh = Math.tan(((GAME.fov / 2) * Math.PI) / 180) * GAME.z;
export const gameBox = (r) => {
  const w = Math.min(2.9, Math.max(1.7, GAME.hh * (r.width / Math.max(1, r.height)) * 0.42));
  return { w, s: w / 1.5, y: -GAME.hh * (matchMedia('(pointer: coarse)').matches ? 0.6 : 0.66) };
};
/** before the game the box waits in the free space under the Start button, whatever the screen */
export function waitingBox(r, startBtn, infoEl) {
  const p = gameBox(r),
    a = startBtn?.getBoundingClientRect(),
    info = infoEl?.getBoundingClientRect();
  if (!a?.height || !r.height) return p;
  const wpp = (2 * GAME.hh) / r.height,
    top = a.bottom - r.top + 14,
    side = r.width > 820 && r.width / r.height > 0.8,
    bottom = side || !info?.height ? r.height - 16 : info.top - r.top - 8,
    room = Math.max(40, bottom - top);
  const s = Math.min(p.s, (room * wpp) / 2.05);
  return { s, y: GAME.hh - (top + room / 2) * wpp - 0.58 * s };
}

/** the ring sits under the 3D canvas, so it cannot live inside the stage: it is laid over the same spot */
export function layRing(section) {
  const b = section.querySelector('.js-ring-box'),
    stage = section.querySelector('.js-stage');
  if (!b || !stage) return;
  const q = stageBox(stage.getBoundingClientRect()),
    o = section.getBoundingClientRect();
  Object.assign(b.style, {
    left: `${q.x - o.left}px`,
    top: `${q.y - o.top}px`,
    width: `${q.w}px`,
    height: `${q.h}px`,
    right: 'auto',
    bottom: 'auto',
    padding: 0,
  });
}

/* ------------------------------------------------------------------ the ring's words
   Every ingredient is its own word on the circle, always in the same type. A change never turns or stretches the ring: the words that
   stay glide a little to make room, the new one fades in (mustard for a moment), the one that left fades out                        */
const NS = 'http://www.w3.org/2000/svg';
export function ringWords(ring, build, { gsap = null } = {}) {
  const host = ring?.querySelector('.js-ring-words');
  if (!host) return;
  const names = [
    ...new Set(
      layersOf(build)
        .filter((l) => !l.key.startsWith('crown'))
        .map((l) => KIT[l.id].short.toUpperCase()),
    ),
  ];
  const chars = names.reduce((a, n) => a + n.length + 3, 0),
    reps = Math.max(1, Math.floor(152 / chars)),
    all = [];
  for (let r = 0; r < reps; r++) names.forEach((n) => all.push(`${r}:${n}`));
  const total = all.reduce((a, k) => a + k.length + 1.2, 0),
    old = new Map([...host.children].map((t) => [t.dataset.k, t]));
  let at = 0;
  const go = (el, props, t = 0.8) =>
    gsap ? gsap.to(el, { ...props, duration: t, ease: 'power2.inOut', overwrite: 'auto' }) : null;
  host.setAttribute('font-size', total > 158 ? ((15 * 158) / total).toFixed(1) : '15');
  all.forEach((k) => {
    const w = (k.length + 1.2) / total,
      mid = (at + w / 2) * 100;
    at += w;
    let t = old.get(k);
    old.delete(k);
    if (t) {
      if (gsap) go(t.firstChild, { attr: { startOffset: `${mid}%` } });
      else t.firstChild.setAttribute('startOffset', `${mid}%`);
      return;
    }
    t = document.createElementNS(NS, 'text');
    t.dataset.k = k;
    t.setAttribute('text-anchor', 'middle');
    const p = document.createElementNS(NS, 'textPath');
    p.setAttribute('href', '#ring-path');
    p.setAttribute('startOffset', `${mid}%`);
    p.textContent = k.slice(2);
    t.appendChild(p);
    host.appendChild(t);
    if (gsap)
      gsap
        .timeline()
        .fromTo(t, { opacity: 0, fill: '#f2b32a' }, { opacity: 1, duration: 0.5, delay: 0.35 })
        .to(t, { fill: '#f4ecdd', duration: 1.2, clearProps: 'fill' }, 2.2);
  });
  old.forEach((t) => (gsap ? go(t, { opacity: 0, onComplete: () => t.remove() }, 0.3) : t.remove()));
}

/* ------------------------------------------------------------------ the line-up (burgers page)
   slots in NDC (x right, y up); hv = share of screen height, wv = max share of screen width                       */
export const isPortrait = () => innerWidth <= 820 || innerWidth / innerHeight < 0.8;
export const isPhone = () => innerWidth < 640;
export function slots() {
  // phones: one burger at a time, larger; the neighbours wait outside the screen
  if (isPhone()) {
    const out = { ny: 0.3, hv: 0.2, wv: 0.5 };
    return {
      center: innerHeight < 620 ? { nx: 0, ny: 0.34, hv: 0.27, wv: 0.7 } : { nx: 0, ny: 0.32, hv: 0.36, wv: 0.84 },
      next: { nx: 1.7, ...out },
      prev: { nx: -1.7, ...out },
      hidNext: { nx: 2.4, ...out },
      hidPrev: { nx: -2.4, ...out },
    };
  }
  if (isPortrait())
    return {
      center: innerHeight < 620 ? { nx: 0, ny: 0.3, hv: 0.24, wv: 0.6 } : { nx: 0, ny: 0.3, hv: 0.3, wv: 0.78 },
      next: { nx: 0.76, ny: 0.76, hv: 0.1, wv: 0.3 },
      prev: { nx: -0.84, ny: 0.46, hv: 0.09, wv: 0.28 },
      hidNext: { nx: 1.5, ny: 1.1, hv: 0.08, wv: 0.3 },
      hidPrev: { nx: -1.5, ny: 0.4, hv: 0.08, wv: 0.3 },
    };
  return {
    center: { nx: 0.02, ny: -0.08, hv: 0.46, wv: 0.36 },
    next: { nx: 0.82, ny: 0.6, hv: 0.17, wv: 0.15 },
    prev: { nx: -0.84, ny: -0.76, hv: 0.16, wv: 0.14 },
    hidNext: { nx: 1.35, ny: 1.05, hv: 0.14, wv: 0.12 },
    hidPrev: { nx: -1.35, ny: -1.15, hv: 0.14, wv: 0.12 },
  };
}
/** pixels per unit of a line-up burger (they are about 2.7 units wide with the lettuce) */
export const slotPx = (v, height, W, H) => Math.min((v.hv * H) / height, (v.wv * W) / 2.7);
