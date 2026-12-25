/* The Stack Tray: how a burger, fries, a drink, a side and a dip fit together in one box.
   buildTray(combo) -> { group, items: [{ id, label, node, home, up, from }], tall, wide }. pack(t) places everything:
   t.open 0..1 lifts it all apart, and every item has its own drop (item.p 0..1) for the packing animation             */
import * as THREE from 'three';
import { product } from '@/engine/three/menu3d';
import { burgerProduct } from '@/engine/three/burger-card';
import { BASES, KIT } from '@/data/kit';
import { DRINKS, SIDES, SIZES } from '@/data/menu';

/* where things stand in the tray (z runs towards the viewer), and how far "unpack" lifts them */
const SPOT = {
  box: [-1.92, 0.04, 0.12],
  fries: [0.82, 0.05, -0.62],
  drink: [2.36, 0.05, -0.62],
  side: [1.72, 0.05, 1.05],
};
export async function buildTray(c) {
  const [tray, box, burger, fries, drink, side, dip] = await Promise.all([
    product('tray'),
    product('box'),
    burgerProduct(BASES[c.burger]),
    product('fries', c.fries),
    product(c.drink[0], c.drink[1]),
    product(c.side[0], c.side[1]),
    product('dip'),
  ]);
  const group = new THREE.Group(),
    items = [];
  const add = (id, label, node, home, up, k = 1) => {
    const g = new THREE.Group();
    g.add(node);
    g.scale.setScalar(k);
    group.add(g);
    items.push({ id, label, node: g, home, up, p: 1, sq: 0, k });
    return g;
  };
  add('tray', 'The Stack Tray', tray.group, [0, 0, 0], [0, 0, 0]);
  // the burger box serves as an open dish here: its lid stays off, so you see the burger
  box.parts.lid.visible = false;
  add('box', 'Burger box', box.group, SPOT.box, [-0.7, 0.75, 0.25], 1.02);
  add('burger', BASES[c.burger].name, burger.group, [SPOT.box[0], 0.1, SPOT.box[2]], [-0.7, 1.75, 0.25], 0.92);
  add(
    'fries',
    `Fries · ${SIZES[c.fries]}`,
    fries.group,
    SPOT.fries,
    [0.15, 1.9, -0.1],
    { m: 0.93, l: 0.84, s: 1 }[c.fries],
  );
  add(
    'drink',
    `${DRINKS[c.drink[0]].name} · ${SIZES[c.drink[1]]}`,
    drink.group,
    SPOT.drink,
    [0.8, 1.1, -0.1],
    c.drink[1] === 'l' ? 0.92 : 1,
  );
  add('side', SIDES[c.side[0]].name, side.group, SPOT.side, [0.75, 0.35, 1.0], 0.82 * (side.k || 1));
  add('dip', `${SIDES[c.side[0]].dip} dip`, dip.group, [-0.02, 0.05, 1.18], [-0.35, 0.3, 1.1], 1);
  const sauce =
    Object.values(KIT).find((k) => SIDES[c.side[0]].dip.toLowerCase().includes(k.short.toLowerCase().split(' ')[0])) ||
    KIT.smoke;
  dip.group.traverse((o) => {
    if (o.isMesh && /sauce/.test(o.material.name)) {
      o.material = o.material.clone();
      o.material.color.set(sauce.dot);
    }
  });
  const t = { group, items, drink, fries, side, burger, open: 0, tall: 3.75, wide: 7.3 };
  t.pack = () =>
    items.forEach((it) => {
      const e = t.open * t.open * (3 - 2 * t.open),
        u = it.p,
        air = u >= 1 ? 0 : (1 - u * u) * 6.5;
      it.node.visible = u > 0.001;
      it.node.position.set(it.home[0] + it.up[0] * e, it.home[1] + it.up[1] * e + air, it.home[2] + it.up[2] * e);
      it.node.rotation.set((1 - Math.min(1, u)) * 0.5, (1 - Math.min(1, u)) * 1.4, 0);
      it.node.scale.set(it.k * (1 + it.sq * 0.05), it.k * (1 - it.sq * 0.12), it.k * (1 + it.sq * 0.05));
    });
  t.pack();
  return t;
}
