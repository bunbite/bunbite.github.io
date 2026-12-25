/* The counter on the menu page: every fries carton, cup and side dish as a live 3D card (studio.js) */
import { studio } from '@/engine/three/studio';
import { product } from '@/engine/three/menu3d';
import { COMBOS } from '@/data/menu';
import { isVeg } from '@/state/diet';
import { gsap } from '@/engine/core/gsap';
export function start(container, now) {
  const st = studio(container),
    sides = {},
    cups = {};
  // S, M and L are drawn at one scale, so the difference you see is the difference you get
  container.querySelectorAll('[data-fries]').forEach((el, i) =>
    st.card(el.querySelector('canvas'), {
      zone: el,
      look: 0.17,
      tall: 3.05,
      wide: 2.6,
      room: 1.08,
      spin: [-0.3, -0.15, 0.2][i],
      delay: i * 0.12,
      load: () => product('fries', el.dataset.fries),
    }),
  );
  container.querySelectorAll('[data-cup]').forEach((el, i) => {
    cups[el.dataset.cup] = st.card(el.querySelector('canvas'), {
      zone: el,
      look: 0.17,
      tall: 3.95,
      wide: 2.1,
      room: 1.06,
      spin: -0.12,
      delay: i * 0.12,
      load: () => product(now.flavour(), el.dataset.cup),
    });
  });
  container.querySelectorAll('[data-side]').forEach((el, i) => {
    const id = el.dataset.side;
    sides[id] = st.card(el.querySelector('canvas'), {
      zone: el,
      look: 0.42,
      room: 1.3,
      aim: 0.36,
      wide: 2.95,
      delay: (i % 3) * 0.1,
      load: () => product(id, now.size(id)),
    });
  });
  const tray = container.querySelector('[data-teaser=tray] canvas'),
    kid = container.querySelector('[data-teaser=bitey] canvas');
  const pack = async () => {
    const { buildTray } = await import('@/engine/three/tray3d');
    return buildTray(COMBOS[isVeg() ? 'combo-garden' : 'combo-classic']);
  };
  const meal =
    tray &&
    st.card(tray, { zone: tray.closest('[data-teaser]'), look: 0.34, room: 1.12, aim: 0.42, spin: -0.22, load: pack });
  if (kid)
    st.card(kid, {
      zone: kid.closest('[data-teaser]'),
      look: 0.28,
      tall: 3.7,
      wide: 4.6,
      room: 1.1,
      aim: 0.42,
      spin: -0.3,
      load: async () => {
        const [b, t] = await Promise.all([product('bitey'), product('toy', 'zing')]);
        b.lid = b.parts.lid;
        b.lid.rotation.x = -0.95;
        t.group.position.set(1.55, 0, 2.1);
        t.group.rotation.y = 0.25;
        b.group.add(t.group);
        return b;
      },
      onHop: (c) => {
        const l = c.obj.lid;
        gsap
          .timeline({ onUpdate: () => c.touch() })
          .to(l.rotation, { x: -0.1, duration: 0.16, ease: 'power3.in' })
          .to(l.rotation, { x: -0.95, duration: 0.5, ease: 'back.out(2.4)' });
      },
    });
  return {
    stop: () => st.stop(),
    st,
    diet() {
      meal?.swap(() => pack()).catch((e) => console.error(e));
    },
    side(id, z) {
      const c = sides[id];
      if (!c?.ready) return;
      c.obj.resize(z);
      c.touch();
      c.rain();
    },
    async flavour(f) {
      let i = 0;
      for (const c of Object.values(cups))
        if (c.ready) {
          const k = i++;
          setTimeout(() => {
            c.hop(0.8);
            setTimeout(() => c.obj.flavour(f).then(() => c.touch()), 180);
          }, k * 90);
        }
    },
  };
}
