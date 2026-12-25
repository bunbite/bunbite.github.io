/* lat/lng <-> 3D town map units. A local flat-earth projection around the shop is exact enough
   for a delivery radius of a few kilometres. */
import { SHOP, TOWN } from './config.js';

const R = 6371000;
const rad = Math.PI / 180;
const mPerDegLat = R * rad;
const mPerDegLng = () => R * rad * Math.cos(SHOP.lat * rad);

/** [lat, lng] -> [x, y] town units (x = east, y = north) */
export function project([lat, lng]) {
  const dx = (lng - SHOP.lng) * mPerDegLng(),
    dy = (lat - SHOP.lat) * mPerDegLat;
  return [TOWN.shopPoint[0] + dx / TOWN.metersPerUnit, TOWN.shopPoint[1] + dy / TOWN.metersPerUnit];
}
/** [x, y] town units -> [lat, lng] */
export function unproject([x, y]) {
  const dx = (x - TOWN.shopPoint[0]) * TOWN.metersPerUnit,
    dy = (y - TOWN.shopPoint[1]) * TOWN.metersPerUnit;
  return [SHOP.lat + dy / mPerDegLat, SHOP.lng + dx / mPerDegLng()];
}
/** length of a [lat,lng] polyline in metres */
export function lengthM(path) {
  let d = 0;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [project(path[i - 1]), project(path[i])];
    d += Math.hypot(b[0] - a[0], b[1] - a[1]) * TOWN.metersPerUnit;
  }
  return d;
}
