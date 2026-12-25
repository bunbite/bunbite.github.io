/* Site-wide settings: the shop, the tax and the 3D town. These are the starting values; what is saved in the admin panel under
   Settings replaces them (catalog.js). The backend is in src/backend, services/api.js decides where it runs.
   The 3D town keeps working with a real address: real coordinates are projected onto it around the shop's position. */

export const SHOP = {
  name: 'BUNBITE New York',
  street: '26 Layer Lane',
  area: 'Midtown',
  city: 'New York, NY',
  pin: '10018',
  phone: '+1 (212) 555-0142', // dummy: 555-01xx numbers are never given to anybody
  email: 'hello@bunbite.example',
  lat: 40.7549,
  lng: -73.984, // dummy coordinates (Midtown Manhattan); the street above is made up too
  hours: [
    // 0 = Sunday … 6 = Saturday, 24h "HH:MM"
    { days: [1, 2, 3, 4], open: '11:00', close: '23:30' },
    { days: [5, 6], open: '11:00', close: '00:30' },
    { days: [0], open: '12:00', close: '23:30' },
  ],
  prepMinutes: 12,
};
/* sales tax on the bill: one global rate for every order. A dummy for now, in the US the real one depends on the state and city.
   Change this one number: the bag, the total and the receipt all follow */
const TAX_PERCENT = 8;
export const TAX = { rate: TAX_PERCENT / 100, label: `Sales tax ${TAX_PERCENT}%` };
export const mapsUrl = (s = SHOP) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
export const telUrl = (s = SHOP) => `tel:${s.phone.replace(/[^\d+]/g, '')}`;

/* The stylised 3D town (assets/models/town.glb). Map units are the town's ground plane:
   x = east, y = north; one unit = 60 m. The shop's real coordinates sit at SHOP_POINT, so any
   lat/lng (a customer address, a rider's GPS) can be placed in the town with geo.project(). */
export const TOWN = {
  metersPerUnit: 60,
  shopPoint: [-11.7, -5.0], // the shop's front door in the model
  homePoint: [11.85, 15.0], // demo customer's house in the model
  extent: 28, // half-size of the diorama
  roadHalf: 1.3,
  roads: [-20, -10, 0, 10, 20], // road centre lines (x and y) — used by the demo router
  demoRoute: [
    [-10, -5],
    [-10, 0],
    [0, 0],
    [0, 10],
    [10, 10],
    [10, 15],
  ], // along the model's roads
};

/** "23:30" -> "11:30 PM" */
export const clock = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};
/* opening hours helper: { open: bool, label: 'Open now · till 11:30 PM' } */
export function openState(now = new Date(), s = SHOP) {
  const mins = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const dayRule = (d) => s.hours.find((h) => h.days.includes(d));
  const cur = now.getHours() * 60 + now.getMinutes();
  const today = dayRule(now.getDay()),
    yesterday = dayRule((now.getDay() + 6) % 7);
  const span = (r) => {
    const o = mins(r.open);
    let c = mins(r.close);
    if (c <= o) c += 1440;
    return [o, c];
  };
  if (yesterday) {
    const [, c] = span(yesterday);
    if (c > 1440 && cur < c - 1440) return { open: true, label: `Open now · till ${clock(yesterday.close)}` };
  }
  if (today) {
    const [o, c] = span(today);
    if (cur >= o && cur < c) return { open: true, label: `Open now · till ${clock(today.close)}` };
    if (cur < o) return { open: false, label: `Closed · opens ${clock(today.open)}` };
  }
  const next = dayRule((now.getDay() + 1) % 7);
  return { open: false, label: `Closed · opens ${clock(next ? next.open : '11:00')} tomorrow` };
}
