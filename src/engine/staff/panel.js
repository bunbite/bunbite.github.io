/* Shared by the restaurant panel and the rider page: icons, escaping, short messages, asking the backend. */
import { ICONS } from '@/data/icons';
import { icon } from '@/engine/core/icon';
export { icon };
document.body.insertAdjacentHTML('afterbegin', `<svg style="display:none" aria-hidden="true">${ICONS}</svg>`);
export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
let t = 0,
  el = null;
export function toast(text, bad = false) {
  el?.remove();
  el = document.createElement('div');
  el.className = `toast ${bad ? 'bad' : ''}`;
  el.setAttribute('role', bad ? 'alert' : 'status');
  el.textContent = text;
  document.body.append(el);
  clearTimeout(t);
  t = setTimeout(() => el?.remove(), bad ? 6000 : 3000);
}
export const clock = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const day = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const ago = (d) => {
  const m = Math.round((Date.now() - d) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : day(d);
};
/** a short sound for something new. Browsers allow it after the first click on the page */
let ac = null;
addEventListener(
  'pointerdown',
  () => {
    try {
      ac ||= new AudioContext();
      ac.resume();
    } catch {
      /* no sound */
    }
  },
  { once: false },
);
export function ding() {
  if (!ac || ac.state !== 'running') return;
  [
    [660, 0],
    [880, 0.14],
  ].forEach(([f, at]) => {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, ac.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + 0.4);
    o.connect(g).connect(ac.destination);
    o.start(ac.currentTime + at);
    o.stop(ac.currentTime + at + 0.45);
  });
}
