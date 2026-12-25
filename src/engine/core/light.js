/* First paint of the 3D pages: the page is complete at once, with snapshots of the finished burgers taken from the
   same 3D models (tools/snapshots.py). The live 3D (awake.js decides when) starts in the same pose and takes over.
   The pictures of food show the Non-Veg start of a page. With Veg on, those pages wait for their live 3D instead.     */
import { textTimeline, scrollText } from '@/engine/core/text';
import {
  slots,
  slotPx,
  stageBox,
  stagePx,
  REF_H,
  layRing,
  ringWords,
  isTall,
  VIEW3D,
  halfView,
  VIEW,
  GAME,
  waitingBox,
} from '@/engine/three/fit';
import { getBuild, hasBuild, changesOf } from '@/state/build';
import { isVeg } from '@/state/diet';
import { fillInfo } from '@/engine/core/shop-info';
import { mountTrays, mountKids, OWN } from '@/engine/shop/choices';
import SNAP from '@/data/snapshots.json';
import { gsap } from '@/engine/core/gsap';
import { asset } from '@/lib/asset';

const vw = () => document.documentElement.clientWidth,
  vh = () => document.documentElement.clientHeight;
/* put a snapshot so that its anchor (the point the burger turns around) is at x, y and one 3D unit is `px` pixels */
function put(img, m, x, y, px) {
  const k = px / m.ppu;
  Object.assign(img.style, {
    width: `${m.w * k}px`,
    height: `${m.h * k}px`,
    left: `${x - m.ax * m.w * k}px`,
    top: `${y - m.ay * m.h * k}px`,
  });
}
function image(host, m, cls) {
  const i = new Image();
  i.src = asset(`img/3d/${m.src}`);
  i.alt = '';
  i.decoding = 'async';
  i.width = m.w;
  i.height = m.h;
  i.className = `js-snap pointer-events-none absolute z-[2] max-w-none ${cls || ''}`;
  host.append(i);
  return i;
}
/* clicks before the 3D is ready are kept and played afterwards */
function keepClicks(container, find) {
  let last = null;
  const f = (e) => {
    const s = find(e.target);
    if (s) last = s;
  };
  container.addEventListener('click', f);
  return () => {
    container.removeEventListener('click', f);
    if (last) container.querySelector(last)?.click();
  };
}
const leave = (imgs) =>
  gsap.to(imgs, {
    autoAlpha: 0,
    duration: 0.35,
    ease: 'power1.out',
    onComplete: () => imgs.forEach((i) => i.remove()),
  });

/* ------------------------------------------------------------------ burgers page: the first burger and its two neighbours */
function burgers(container) {
  const section = container.querySelector('.slider'),
    info = container.querySelector('.slide-info');
  let intro;
  const imgs = [
    ['center', SNAP.line_center],
    ['next', SNAP.line_next],
    ['prev', SNAP.line_prev],
  ]
    .filter(([slot]) => Math.abs(slots()[slot].nx) < 1.3)
    .map(([slot, m]) => [slot, m, image(section, m, slot === 'center' ? '' : 'short:hidden')]);
  const lay = () => {
    const S = slots(),
      W = vw(),
      H = vh();
    imgs.forEach(([slot, m, i]) => {
      const v = S[slot];
      put(i, m, ((v.nx + 1) / 2) * W, ((1 - v.ny) / 2) * H, slotPx(v, m.tall, W, H));
    });
  };
  lay();
  addEventListener('resize', lay);
  const ctx = gsap.context(() => {
    intro = gsap
      .timeline({ paused: true })
      .add(textTimeline(info).play(), 0)
      .from(
        imgs.map((x) => x[2]),
        { y: (k) => (k ? 26 : -46), autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' },
        0,
      )
      .from(
        container.querySelectorAll('.js-specs > *, .js-next-card, .js-prev-card, .slider-ctrl > *'),
        { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.7, ease: 'power3.out' },
        0.3,
      );
  }, container);
  const replay = keepClicks(
    container,
    (t) => ['.js-btn-next', '.js-btn-prev', '.js-next-card', '.js-prev-card'].find((s) => t.closest(s)) || null,
  );
  return {
    intro,
    ctx,
    done() {
      removeEventListener('resize', lay);
      intro.progress(1);
      leave(imgs.map((x) => x[2]));
      replay();
    },
  };
}

/* ------------------------------------------------------------------ builder: the Classic on its plate. Any other burger is opened live */
function customize(container) {
  const picked = new URLSearchParams(location.search).get('burger');
  const b = getBuild();
  if (picked || (hasBuild() && (b.base !== 'classic' || changesOf(b).length))) return null;
  const section = container.querySelector('.js-builder'),
    stage = container.querySelector('.js-stage'),
    m = SNAP.plate_classic,
    img = image(section, m);
  let intro;
  ringWords(container.querySelector('.js-ring'), b);
  const lay = () => {
    layRing(section);
    const q = stageBox(stage.getBoundingClientRect()),
      o = section.getBoundingClientRect();
    put(img, m, q.x - o.left + q.w / 2, q.y - o.top + q.h / 2, stagePx(q.w, q.h, REF_H) * VIEW());
  };
  lay();
  addEventListener('resize', lay);
  const ctx = gsap.context(() => {
    intro = gsap
      .timeline({ paused: true })
      .add(textTimeline(container.querySelector('.js-left')).play(), 0)
      .from(img, { y: -40, autoAlpha: 0, duration: 0.9, ease: 'expo.out' }, 0)
      .from(
        container.querySelector('.js-panel'),
        {
          ...(matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5)').matches ? { y: 90 } : { x: 90 }),
          autoAlpha: 0,
          duration: 0.85,
          ease: 'expo.out',
          clearProps: 'transform',
        },
        0.1,
      );
    scrollText(container, { skip: [section], ctx: gsap.context(() => {}, container) });
  }, container);
  const replay = keepClicks(container, (t) => {
    const c = t.closest('.js-card'),
      k = t.closest('.js-tab'),
      g = t.closest('[data-go]'),
      x = t.closest('[data-take]');
    return c
      ? `.js-card[data-id="${c.dataset.id}"]`
      : k
        ? `#${k.id}`
        : x
          ? `[data-take="${x.dataset.take}"]`
          : g
            ? `[data-go="${g.dataset.go}"]`
            : t.closest('.js-explode')
              ? '.js-explode'
              : null;
  });
  return {
    intro,
    ctx,
    done() {
      removeEventListener('resize', lay);
      intro.progress(1);
      leave([img]);
      replay();
    },
  };
}
/* ------------------------------------------------------------------ pages with a 3D panel (login, sign up, map, game, tracking) */
function panel(name, box, text, { prepare, from, view = null, place = null } = {}) {
  return (container) => {
    if (prepare && prepare(container) === false) return null;
    const phone = view ? isTall() : innerWidth <= 820 || innerWidth / innerHeight < 0.8,
      host = container.querySelector(box),
      m = SNAP[`${name}_${phone ? 'phone' : 'desk'}`];
    if (!host || !m) return null;
    const img = new Image();
    img.src = asset(`img/3d/${m.src}`);
    img.alt = '';
    img.decoding = 'async';
    img.width = m.w;
    img.height = m.h;
    img.className =
      'js-snap pointer-events-none absolute ' + (view || place ? 'max-w-none' : 'inset-0 size-full object-cover');
    host.prepend(img);
    // same size as the live 3D will have in a stage of this shape
    const lay = () => {
      if (place) {
        put(img, m, ...place(container, host));
        return;
      }
      const w = host.clientWidth,
        h = host.clientHeight,
        v = view(),
        k = h / halfView(v, w, h) / (m.h / halfView(v, m.w, m.h));
      Object.assign(img.style, {
        width: `${m.w * k}px`,
        height: `${m.h * k}px`,
        left: `${(w - m.w * k) / 2}px`,
        top: `${(h - m.h * k) / 2}px`,
      });
    };
    if (view || place) {
      lay();
      addEventListener('resize', lay);
    }
    let intro;
    const group = container.querySelector(text);
    const ctx = gsap.context(() => {
      intro = gsap
        .timeline({ paused: true })
        .add(textTimeline(group).play(), 0)
        .from(img, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, 0);
      if (from)
        intro.from(
          container.querySelectorAll(from),
          { y: 24, autoAlpha: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out' },
          0.2,
        );
      scrollText(container, { skip: [group.closest('section'), group], ctx: gsap.context(() => {}, container) });
    }, container);
    // what is clicked or sent before the page's own code is in waits for it. From `data-live` on the page answers itself, so no click counts twice
    let last = null,
      form = null;
    const hold = (e) => {
      if (container.dataset.live) return;
      if (e.type === 'submit') {
        e.preventDefault();
        e.stopPropagation();
        form = e.target;
      } else if (!e.target.closest(OWN)) last = e.target.closest('button, a[href^="#"]') || last;
    };
    container.addEventListener('submit', hold, true);
    container.addEventListener('click', hold);
    return {
      intro,
      ctx,
      done() {
        removeEventListener('resize', lay);
        container.removeEventListener('submit', hold, true);
        container.removeEventListener('click', hold);
        intro.progress(1);
        leave([img]);
        if (form) form.requestSubmit();
        else if (last?.isConnected && last.type !== 'submit') last.click();
      },
    };
  };
}
/* the game's box, where the live game will put it */
const gamePlace = (c, stage) => {
  const r = stage.getBoundingClientRect(),
    b = waitingBox(r, c.querySelector('.js-start-main'), c.querySelector('.js-info'));
  return [r.width / 2, ((1 - b.y / GAME.hh) / 2) * r.height, (b.s * r.height) / (2 * GAME.hh)];
};
const noOrders = (container) => {
  let some = true;
  try {
    some =
      !!localStorage.getItem('bb:hasOrders') ||
      Object.keys(JSON.parse(localStorage.getItem('bb:orders') || '{}')).length > 0;
  } catch {
    /* treat as "has orders": the full page decides */
  }
  if (some || new URLSearchParams(location.search).get('order')) return false;
  const q = (s) => container.querySelector(s),
    miss = q('.js-track-missing');
  miss.classList.remove('hidden');
  miss.classList.add('flex');
  q('.js-track-body').classList.add('hidden');
  q('.js-missing-title').innerHTML = 'No orders <span class="whitespace-nowrap">yet<span class="dot">.</span></span>';
  q('.js-missing-text').textContent = 'Place an order and follow it here — from the kitchen to your door.';
  [q('.js-label-shop'), q('.js-label-home')].forEach((l) => {
    l.style.display = 'none';
  });
  return true;
};
const meat = (f) => (container) => (isVeg() ? null : f(container));
export const LIGHT = {
  burgers: meat(burgers),
  customize: meat(customize),
  combos: meat(
    panel('combos', '.js-stage', '.js-hero-text', { from: '.js-ticket', view: VIEW3D.combos, prepare: mountTrays }),
  ),
  kids: meat(
    panel('kids', '.js-stage', '.js-hero-text', { from: '.js-ticket', view: VIEW3D.kids, prepare: mountKids }),
  ),
  login: meat(panel('login', '.js-burger', '.auth-hero', { from: '.auth-form > *' })),
  signup: panel('signup', '.js-burger', '.auth-hero', { from: '.auth-form > *' }),
  contact: panel('contact', '.js-map', '.contact-info', {
    prepare: (c) => {
      fillInfo(c);
      c.querySelector('.js-tip').style.visibility = 'hidden';
    },
  }),
  play: panel('play', '.js-stage', '.js-screen-start', {
    place: gamePlace,
    prepare: (c) => {
      c.querySelector('.js-screen-hud').style.display = 'none';
    },
  }),
  track: panel('track', '.js-map', '.js-track-missing', { prepare: noOrders }),
};

/** homepage, only on machines without a graphics chip: a snapshot of the first bun until the 3D is asked for */
export function heroSnapshot(container) {
  if (getBuild().bun !== 'brioche') return () => {};
  const p = innerWidth <= 820 || innerWidth / innerHeight < 0.8,
    m = SNAP.hero_bun,
    host = container.querySelector('#craft'),
    img = image(host, m),
    W = vw(),
    H = vh();
  // the same sums as fitStates() and place() in home.js: on phones the bun stands in the space above the text
  const top = p
      ? host.querySelector(':scope > div.relative').getBoundingClientRect().top - host.getBoundingClientRect().top - 14
      : 0,
    free = Math.max(110, top - 70);
  const nx = p ? 0 : 0.4,
    ny = p ? 1 - 2 * ((70 + free / 2) / innerHeight) : -0.1,
    px = Math.min(((p ? 1.35 : 1.55) * H) / 6.376, (W * (p ? 0.84 : 0.5)) / 2.8, p ? (free * 0.92) / 0.6 : Infinity);
  put(img, m, ((nx + 1) / 2) * W, ((1 - ny) / 2) * H, px);
  gsap.from(img, { y: -60, autoAlpha: 0, duration: 0.9, ease: 'expo.out' });
  return () => leave([img]);
}
