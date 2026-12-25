/* Addresses and the way to them in the 3D town. Every address gets a door beside a road, so the scooter always has a route. */
import { SHOP, TOWN } from './config.js';
import { unproject, lengthM } from './geo.js';

export const ADDRESSES = [
  {
    key: 'home',
    label: 'Home',
    address: 'Apt 302, Sesame House',
    area: 'Chelsea, New York, NY 10011',
    door: [11.85, 15],
    road: [10, 15],
  },
  {
    key: 'office',
    label: 'Office',
    address: '4th floor, Layer Tower',
    area: 'Financial District, New York, NY 10004',
    door: [1.75, 14.6],
    road: [0, 14.6],
  },
  {
    key: 'friend',
    label: 'Friend’s place',
    address: '12 Pickle Place',
    area: 'Brooklyn, NY 11201',
    door: [14.5, -11.75],
    road: [14.5, -10],
  },
];
/* shortest way along the town's road grid (demo routing; live mode gets the route from the API) */
function gridRoute(from, to) {
  const R = TOWN.roads,
    on = (v) => R.some((r) => Math.abs(r - v) < 1e-6);
  const key = (p) => p.map((v) => v.toFixed(2)).join(',');
  const nodes = new Map();
  const add = (p) => {
    nodes.set(key(p), p);
  };
  R.forEach((x) => R.forEach((y) => add([x, y])));
  add(from);
  add(to);
  const neighbours = (p) => {
    const out = [];
    const along = (fixed, axis) => {
      // nearest nodes along a road line
      const pts = [...nodes.values()].filter((q) => Math.abs(q[axis ? 0 : 1] - fixed) < 1e-6);
      const v = p[axis ? 1 : 0];
      const lo = pts.filter((q) => q[axis ? 1 : 0] < v - 1e-6).sort((a, b) => b[axis ? 1 : 0] - a[axis ? 1 : 0])[0];
      const hi = pts.filter((q) => q[axis ? 1 : 0] > v + 1e-6).sort((a, b) => a[axis ? 1 : 0] - b[axis ? 1 : 0])[0];
      [lo, hi].forEach((q) => q && out.push(q));
    };
    if (on(p[0])) along(p[0], true); // on a north-south road
    if (on(p[1])) along(p[1], false); // on an east-west road
    return out;
  };
  const dist = new Map([[key(from), 0]]),
    prev = new Map(),
    todo = new Set([key(from)]);
  while (todo.size) {
    const k = [...todo].sort((a, b) => dist.get(a) - dist.get(b))[0];
    todo.delete(k);
    if (k === key(to)) break;
    const p = nodes.get(k);
    for (const q of neighbours(p)) {
      const d = dist.get(k) + Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]),
        qk = key(q);
      if (d < (dist.get(qk) ?? Infinity)) {
        dist.set(qk, d);
        prev.set(qk, k);
        todo.add(qk);
      }
    }
  }
  const path = [];
  for (let k = key(to); k; k = prev.get(k)) path.unshift(nodes.get(k));
  // drop points in the middle of straight runs
  return path.filter(
    (p, i) =>
      i === 0 ||
      i === path.length - 1 ||
      !((path[i - 1][0] === p[0] && p[0] === path[i + 1][0]) || (path[i - 1][1] === p[1] && p[1] === path[i + 1][1])),
  );
}

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** { lat, lng, route, distanceM } for one of the sample addresses, or for any address that was typed in (it borrows one of the three doors) */
export function placeOf(addr) {
  const a =
    ADDRESSES.find((x) => x.key === addr.key) ||
    ADDRESSES[hash(`${addr.address}${addr.area}`.toLowerCase()) % ADDRESSES.length];
  const [lat, lng] = unproject(a.door),
    route = gridRoute(TOWN.demoRoute[0], a.road).map(unproject);
  return { lat, lng, route, distanceM: Math.round(lengthM(route)) };
}
export const shopNow = () => ({
  name: SHOP.name,
  address: `${SHOP.street}, ${SHOP.area}`,
  lat: SHOP.lat,
  lng: SHOP.lng,
});
