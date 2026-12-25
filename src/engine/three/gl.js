/* Shared 3D core: one WebGL renderer on the fixed canvas, used by every page that shows burgers.
   Also the GLB loader and the per-ingredient material finishing. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { asset, assetFolder } from '@/lib/asset';

export const isTouch = matchMedia('(pointer: coarse)').matches;
export const LITE = isTouch || innerWidth < 1025; // lighter textures for phones/tablets
export const FOV = 24,
  CAM_DIST = 15,
  CAM_ELEV = THREE.MathUtils.degToRad(17);

let gl = null;
/** the canvas's real size: the window minus any permanent scrollbar (innerWidth would include it) */
export const vw = () => document.documentElement.clientWidth || innerWidth;
export const vh = () => document.documentElement.clientHeight || innerHeight;

/* adaptive quality: time the first frames; a slow GPU (low-end phone, PageSpeed's lab machine)
   switches to 1x resolution, no idle motion, and redraws only when something actually moved */
export const perf = { low: matchMedia('(prefers-reduced-motion: reduce)').matches, decided: false };
let samples = [],
  lastFrame = 0;
/** call once per tick with whether a frame was drawn; only consecutive drawn frames are timed */
export function frameSample(drawn) {
  const now = performance.now();
  if (!drawn || document.hidden || window.__bbForce) {
    lastFrame = 0;
    return;
  }
  if (lastFrame && !perf.decided) {
    samples.push(now - lastFrame);
    const quick = samples.length >= 2 && Math.min(...samples) > 250; // clearly slow (software GPU): decide right away
    if (quick || samples.length >= 24) {
      const med = samples.sort((a, b) => a - b)[samples.length >> 1];
      perf.decided = true;
      if (med > 34) {
        perf.low = true;
        perf.dpr = med > 1500 ? 0.6 : 1;
        gl?.renderer.setPixelRatio(perf.dpr);
        gl?.renderer.setSize(vw(), vh(), false);
      }
    }
  }
  lastFrame = now;
}
/** returns true when the frame needs drawing (always in normal mode; only on change in low mode) */
let lastSig = NaN;
export function needsDraw(sig) {
  if (document.body.dataset.loading === 'true') return false; // nothing to see under the loader
  if (!perf.low || window.__bbForce) return true; // __bbForce: tools/snapshots.py wants every frame at full quality
  const changed = !(Math.abs(sig - lastSig) < 1e-6);
  lastSig = sig;
  return changed;
}
export function getGL() {
  if (gl) return gl;
  const canvas = document.querySelector('.webgl');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const resize = () => {
    renderer.setPixelRatio(perf.low ? perf.dpr || 1 : Math.min(devicePixelRatio, isTouch ? 1.75 : 2));
    renderer.setSize(vw(), vh(), false);
  };
  resize();
  addEventListener('resize', resize);
  // a scrollbar appearing (e.g. after the loader) changes the canvas width without a window resize
  if (window.ResizeObserver) {
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    new ResizeObserver(() => {
      if (canvas.clientWidth === w && canvas.clientHeight === h) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dispatchEvent(new Event('resize')); // pages re-fit their cameras too
    }).observe(canvas);
  }
  // the studio reflections are built on first use (a separate step from creating the renderer);
  // phones/tablets use a smaller map: same look at their size, a quarter of the work
  let env = null;
  gl = {
    renderer,
    get env() {
      if (!env)
        env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04, 0.1, 100, {
          size: LITE ? 128 : 256,
        }).texture;
      return env;
    },
  };
  return gl;
}

/** prepare the materials of `obj` before it is shown, off the main thread where the driver can. Never waits for long:
    a driver that does not answer must not keep the burger away (the materials are then prepared on first draw) */
export function prepare(obj, camera, scene = null) {
  const { renderer } = getGL();
  if (!renderer.compileAsync) return Promise.resolve();
  return Promise.race([
    renderer.compileAsync(obj, camera, scene).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}
export function makeCamera() {
  const camera = new THREE.PerspectiveCamera(FOV, vw() / vh(), 0.1, 100);
  camera.position.set(0, Math.sin(CAM_ELEV) * CAM_DIST, Math.cos(CAM_ELEV) * CAM_DIST);
  camera.lookAt(0, 0, 0);
  return camera;
}

/** world units per NDC unit at the burger's depth: half viewport height */
export const halfH = () => Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST;

let loader = null;
const cache = new Map();
export function loadGLB(url, onProgress) {
  if (cache.has(url)) return cache.get(url);
  const get = (left) => {
    if (!loader) loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(assetFolder('draco/')));
    return new Promise((res, rej) =>
      loader.load(asset(url), res, (e) => e.total && onProgress?.(e.loaded / e.total), rej),
    ).catch((err) => {
      if (!left) {
        cache.delete(url);
        throw err;
      }
      loader = null;
      return new Promise((r) => setTimeout(r, 400)).then(() => get(left - 1));
    }); // a dropped connection: ask again
  };
  const p = get(2);
  cache.set(url, p);
  return p;
}

/* how each ingredient should feel: glossy, waxy, juicy... */
const FINISH = {
  // breads are matte: no clear coat, less studio reflection, a soft sheen like flour on a crust. The dry crust itself is baked in Blender
  bun_top: { normalScale: 1.25, env: 0.5, sheen: 0.22, sheenColor: 0xffe2b8, spec: 0.35 },
  bun_bottom: { normalScale: 1.5, env: 0.5, sheen: 0.15, sheenColor: 0xffe2b8, spec: 0.35 },
  charcoal: { normalScale: 1.35, env: 0.5, sheen: 0.3, sheenColor: 0x8a7a70, spec: 0.3 },
  sauce: { clearcoat: 0.8, clearcoatRoughness: 0.12, normalScale: 0.6 },
  aioli: { clearcoat: 0.7, clearcoatRoughness: 0.15, normalScale: 0.6 },
  patty: { clearcoat: 0.3, clearcoatRoughness: 0.35, normalScale: 1.4 },
  patty_2: { clearcoat: 0.3, clearcoatRoughness: 0.35, normalScale: 1.4 },
  cheese: { clearcoat: 0.45, clearcoatRoughness: 0.22, normalScale: 0.6, tint: [1.0, 0.7, 0.36] },
  cheese_2: { clearcoat: 0.45, clearcoatRoughness: 0.22, normalScale: 0.6, tint: [1.0, 0.7, 0.36] },
  lettuce: {
    clearcoat: 0.08,
    clearcoatRoughness: 0.4,
    sheen: 0.35,
    sheenColor: 0xe6f5c0,
    normalScale: 1.2,
    side: THREE.DoubleSide,
    env: 0.55,
  },
  rocket: {
    clearcoat: 0.1,
    clearcoatRoughness: 0.4,
    sheen: 0.3,
    sheenColor: 0xcfe8a0,
    side: THREE.DoubleSide,
    env: 0.6,
  },
  tomato: { clearcoat: 0.8, clearcoatRoughness: 0.12, normalScale: 0.8 },
  onion: { clearcoat: 0.6, clearcoatRoughness: 0.15, tint: [0.9, 0.66, 0.88] },
  onion_ring: { clearcoat: 0.6, clearcoatRoughness: 0.15 },
  pickles: { clearcoat: 0.8, clearcoatRoughness: 0.12 },
  jalapeno: { clearcoat: 0.8, clearcoatRoughness: 0.1 },
  shallots: { clearcoat: 0.2, clearcoatRoughness: 0.5 },
  halloumi: { clearcoat: 0.25, clearcoatRoughness: 0.4 },
  pepper: { clearcoat: 0.9, clearcoatRoughness: 0.08, side: THREE.DoubleSide },
  plate: { clearcoat: 0.6, clearcoatRoughness: 0.18, env: 1.6 },
  // the customization kit (assets/models/parts)
  pretzel_top: { normalScale: 1.25, env: 0.5, sheen: 0.18, sheenColor: 0xe0a070, spec: 0.38 },
  bun_matte: { normalScale: 1.4, env: 0.6, spec: 0.35 },
  mustard: { clearcoat: 0.85, clearcoatRoughness: 0.1, normalScale: 0.6 },
  chicken: { clearcoat: 0.14, clearcoatRoughness: 0.45, normalScale: 1.2 },
  paneer: { clearcoat: 0.3, clearcoatRoughness: 0.35, normalScale: 1.2 },
  aloo: { clearcoat: 0.08, clearcoatRoughness: 0.5, normalScale: 1.2 },
  jack: { clearcoat: 0.45, clearcoatRoughness: 0.22, normalScale: 0.6 },
  mushroom: { clearcoat: 0.35, clearcoatRoughness: 0.3 },
  roast_pepper: { clearcoat: 0.45, clearcoatRoughness: 0.3, normalScale: 0.7 },
  avocado: { clearcoat: 0.3, clearcoatRoughness: 0.3 },
};
const VARIANT_FINISH = { fire: { cheese: { tint: null } } }; // pepper jack keeps its own colour

export function finish(renderer, mesh, layer, variant) {
  const f = { ...(FINISH[layer] || {}), ...((VARIANT_FINISH[variant] || {})[layer] || {}) };
  const old = mesh.material;
  const m = new THREE.MeshPhysicalMaterial({
    map: old.map,
    normalMap: old.normalMap,
    roughnessMap: old.roughnessMap,
    color: old.color,
    roughness: old.roughness,
    metalness: 0,
    side: f.side ?? THREE.FrontSide,
    clearcoat: f.clearcoat ?? 0,
    clearcoatRoughness: f.clearcoatRoughness ?? 0.3,
    sheen: f.sheen ?? 0,
    sheenColor: new THREE.Color(f.sheenColor ?? 0xffffff),
    sheenRoughness: 0.5,
  });
  if (old.normalMap) m.normalScale.copy(old.normalScale).multiplyScalar(f.normalScale ?? 1);
  if (f.env) m.envMapIntensity = f.env;
  if (f.spec) m.specularIntensity = f.spec;
  if (f.tint) m.color.setRGB(...f.tint);
  const an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = an;
  mesh.material = m;
  old.dispose();
  mesh.castShadow = mesh.receiveShadow = true;
}

/** apply finishing to every mesh in a loaded burger, by the layer_<name> node it sits under */
export function finishAll(renderer, root, variant) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    let n = o;
    while (n.parent && !n.name.startsWith('layer_')) n = n.parent;
    finish(renderer, o, n.name.replace('layer_', ''), variant);
  });
}

/** soft round contact shadow texture */
let blobTex = null;
export function blobShadow(size = 3.4) {
  if (!blobTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(30,18,10,0.6)');
    gr.addColorStop(0.45, 'rgba(30,18,10,0.26)');
    gr.addColorStop(1, 'rgba(30,18,10,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    blobTex = new THREE.CanvasTexture(c);
    blobTex.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -0.012;
  m.renderOrder = -1;
  return m;
}

/** Draw `scene` into the on-screen box of `el` (the shared canvas covers the viewport).
    Pages with a 3D panel (map, game, login burger) use this so the 3D scrolls with its box.
    Returns false when the box is off-screen (nothing drawn). */
export function renderView(el, scene, camera) {
  const { renderer } = getGL();
  const r = el.getBoundingClientRect();
  renderer.setScissorTest(false);
  renderer.clear();
  const H = vh();
  if (r.bottom <= 0 || r.top >= H || r.width < 2 || r.height < 2) return false;
  const x = r.left,
    y = H - r.bottom;
  renderer.setViewport(x, y, r.width, r.height);
  renderer.setScissor(x, y, r.width, r.height);
  renderer.setScissorTest(true);
  const aspect = r.width / r.height;
  if (Math.abs(camera.aspect - aspect) > 1e-4) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, vw(), H);
  return true;
}
/** the box's position + size as one number, so needsDraw() notices scrolling and resizing */
export const rectSig = (el) => {
  const r = el.getBoundingClientRect();
  return r.top * 0.37 + r.left * 0.11 + r.width * 0.53 + r.height * 0.71;
};

/** the warm studio light rig every page shares (key with shadows, fill, rim, sky) */
export function studioLights(scene, { shadow = 2048, key = 2.6 } = {}) {
  const k = new THREE.DirectionalLight(0xfff1e0, key);
  k.castShadow = !!shadow;
  if (shadow) {
    k.shadow.mapSize.set(isTouch ? Math.min(1024, shadow) : shadow, isTouch ? Math.min(1024, shadow) : shadow);
    k.shadow.bias = -0.0004;
    k.shadow.normalBias = 0.02;
  }
  const fill = new THREE.DirectionalLight(0xffe6cc, 0.7);
  fill.position.set(5, 3, 8);
  const rim = new THREE.DirectionalLight(0xf2f6ff, 1.4);
  rim.position.set(4, 5, -7);
  scene.add(k, k.target, fill, rim, new THREE.HemisphereLight(0xfff8ee, 0x8a7560, 0.35));
  return k;
}

/** the 3D canvas is shown only by pages that use it. A page that leaves wipes it, or the next page would start with its last picture */
export const showCanvas = (on) => {
  if (!on && gl) {
    gl.renderer.setScissorTest(false);
    gl.renderer.clear();
    lastSig = NaN; // the next page draws, also when it looks the same
  }
  const cv = document.querySelector('.webgl');
  if (cv) cv.style.visibility = on ? 'visible' : 'hidden';
};

/* ------------------------------------------------------------------ premium stoneware plate
   Replaces the baked plate with a hand-thrown look: a flat well, a wide rim that rises to a
   rounded lip, a warm sand glaze with fine speckles, a darker raw edge and a soft floor shadow.
   Keeps the old plate's radius and its top-of-well height, so the burger sits exactly as before. */
let plateTex = null,
  plateShadowTex = null;
/* the plate's surface: glaze clouds, iron speckles and the BUNBITE mark fired into the rim, like an underglaze stamp.
   Planar top-down UVs: the canvas centre is the plate centre and its edge is the plate's rim (radius R). */
/* The print has its own texture with two versions: red channel = the Non-Veg plate (stars between the words), green channel =
   the Veg plate (leaves). The plate's material mixes glaze and ink, so a plate can turn from one into the other (plateInk). */
const INK_NONVEG = new THREE.Color('#94200f'),
  INK_VEG = new THREE.Color('#1d6a37');
/* drawn in small steps on idle time (a 2048px canvas is real work on a phone), so it never blocks the page */
function drawPlateSteps(g, S) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const steps = [
    () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fff';
      g.fillRect(0, 0, S, S);
      // soft glaze pooling: big, very faint clouds
      for (let i = 0; i < 70; i++) {
        const x = rnd() * S,
          y = rnd() * S,
          r = ((60 + rnd() * 180) * S) / 1024;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${rnd() < 0.5 ? '120,95,70' : '255,250,240'},${0.035 + rnd() * 0.04})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
  ];
  // iron speckles, like reactive stoneware, in batches
  const N = Math.round(1500 * (S / 1024) ** 2),
    B = 6;
  for (let k = 0; k < B; k++)
    steps.push(() => {
      for (let i = 0; i < N / B; i++) {
        const x = rnd() * S,
          y = rnd() * S,
          r = ((rnd() < 0.94 ? 0.5 + rnd() * 0.8 : 1.2 + rnd() * 1.2) * S) / 1024;
        g.fillStyle = `rgba(${70 + rnd() * 30},${48 + rnd() * 20},${32 + rnd() * 14},${0.2 + rnd() * 0.35})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    });
  return steps;
}
function drawBrand(g, S, BRAND_INK, veg) {
  const C = S / 2,
    R = S / 2; // canvas px per plate radius
  const rText = 0.8 * R,
    size = 0.08 * R;
  g.save();
  g.translate(C, C);
  // two hairline rings framing the lettering band
  g.strokeStyle = BRAND_INK;
  g.globalAlpha = 0.7;
  g.lineWidth = 0.006 * R;
  g.beginPath();
  g.arc(0, 0, rText + size * 0.95, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 0.003 * R;
  g.beginPath();
  g.arc(0, 0, rText + size * 1.12, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 0.006 * R;
  g.beginPath();
  g.arc(0, 0, rText - size * 0.62, 0, Math.PI * 2);
  g.stroke();
  g.globalAlpha = 1;
  // "BUNBITE" four times round the rim, small stars between. Letters face the centre, so the word on the
  // front of the rim reads upright to the viewer.
  g.fillStyle = BRAND_INK;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const word = 'BUNBITE',
    track = size * 0.16;
  const font = (px) => `${px}px "Bowlby One SC", "League Gothic", Impact, sans-serif`;
  g.font = font(size);
  const widths = [...word].map((ch) => g.measureText(ch).width + track);
  const wordArc = widths.reduce((a, w) => a + w, 0) / rText;
  for (let k = 0; k < 4; k++) {
    const mid = (k / 4) * Math.PI * 2;
    let a = mid + wordArc / 2;
    for (let i = 0; i < word.length; i++) {
      const half = widths[i] / 2 / rText;
      a -= half;
      g.save();
      g.rotate(a);
      g.translate(0, -rText);
      g.rotate(Math.PI);
      g.fillText(word[i], 0, size * 0.36);
      g.restore();
      a -= half;
    }
    // a small four-point star half-way to the next word
    g.save();
    g.rotate(mid + Math.PI / 4);
    g.translate(0, -rText);
    const st = size * 0.34;
    g.beginPath();
    if (veg) {
      // two leaves on a stem
      for (const s of [-1, 1]) {
        g.save();
        g.rotate(s * 0.72);
        g.moveTo(0, size * 0.3);
        g.bezierCurveTo(size * 0.42, 0, size * 0.34, -size * 0.52, 0, -size * 0.74);
        g.bezierCurveTo(-size * 0.34, -size * 0.52, -size * 0.42, 0, 0, size * 0.3);
        g.restore();
      }
      g.fill();
      g.restore();
      continue;
    }
    for (let j = 0; j < 8; j++) {
      const ang = (j / 8) * Math.PI * 2,
        rr = j % 2 ? st * 0.28 : st;
      g.lineTo(Math.sin(ang) * rr, -Math.cos(ang) * rr);
    }
    g.closePath();
    g.fill();
    g.restore();
  }
  g.restore();
}
let paintPlate = null,
  platePainted = null,
  inkTex = null,
  inkCanvas = null;
/** the plate's glaze and BUNBITE mark are on it (or `max` ms are over) */
export const plateDone = (max = 4000) =>
  Promise.race([platePainted || Promise.resolve(), new Promise((r) => setTimeout(r, max))]);
/* soon: the plate is in view from the start (builder, menu), so paint it before it shows. Otherwise it waits: on the homepage
   the plate only comes in at the end, and the opening fall must stay smooth */
function speckleTexture(soon) {
  if (plateTex) {
    if (soon) paintPlate(0);
    return plateTex;
  }
  // starts as plain white at full size (quick to fill); the glaze and the mark are painted into the same canvas on idle.
  // It must keep one size: the GPU copy is allocated once, so a canvas that changed size would never show the new paint.
  const S = isTouch ? 1536 : 2048,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, S, S);
  plateTex = new THREE.CanvasTexture(c);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  plateTex.anisotropy = 8;
  inkCanvas = document.createElement('canvas');
  inkCanvas.width = inkCanvas.height = S;
  const gi = inkCanvas.getContext('2d');
  gi.fillStyle = '#000';
  gi.fillRect(0, 0, S, S);
  inkTex = new THREE.CanvasTexture(inkCanvas);
  inkTex.anisotropy = 8;
  let painted,
    timer = 0,
    started = false,
    patience = 1500;
  const idle = (fn) =>
    window.requestIdleCallback ? requestIdleCallback(fn, { timeout: patience }) : setTimeout(fn, 30);
  platePainted = new Promise((r) => {
    painted = r;
  });
  const run = (steps, i = 0) =>
    idle(() => {
      if (i < steps.length) {
        steps[i]();
        return run(steps, i + 1);
      }
      plateTex.needsUpdate = inkTex.needsUpdate = true;
      gl?.renderer.initTexture?.(plateTex);
      gl?.renderer.initTexture?.(inkTex); // upload now, in idle time, not on the frame the plate first shows
      painted();
    });
  const fonts = document.fonts ? document.fonts.load('80px "Bowlby One SC"').catch(() => {}) : Promise.resolve();
  paintPlate = (wait) =>
    fonts.then(() => {
      if (!wait) patience = 50;
      if (started) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        started = true;
        run([
          ...drawPlateSteps(g, S),
          () => {
            gi.globalCompositeOperation = 'lighter';
            drawBrand(gi, S, '#f00', false);
          },
          () => drawBrand(gi, S, '#0f0', true),
        ]);
      }, wait);
    });
  paintPlate(soon ? 0 : 4000);
  return plateTex;
}
function plateShadow(size) {
  if (!plateShadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(40,24,12,0.5)');
    gr.addColorStop(0.62, 'rgba(40,24,12,0.42)');
    gr.addColorStop(0.8, 'rgba(40,24,12,0.16)');
    gr.addColorStop(1, 'rgba(40,24,12,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    plateShadowTex = new THREE.CanvasTexture(c);
    plateShadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: plateShadowTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  m.name = 'plate_shadow';
  return m;
}

/* stoneware with the BUNBITE print fired into the glaze: the ink is mixed into the plate's own colour in the shader, under the
   same light, shade and clear glaze. userData.ink.veg: 0 = Non-Veg print, 1 = Veg print */
function plateMaterial(opts) {
  const m = new THREE.MeshPhysicalMaterial(opts),
    veg = { value: 0 };
  m.userData.ink = veg;
  m.userData.opts = opts;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uInk: { value: inkTex },
      uVeg: veg,
      uRed: { value: INK_NONVEG },
      uGreen: { value: INK_VEG },
    });
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uInk; uniform float uVeg; uniform vec3 uRed, uGreen;',
      )
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n{ vec2 k = texture2D(uInk, vMapUv).rg; diffuseColor.rgb = mix(diffuseColor.rgb, mix(uRed, uGreen, uVeg) * 0.9, mix(k.r, k.g, smoothstep(0.35, 0.65, uVeg)) * 0.92); }',
      );
  };
  m.customProgramCacheKey = () => 'bunbite-plate';
  return m;
}
/** give this plate its own print; returns { value: 0..1 } (0 Non-Veg red, 1 Veg green), which can be animated */
export function plateInk(plate, veg = 0) {
  let ink = null;
  plate.traverse((o) => {
    if (!o.isMesh || !o.material.userData.opts) return;
    o.material = plateMaterial(o.material.userData.opts);
    ink = o.material.userData.ink;
  });
  if (ink) ink.value = veg;
  return ink || { value: veg };
}

export function premiumPlate(layer, soon = false) {
  let mesh = null;
  layer.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  if (!mesh) return;
  mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  const R = Math.max(bb.max.x, bb.max.z, -bb.min.x, -bb.min.z); // keep the same footprint
  const top = bb.min.y + 0.015; // old top-of-well height (the bun sits on it)
  // profile in units of R (x) and plate height (y), from the foot, around the lip, back over the well
  const P = [
    [0, -0.04],
    [0.4, -0.04],
    [0.54, -0.046],
    [0.56, -0.062],
    [0.585, -0.066],
    [0.61, -0.06],
    [0.63, -0.046], // foot ring
    [0.7, -0.03],
    [0.78, -0.005],
    [0.86, 0.03],
    [0.92, 0.062],
    [0.96, 0.085],
    [0.985, 0.1], // underside
    [0.997, 0.112],
    [1.0, 0.124],
    [0.996, 0.136],
    [0.985, 0.143],
    [0.972, 0.144], // rounded lip
    [0.94, 0.134],
    [0.88, 0.11],
    [0.8, 0.072],
    [0.72, 0.034],
    [0.665, 0.012],
    [0.635, 0.003],
    [0.615, 0.0],
    [0.58, 0.0], // rim
    [0.3, 0.0],
    [0.0, 0.0], // well
  ];
  const pts = P.map(([x, y]) => new THREE.Vector2(Math.max(0, x * R), top + y * R * 0.95));
  const geo = new THREE.LatheGeometry(pts, 160);
  // planar UVs from above (the speckles do not stretch) + vertex colours: lighter well, darker raw lip
  const pos = geo.attributes.position,
    uv = geo.attributes.uv,
    col = new Float32Array(pos.count * 3);
  const well = new THREE.Color('#ddd0bd'),
    rim = new THREE.Color('#cfbfa8'),
    lip = new THREE.Color('#9c7f62'),
    under = new THREE.Color('#bba98f');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      r = Math.hypot(x, z) / R;
    uv.setXY(i, x / (2 * R) + 0.5, 0.5 - z / (2 * R)); // canvas seen from above, not mirrored
    const h = (y - top) / (R * 0.95);
    const isUnder = i % pts.length < 13;
    if (isUnder) c.copy(under);
    else c.copy(well).lerp(rim, THREE.MathUtils.smoothstep(r, 0.6, 0.8));
    c.lerp(lip, THREE.MathUtils.smoothstep(h, 0.118, 0.142) * THREE.MathUtils.smoothstep(r, 0.95, 0.99) * 0.85);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const old = mesh.material;
  mesh.geometry = geo; // a new geometry: other pages using the same model keep theirs
  mesh.material = plateMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: speckleTexture(soon),
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
    sheen: 0.2,
    sheenColor: new THREE.Color(0xfff4e6),
    sheenRoughness: 0.6,
    envMapIntensity: 0.9,
  });
  old?.dispose?.();
  mesh.castShadow = mesh.receiveShadow = true;
  const sh = plateShadow(R * 2.5);
  sh.position.y = top - 0.066 * R * 0.95 - 0.004;
  layer.add(sh);
}
