/* The way to the backend. Every request of the site goes through api() below.
   - demo (now): the rules in src/backend/handle.js run here in the browser and keep everything in localStorage, so orders, the restaurant panel
     and the rider page all work together without a server. Open them in other tabs of the same browser.
   - live: fetch('/api/shop/...'), the backend. Switched on with NEXT_PUBLIC_BACKEND=live (src/lib/backend.js). The pages do not change.      */
import { applyCatalog, CACHE } from '../data/catalog.js';
import { BACKEND, API_URL } from '../lib/backend.js';

const get = (k, s = localStorage) => {
    try {
      return s.getItem(k);
    } catch {
      return null;
    }
  },
  put = (k, v, s = localStorage) => {
    try {
      s.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  };
/** ?backend=live or ?backend=demo in the address: the other one, for this tab only. Handy while the backend is being built */
const asked = new URLSearchParams(location.search).get('backend');
if (asked) put('bb:backend', asked, sessionStorage);
export const DEMO = (get('bb:backend', sessionStorage) || BACKEND) !== 'live';

const ABC = 'abcdefghijklmnopqrstuvwxyz0123456789',
  make = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => ABC[x % 36]).join('');
/** a random id that only this browser knows: its orders belong to it, also without an account */
let guest = get('bb:guest');
if (!/^[a-z0-9]{20,64}$/.test(guest || '')) {
  guest = make();
  put('bb:guest', guest);
}
export const token = () => get('bb:token', sessionStorage) || get('bb:token') || '';
export function setToken(t, remember) {
  try {
    sessionStorage.removeItem('bb:token');
    localStorage.removeItem('bb:token');
  } catch {
    /* ignore */
  }
  if (t) put('bb:token', t, remember ? localStorage : sessionStorage);
}

/* ------------------------------------------------------------------ the store of the demo */
const DB = 'bb:db:';
const store = {
  async get(k) {
    const v = get(DB + k);
    return v === null ? null : { value: JSON.parse(v), etag: v };
  },
  async set(k, v, { etag, fresh } = {}) {
    const was = get(DB + k);
    if ((fresh && was !== null) || (etag && was !== etag)) return false;
    if (!put(DB + k, JSON.stringify(v))) throw new Error('This browser has no room left. Use smaller pictures.');
    return true;
  },
  async del(k) {
    localStorage.removeItem(DB + k);
  },
  async list(p) {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(DB + p)) out.push(k.slice(DB.length));
    }
    return out.sort();
  },
};

export async function api(method, path, body, { query = {}, headers = {} } = {}) {
  const h = { 'x-guest': guest, 'x-token': token(), ...headers };
  let status, data;
  if (DEMO) {
    const { handle } = await import('../backend/handle.js');
    ({ status, body: data } = await handle(
      { store, local: true, ip: 'here' },
      {
        method,
        path,
        body: body && JSON.parse(JSON.stringify(body)),
        query: Object.fromEntries(
          Object.entries(query)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)]),
        ),
        headers: h,
      },
    ));
  } else {
    const u = new URL(`${API_URL}/${path}`, location.origin);
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) u.searchParams.set(k, v);
    let res;
    try {
      res = await fetch(u, {
        method,
        headers: { ...h, ...(body && { 'Content-Type': 'application/json' }) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw Object.assign(new Error('No connection. Check your internet and try again.'), { offline: true });
    }
    status = res.status;
    data = await res.json().catch(() => ({}));
  }
  if (status >= 400)
    throw Object.assign(new Error(data.message || 'Something went wrong. Please try again.'), { status, ...data });
  return data;
}
export const GET = (path, query, headers) => api('GET', path, null, { query, headers });
export const POST = (path, body, headers) => api('POST', path, body || {}, { headers });

/* ------------------------------------------------------------------ the catalogue
   What was seen last time is used at once (catalog.js); this asks for the newest. It tells the page when something changed.      */
let version = null;
try {
  version = JSON.parse(get(CACHE))?.patch?.v ?? 0;
} catch {
  version = 0;
}
export function takeCatalog(patch) {
  const v = patch?.v || 0;
  if (v === version) return false;
  version = v;
  put(CACHE, JSON.stringify({ patch }));
  applyCatalog(patch);
  return true;
}
/** ask for the newest catalogue. first: the page is not on screen yet, nobody has to be told */
export async function freshCatalog(first = false) {
  try {
    const { patch } = window.__catalog && first ? await window.__catalog : await GET('catalog');
    if (takeCatalog(patch || {}) && !first) document.dispatchEvent(new CustomEvent('catalog:change'));
  } catch (e) {
    if (!e.offline) console.warn('catalogue', e.message);
  }
}
if (DEMO)
  addEventListener('storage', (e) => {
    if (e.key === `${DB}catalog`) freshCatalog();
  }); // saved in the admin panel in another tab
