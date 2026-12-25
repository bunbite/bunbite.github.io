/* Tiny sound engine for the game (Web Audio).
   - files are fetched as soon as the page opens; decoding waits for the first tap (browser autoplay rules)
   - each coin type has its own sound; at most 3 copies of one sound play at once, and a sound
     can't restart within 40 ms, so a run of catches stays clean instead of turning into noise
   - repeated catches climb a little in pitch (a small "combo" reward), reset after a pause
   - on/off is remembered in this browser; the game works the same with sound off */
import { asset } from '@/lib/asset';
const FILES = { coin: asset('audio/coin-1.mp3'), big: asset('audio/coin-2.mp3'), ruby: asset('audio/coin-3.mp3') };
const GAIN = { coin: 0.55, big: 0.7, ruby: 0.75 };
const MAX_VOICES = 3,
  MIN_GAP = 0.04;

let ctx = null,
  master = null;
const raw = {},
  buf = {},
  voices = { coin: 0, big: 0, ruby: 0 },
  lastAt = {};
let combo = 0,
  comboAt = 0;
export const stats = { coin: 0, big: 0, ruby: 0 }; // sounds actually started (used by tests)
let enabled = (() => {
  try {
    return localStorage.getItem('bb:sound') !== 'off';
  } catch {
    return true;
  }
})();

/** fetch the files early (no AudioContext needed yet) */
export function preload() {
  for (const [k, url] of Object.entries(FILES)) {
    if (raw[k] || buf[k]) continue;
    raw[k] = fetch(url)
      .then((r) => r.arrayBuffer())
      .catch(() => null);
  }
}

/** call from a user gesture (Start button): creates/resumes the audio context and decodes */
export async function unlock() {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = enabled ? 1 : 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      /* ignore */
    }
  }
  preload();
  await Promise.all(
    Object.keys(FILES).map(async (k) => {
      if (buf[k]) return;
      const data = await raw[k];
      if (data) {
        try {
          buf[k] = await ctx.decodeAudioData(data.slice(0));
        } catch {
          /* unsupported: stay silent */
        }
      }
    }),
  );
}

/** play the sound for a caught coin: 'coin' | 'big' | 'ruby' */
export function play(kind) {
  if (!enabled || !ctx || ctx.state !== 'running' || !buf[kind]) return;
  const now = ctx.currentTime;
  if (voices[kind] >= MAX_VOICES || now - (lastAt[kind] ?? -1) < MIN_GAP) return;
  lastAt[kind] = now;
  combo = now - comboAt < 0.9 ? Math.min(combo + 1, 6) : 0;
  comboAt = now;
  const src = ctx.createBufferSource();
  src.buffer = buf[kind];
  src.playbackRate.value = 1 + combo * 0.025 + (Math.random() - 0.5) * 0.02; // climbs slightly on a streak
  const g = ctx.createGain();
  g.gain.value = GAIN[kind];
  src.connect(g).connect(master);
  voices[kind]++;
  src.onended = () => {
    voices[kind]--;
  };
  src.start(now);
  stats[kind]++;
}

export const isEnabled = () => enabled;
export const state = () => ({ ctx: ctx?.state || 'none', decoded: Object.keys(buf) });
export function setEnabled(on) {
  enabled = on;
  try {
    localStorage.setItem('bb:sound', on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
  if (master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.02);
}
