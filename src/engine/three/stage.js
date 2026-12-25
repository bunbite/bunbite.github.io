/* One 3D scene in the box of a DOM element, on the shared canvas: used by the Stack Tray and Bitey pages.
   It turns with a drag, follows the mouse a little, fits its model into the box and scrolls with the page.   */
import * as THREE from 'three';
import {
  getGL,
  vw,
  vh,
  rectSig,
  studioLights,
  blobShadow,
  showCanvas,
  isTouch,
  LITE,
  perf,
  frameSample,
  needsDraw,
} from '@/engine/three/gl';
import { gsap } from '@/engine/core/gsap';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  constructor(el, { tall, wide, aim = 0.45, elev = 0.3, spin = -0.25, room = 1.2, range = 0.9, onTap, onTick } = {}) {
    Object.assign(this, {
      el,
      tall,
      wide,
      aim,
      elev,
      room,
      range,
      onTap,
      onTick,
      v: { spin, zoom: 1, lift: 0 },
      base: spin,
      vel: 0,
      mx: 0,
      tx: 0,
      off: [],
      last: performance.now(),
      rev: 0,
    });
    const gl = getGL();
    this.renderer = gl.renderer;
    this.scene = new THREE.Scene();
    this.scene.environment = gl.env;
    this.scene.environmentIntensity = 0.58;
    this.camera = new THREE.PerspectiveCamera(22, 1, 0.1, 120);
    this.key = studioLights(this.scene, { shadow: LITE ? 1024 : 2048, key: 2.5 });
    this.key.shadow.radius = 5;
    this.turn = new THREE.Group();
    this.scene.add(this.turn);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -0.012;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.blob = blobShadow(1);
    this.scene.add(this.blob);
    this.tick = this.tick.bind(this);
    const on = (t, e, f) => {
      t.addEventListener(e, f);
      this.off.push(() => t.removeEventListener(e, f));
    };
    let d = null;
    on(el, 'pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      d = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now() };
      this.vel = 0;
      this.held = true;
    });
    on(window, 'pointermove', (e) => {
      if (!isTouch) this.tx = (e.clientX / innerWidth - 0.5) * 2;
      if (!d) return;
      const dx = e.clientX - d.x,
        n = performance.now();
      this.v.spin += dx * 0.008;
      this.vel = (dx * 8) / Math.max(8, n - d.t);
      d.x = e.clientX;
      d.t = n;
    });
    const up = (e) => {
      if (!d) return;
      const q = d;
      d = null;
      this.held = false;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 6) this.onTap?.(e);
    };
    on(window, 'pointerup', up);
    on(window, 'pointercancel', up);
  }
  start() {
    showCanvas(true);
    gsap.ticker.add(this.tick);
  }
  frame() {
    const b = this.el.getBoundingClientRect(),
      a = b.width / Math.max(1, b.height),
      z = this.v.zoom,
      need = Math.max(this.tall * this.room, this.wide / a) / 2 / z,
      D = need / Math.tan((11 * Math.PI) / 180) + this.wide * 0.3,
      cy = this.tall * this.aim + this.v.lift;
    this.camera.position.set(0, cy + Math.sin(this.elev) * D, Math.cos(this.elev) * D);
    this.camera.lookAt(0, cy, 0);
    const r = Math.max(this.tall, this.wide) * 0.8;
    this.key.position.set(-r * 1.1, r * 2.9, r * 0.8);
    this.key.target.position.set(0, this.tall * 0.3, 0);
    Object.assign(this.key.shadow.camera, {
      left: -r * 1.15,
      right: r * 1.15,
      top: r * 1.15,
      bottom: -r * 1.15,
      near: 0.1,
      far: r * 7,
    });
    this.key.shadow.camera.updateProjectionMatrix();
    this.blob.scale.setScalar(this.wide * 1.25);
  }
  tick() {
    const now = performance.now(),
      dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.mx += (this.tx - this.mx) * 0.06;
    if (!this.held) {
      this.v.spin += this.vel * dt;
      this.vel *= Math.exp(-dt * 3);
      if (Math.abs(this.vel) < 0.2) this.v.spin += (this.base - this.v.spin) * (1 - Math.exp(-dt * 2.2));
    } // let go: it turns back to its good side
    this.onTick?.(dt, now / 1000);
    this.turn.rotation.y = this.v.spin + (REDUCED || perf.low ? 0 : this.mx * 0.14 + Math.sin(now / 1900) * 0.05);
    this.frame();
    const draw = needsDraw(
      window.scrollY * 0.13 +
        rectSig(this.el) +
        this.turn.rotation.y * 13 +
        this.v.zoom * 7 +
        this.v.lift * 3 +
        this.rev * 0.618,
    );
    if (draw) this.render();
    frameSample(draw);
  }
  /* drawn a good bit wider than the element, so a shadow never ends at a straight edge */
  render() {
    const R = this.renderer,
      b = this.el.getBoundingClientRect(),
      H = vh(),
      W = vw();
    R.setScissorTest(false);
    R.clear();
    if (b.bottom <= -80 || b.top >= H + 80) return;
    const px = Math.min(260, b.width * 0.4),
      py = 90,
      w = b.width + px * 2,
      h = b.height + py * 2,
      x = b.left - px,
      y = H - (b.bottom + py);
    this.camera.aspect = b.width / b.height;
    this.camera.setViewOffset(b.width, b.height, -px, -py, w, h);
    R.setViewport(x, y, w, h);
    R.setScissor(Math.max(0, x), Math.max(0, y), Math.min(W, w), Math.min(H, h));
    R.setScissorTest(true);
    R.render(this.scene, this.camera);
    R.setScissorTest(false);
    R.setViewport(0, 0, W, H);
    this.camera.clearViewOffset();
  }
  /** a 3D point -> pixels inside the element */
  project(p) {
    const r = this.el.getBoundingClientRect();
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    p.project(this.camera);
    return [((p.x + 1) / 2) * r.width, ((1 - p.y) / 2) * r.height];
  }
  stop() {
    gsap.ticker.remove(this.tick);
    this.off.forEach((f) => f());
    this.off = [];
    const { renderer } = getGL();
    renderer.setScissorTest(false);
    renderer.clear();
    showCanvas(false);
  }
}
