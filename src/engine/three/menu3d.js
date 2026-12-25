/* The menu extras in 3D: fries, drinks, sides, packaging and toys (modelled in blender/menu.py, files in assets/models/menu).

     const p = await product('fries', 'm');      // { group, tall, wide, parts, loose }
     p.loose.pose((piece, i) => dy)               // every fry, ring and nugget is its own piece

   Packaging is printed matte card, food is dry and crisp: no clear coat and a low studio reflection anywhere.      */
import * as THREE from 'three';
import { loadGLB, LITE } from '@/engine/three/gl';
import { SIDES } from '@/data/menu';
import { asset } from '@/lib/asset';

const url = (f) => `models/menu/${f}${LITE ? '-mobile' : ''}.glb`;
const V3 = THREE.Vector3,
  M4 = new THREE.Matrix4(),
  P = new V3(),
  S = new V3(),
  Q = new THREE.Quaternion(),
  QE = new THREE.Quaternion(),
  E = new THREE.Euler();
const done = new WeakSet();

/** how each surface feels */
function dress(root, kind) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material;
    if (done.has(m)) return;
    done.add(m);
    if (m.map) m.map.anisotropy = 8;
    m.metalness = 0;
    // the studio lights are tuned for dark, seared food: bright print and pale crumb are held back so red stays ketchup red
    if (kind === 'food') m.color.setRGB(0.88, 0.71, 0.47);
    else m.color.setScalar(kind === 'toy' ? 0.95 : 0.56);
    if (kind === 'food') {
      m.envMapIntensity = 0.6;
      m.normalScale?.multiplyScalar(1.15);
    } else if (kind === 'toy') {
      m.envMapIntensity = 0.7;
    } else {
      m.roughness = Math.max(m.roughness, 0.86);
      m.envMapIntensity = 0.6;
    }
    if (/liner|boat|tray|bitey|box|bag|carton|print|tooth/.test(m.name)) m.side = THREE.DoubleSide;
    if (/eye/.test(m.name)) {
      m.color.setScalar(0.95);
      m.roughness = 0.34;
      m.envMapIntensity = 1;
    }
    if (/sauce/.test(m.name)) {
      m.roughness = 0.38;
      m.envMapIntensity = 1;
    }
  });
  return root;
}

/** loose food: one InstancedMesh per shape. The pieces lower in the heap are a little darker, as in a real pile */
class Loose {
  constructor(nodes) {
    this.group = new THREE.Group();
    this.list = [];
    const shapes = new Map();
    const ys = nodes.map((n) => n.position.y),
      lo = Math.min(...ys),
      hi = Math.max(...ys);
    nodes.forEach((n, i) => {
      if (!shapes.has(n.geometry)) shapes.set(n.geometry, []);
      shapes.get(n.geometry).push({
        i,
        pos: n.position.clone(),
        quat: n.quaternion.clone(),
        s: n.scale.x,
        h: (n.position.y - lo) / Math.max(0.01, hi - lo),
      });
    });
    for (const [geo, at] of shapes) {
      const im = new THREE.InstancedMesh(geo, nodes[0].material, at.length);
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      this.group.add(im);
      at.forEach((a, j) => {
        im.setColorAt(j, new THREE.Color().setScalar(0.76 + 0.24 * Math.min(1, a.h * 1.4)));
        this.list.push({ ...a, im, j });
      });
    }
    this.list.sort((a, b) => a.i - b.i);
    this.n = this.list.length;
    this.show = this.n;
    this.rest();
  }
  /** f(piece) -> null (where it belongs) or { x, y, z, tilt, s } offsets */
  pose(f) {
    for (const p of this.list) {
      const o = p.i < this.show ? f?.(p) : { s: 0 };
      P.copy(p.pos);
      Q.copy(p.quat);
      let s = p.s;
      if (o) {
        P.x += o.x || 0;
        P.y += o.y || 0;
        P.z += o.z || 0;
        if (o.tilt) {
          QE.setFromEuler(E.set(o.tilt, 0, o.tilt * 0.6));
          Q.premultiply(QE);
        }
        if (o.s !== undefined) s *= Math.max(1e-4, o.s);
      }
      p.im.setMatrixAt(p.j, M4.compose(P, Q, S.setScalar(s)));
    }
    this.group.children.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
  }
  rest() {
    this.pose(null);
  }
}

/* node names carry the size in the shared files ("pack_m", "pm012"): find the parts of one size */
function open(root, kind) {
  const src = root.clone(true),
    loose = [],
    parts = {};
  [...src.children].forEach((c) => {
    if (/^p[sml]?\d{3}/.test(c.name) && c.isMesh) {
      loose.push(c);
      src.remove(c);
    } else parts[c.name.replace(/_[sml](\.?\d{3})?$/, '')] = c;
  });
  dress(src, kind);
  let l = null;
  if (loose.length) {
    loose.forEach((m) => dress(m, 'food'));
    l = new Loose(loose);
    src.add(l.group);
  }
  return { group: src, parts, loose: l };
}
const texs = new Map();
const tex = (src, like) => {
  if (!texs.has(src))
    texs.set(
      src,
      new THREE.TextureLoader().loadAsync(src).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = like.flipY;
        t.anisotropy = 8;
        return t;
      }),
    );
  return texs.get(src);
};

const DIM = {
  fries: { s: [1.95, 1.7], m: [2.5, 2.05], l: [3.05, 2.45] },
  drink: { s: [2.1, 1.5], m: [2.9, 1.7], l: [3.7, 1.95] },
  boat: [1.45, 2.7],
  box: [1.6, 3],
  tray: [3.7, 7.2],
  bag: [4.45, 3.5],
  bitey: [3.1, 3.9],
  dip: [0.3, 0.6],
  sir: [1.6, 1.3],
  buggy: [1.25, 1.75],
  zing: [1.5, 1.4],
  fizz: [1.6, 1.5],
  snail: [1.15, 1.65],
  seed: [1.3, 1],
};

/** product('fries', 's'|'m'|'l') · ('cola'|'lime'|'orange', size) · ('onion'..., size) · ('box'|'tray'|'bag'|'bitey'|'boat'|'dip') · ('toy', 'zing') */
export async function product(id, size = 'm') {
  if (id === 'fries') {
    const g = await loadGLB(url('fries')),
      p = open(g.scene.getObjectByName(`fries_${size}`), 'card');
    [p.tall, p.wide] = DIM.fries[size];
    return p;
  }
  if (['cola', 'lime', 'orange'].includes(id)) {
    const g = await loadGLB(url('drinks')),
      p = open(g.scene.getObjectByName(`drink_${size}`), 'card');
    [p.tall, p.wide] = DIM.drink[size];
    const cup = p.parts.cup.isMesh ? p.parts.cup : p.parts.cup.children[0];
    const first = cup.material;
    cup.material = first.clone();
    done.add(cup.material);
    p.flavour = async (f) => {
      cup.material.map = f === 'cola' ? first.map : await tex(asset(`img/cups/cup_${size}_${f}.webp`), first.map);
    };
    await p.flavour(id);
    return p;
  }
  if (SIDES[id]) {
    const [food, tray] = await Promise.all([loadGLB(url(`side_${id}`)), loadGLB(url('boat'))]),
      p = open(food.scene.getObjectByName('part'), 'food'),
      boat = open(tray.scene.getObjectByName('part'), 'card');
    p.boat = boat.group;
    p.group.add(boat.group);
    p.loose.group.position.y = 0.1;
    p.loose.group.scale.setScalar(1.16);
    p.resize = (z) => {
      p.loose.show = SIDES[id].pcs[z];
      const k = { s: 0.88, m: 1, l: 1.08 }[z];
      p.size = z;
      p.k = k;
      p.loose.rest();
    };
    p.resize(size);
    [p.tall, p.wide] = DIM.boat;
    return p;
  }
  const f = id === 'toy' ? `toy_${size}` : id,
    g = await loadGLB(url(f)),
    p = open(g.scene.getObjectByName('part'), id === 'toy' ? 'toy' : 'card');
  [p.tall, p.wide] = DIM[id === 'toy' ? size : id];
  return p;
}
/** start the download early */
export const warm3d = (...files) => files.forEach((f) => loadGLB(url(f)).catch(() => {}));
