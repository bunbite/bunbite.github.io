/* The little 3D ingredients on the cards of the builder and on the homepage's options: the same models as the burger itself.
   Every card is a small 2D canvas. The ingredient is rendered into a corner of the shared WebGL canvas just before the burger, copied
   over, and overwritten in the same frame, so it is never seen there. A card is painted again only when it changes (hover, select,
   first load): at rest the page draws nothing but the burger.   A card: { id, thumb: box, cv: canvas, sig: '', tone: colour when chosen } */
import * as THREE from 'three';
import { getGL, blobShadow, vw, vh } from '@/engine/three/gl';
import { partNode } from '@/engine/three/stack3d';
import { KIT, cheeseModel } from '@/data/kit';
import { gsap } from '@/engine/core/gsap';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tScene = null,
  tCam,
  coaster,
  tBlob,
  tRoot,
  renderer;
export const thumbs = new Map(); // ingredient -> { node, spin, on, hot, hop }
const C_OFF = new THREE.Color('#e6d9c1'),
  C_ON = new THREE.Color();
function setup() {
  if (tScene) return;
  const gl = getGL();
  renderer = gl.renderer;
  tScene = new THREE.Scene();
  tScene.environment = gl.env;
  tScene.environmentIntensity = 0.46;
  tCam = new THREE.PerspectiveCamera(24, 1.7, 0.1, 40);
  const k = new THREE.DirectionalLight(0xfff1e0, 1.75);
  k.position.set(-5, 6, 3);
  const f = new THREE.DirectionalLight(0xffe6cc, 0.45);
  f.position.set(5, 3, 5);
  coaster = new THREE.Mesh(
    new THREE.CircleGeometry(1.42, 64),
    new THREE.MeshBasicMaterial({ color: C_OFF.clone(), toneMapped: false }),
  );
  coaster.rotation.x = -Math.PI / 2;
  coaster.position.y = -0.04;
  tBlob = blobShadow(3.1);
  tRoot = new THREE.Group();
  tScene.add(k, f, new THREE.HemisphereLight(0xfff8ee, 0xb39a78, 0.22), coaster, tBlob, tRoot);
}
export async function loadThumb(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  setup();
  const t = { id, node: null, spin: -0.5, on: 0, hot: 0, hop: 0, tall: 0.3 };
  thumbs.set(id, t);
  try {
    const k = KIT[id],
      node = new THREE.Group();
    if (k.cat === 'bun') {
      const [heel, crown] = await Promise.all([partNode(k.heel), partNode(k.crown)]);
      crown.position.y = 0.6;
      node.add(heel, crown);
      t.tall = 1.5;
    } else {
      node.add(await partNode(k.cat === 'cheese' ? cheeseModel(id, 'beef') : k.model));
      t.tall = k.cat === 'main' ? 0.45 : k.cat === 'cheese' ? 0.5 : 0.15;
    }
    // own materials (textures shared), so the renderer does not re-check them against two light set-ups every frame
    node.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.castShadow = o.receiveShadow = false;
      }
    });
    node.visible = false;
    tRoot.add(node);
    t.node = node;
    return t;
  } catch (e) {
    thumbs.delete(id);
    throw e;
  }
}
function paintThumb(c, t) {
  const w = c.thumb.clientWidth,
    h = c.thumb.clientHeight;
  if (w < 4 || h < 4) return false;
  const pr = renderer.getPixelRatio(),
    W = Math.round(w * pr),
    H = Math.round(h * pr),
    cv = c.cv;
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  renderer.setScissorTest(true);
  renderer.clear();
  tCam.aspect = w / h;
  const need = Math.max(3.05 / Math.min(tCam.aspect, 1.9), 1.95 + t.tall * 0.72),
    D = need / (2 * Math.tan((12 * Math.PI) / 180)) + 0.6,
    el = 0.56;
  tCam.position.set(0, t.tall * 0.4 + Math.sin(el) * D, Math.cos(el) * D);
  tCam.lookAt(0, t.tall * 0.4, 0);
  tCam.updateProjectionMatrix();
  coaster.material.color.copy(C_OFF).lerp(C_ON.set(c.tone || '#f2b32a'), t.on);
  coaster.scale.setScalar(0.93 + 0.07 * t.on + 0.03 * t.hot);
  t.node.visible = true;
  t.node.rotation.y = t.spin;
  t.node.position.y = t.hop + t.hot * 0.08;
  tBlob.material.opacity = 0.75 - t.hop;
  renderer.render(tScene, tCam);
  t.node.visible = false;
  const g = cv.getContext('2d'),
    dom = renderer.domElement;
  g.clearRect(0, 0, W, H);
  g.drawImage(dom, 0, dom.height - H, W, H, 0, 0, W, H);
  c.thumb.classList.remove('is-loading');
  c.thumb.querySelector('img')?.remove();
  return true;
}
/** paint what changed and can be seen (inside `box`, or on the screen). Returns how many: more than 0 means the burger has to be drawn again */
export function drawThumbs(cards, box = null) {
  if (!tScene) return 0;
  let drawn = 0,
    first = 0;
  for (const c of cards) {
    const t = thumbs.get(c.id);
    if (!t?.node) continue;
    const sig = `${t.spin.toFixed(3)}|${t.on.toFixed(3)}|${t.hot.toFixed(3)}|${t.hop.toFixed(3)}|${c.thumb.clientWidth}|${c.thumb.clientHeight}`;
    if (c.sig === sig) continue;
    const r = c.thumb.getBoundingClientRect(),
      b = box || { left: 0, top: 0, right: vw(), bottom: vh() };
    if (r.width < 4 || r.bottom < b.top - 60 || r.top > b.bottom + 60 || r.right < b.left - 60 || r.left > b.right + 60)
      continue;
    if (!c.sig && first++ >= 2) continue; // new cards: at most two in one frame
    if (paintThumb(c, t)) {
      c.sig = sig;
      drawn++;
    }
  }
  if (drawn) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, vw(), vh());
  }
  return drawn;
}
/** chosen: the ingredient hops onto its coloured coaster and turns */
export function choose(id, on) {
  const t = thumbs.get(id);
  if (!t) return;
  gsap.to(t, { on: on ? 1 : 0, duration: 0.4, ease: 'power2.out' });
  if (on && t.node && !REDUCED)
    gsap
      .timeline()
      .to(t, { hop: 0.3, duration: 0.18, ease: 'power2.out' })
      .to(t, { hop: 0, duration: 0.5, ease: 'bounce.out' })
      .to(t, { spin: '+=1.2', duration: 0.8, ease: 'power3.out' }, 0);
}
export const hover = (id, v) => {
  const t = thumbs.get(id);
  if (t) gsap.to(t, { hot: v, duration: 0.45, ease: 'power2.out' });
};
/** an ingredient under the mouse turns slowly */
export function spinThumbs(cards, dt) {
  if (REDUCED) return;
  const done = new Set();
  for (const c of cards) {
    const t = thumbs.get(c.id);
    if (t && t.hot > 0.01 && !done.has(t)) {
      done.add(t);
      t.spin += dt * 1.5 * t.hot;
    }
  }
}
