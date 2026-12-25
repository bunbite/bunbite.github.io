/* When does the live 3D start?
   Every page is on screen first (text, layout, a snapshot of the finished burger), so nobody waits for a 3D download.
   The live 3D then starts by itself a moment later, or at once when the visitor touches, scrolls or moves the mouse.
   Machines without a graphics chip (old office PCs, PageSpeed's robots) would freeze while drawing 3D on the
   processor, so there it starts only when somebody is really using the page.                                          */
import { asset } from '@/lib/asset';
const EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'];
let wake;
let timer = 0;
export const awake = new Promise((r) => {
  wake = (by) => {
    clearTimeout(timer);
    EVENTS.forEach((e) => removeEventListener(e, onUse, true));
    r(by);
  };
});
function onUse(e) {
  if (e.type === 'scroll' && scrollY < 8) return;
  wake(e.type);
}
EVENTS.forEach((e) => addEventListener(e, onUse, { capture: true, passive: true }));

/* Is there a graphics chip? Asked in a worker, because making a 3D context can hold a slow machine up for a moment */
const LOOK = `(c) => { try { const g = c.getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!g) return false;
  const x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|software|softpipe|basic render/i.test(n); } catch (e) { return false; } }`;
let chip = null;
const hasGraphicsChip = () =>
  (chip ||= new Promise((done) => {
    const here = () => done(new Function('c', `return (${LOOK})(c)`)(document.createElement('canvas')));
    if (!window.OffscreenCanvas || !window.Worker) return here();
    try {
      const url = URL.createObjectURL(
          new Blob([`postMessage((${LOOK})(new OffscreenCanvas(8, 8)))`], { type: 'text/javascript' }),
        ),
        w = new Worker(url);
      const end = (v) => {
          w.terminate();
          URL.revokeObjectURL(url);
          clearTimeout(t);
          done(v);
        },
        t = setTimeout(() => end(true), 2500);
      w.onmessage = (e) => end(e.data);
      w.onerror = () => end(true);
    } catch {
      here();
    }
  }));
/** the page is on screen: start the 3D by itself after `ms`, where there is a graphics chip. Tells whether it will. */
export function arm(ms) {
  return new Promise((r) => {
    timer = setTimeout(
      () =>
        hasGraphicsChip().then((ok) => {
          r(ok);
          if (ok) wake('timer');
        }),
      ms,
    );
  });
}
/** the text is on screen: start downloading what the live 3D of this page needs, so it is there when it wakes up */
const PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 1025;
const NEEDS = {
  home: ['classic', 'parts/bun_brioche', 'parts/veg_lettuce', 'parts/veg_tomato', 'parts/veg_onion'],
  customize: [
    'classic',
    'parts/bun_brioche',
    'parts/protein_halloumi',
    'parts/veg_lettuce',
    'parts/veg_tomato',
    'parts/veg_onion',
  ],
  burgers: ['classic', 'parts/bun_brioche', 'parts/veg_lettuce', 'parts/veg_tomato', 'parts/veg_onion'],
  combos: ['menu/tray', 'menu/box', 'menu/fries', 'menu/drinks', 'classic', 'parts/bun_brioche'],
  kids: ['menu/bitey', 'menu/fries', 'menu/drinks', 'menu/toy_zing'],
  login: ['burger'],
  signup: ['burger'],
  contact: ['town'],
  track: ['town'],
};
export async function warm(ns) {
  if (await hasGraphicsChip())
    for (const f of NEEDS[ns] || [])
      fetch(asset(`models/${f}${PHONE ? '-mobile' : ''}.glb`), { priority: 'low' })
        .then((r) => r.blob())
        .catch(() => {});
}
export { wake };
