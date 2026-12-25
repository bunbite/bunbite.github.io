/* Where an order is. One function for the orders page, tracking, the rider page, the admin panel and the server.
   order.auto: nobody in the kitchen has touched it, so it moves by itself (demo mode: about 2 minutes from start to end).
   As soon as somebody changes the status in the admin panel or on the rider page, order.log holds the real times.          */
const S = (key, label, note) => ({ key, label, note });
const FIRST = [
  S('confirmed', 'Order confirmed', 'We got it. The kitchen has your ticket.'),
  S('preparing', 'Preparing your order', 'Smashing, searing and stacking, layer by layer.'),
];
export const FLOW = {
  delivery: [
    ...FIRST,
    S('out', 'Out for delivery', 'Riding over hot, sealed and on its way.'),
    S('delivered', 'Delivered', 'Enjoy it while it is hot. Come hungry again.'),
  ],
  pickup: [
    ...FIRST,
    S('ready', 'Ready for pickup', 'It is waiting for you at the counter. Say your order number.'),
    S('collected', 'Picked up', 'Enjoy it while it is hot. Come hungry again.'),
  ],
  dinein: [...FIRST, S('served', 'Served', 'It is on your table. Enjoy.')],
};
export const CANCELLED = S('cancelled', 'Cancelled', 'This order was cancelled. Call us if that is a surprise.');
export const DONE = ['delivered', 'collected', 'served'];
export const flowOf = (o) => FLOW[o?.type] || FLOW.delivery;
export const isOver = (status) => DONE.includes(status) || status === 'cancelled';
/** the next step that staff can set */
export const nextOf = (o, status) => {
  const f = flowOf(o),
    i = f.findIndex((s) => s.key === status);
  return i >= 0 && i < f.length - 1 ? f[i + 1] : null;
};

const AT = { delivery: [0, 8, 30, 110], pickup: [0, 8, 45, 110], dinein: [0, 8, 60] },
  STORY = 28; // demo seconds; the whole trip is told as 28 minutes
const RIDE = 15; // minutes on the road, when a real rider has it

export function orderState(o, now = Date.now()) {
  const flow = flowOf(o),
    type = FLOW[o.type] ? o.type : 'delivery',
    last = flow.length - 1,
    auto = o.auto !== false && o.status !== 'cancelled';
  let idx,
    at,
    progress = 0,
    overall,
    end;
  if (o.status === 'cancelled')
    return {
      status: 'cancelled',
      label: CANCELLED.label,
      note: CANCELLED.note,
      progress: 0,
      etaMinutes: 0,
      etaTime: new Date(o.log?.cancelled || now),
      overall: 0,
      over: true,
      steps: flow.map((s) => ({
        ...s,
        at: new Date(o.log?.[s.key] || o.placedAt),
        done: !!o.log?.[s.key],
        active: false,
      })),
    };
  if (auto) {
    const t = (now - o.placedAt) / 1000,
      T = AT[type],
      fin = T[last],
      wish = type === 'pickup' && o.pickup?.at ? (new Date(o.pickup.at) - o.placedAt) / 60000 : 0,
      k = Math.max(STORY / 110, wish / T[2]),
      stamp = (s) => new Date(o.placedAt + s * k * 60000);
    idx = T.reduce((a, s, i) => (t >= s ? i : a), 0);
    at = T.map(stamp);
    overall = Math.min(1, t / fin);
    const goal = type === 'pickup' && idx < last ? T[2] : fin;
    end = stamp(goal);
    if (type === 'delivery') progress = Math.min(1, Math.max(0, (t - T[2]) / (T[3] - T[2])));
    return pack(Math.max(0, Math.ceil((goal - t) * k)));
  }
  idx = Math.max(
    0,
    flow.findIndex((s) => s.key === o.status),
  );
  const log = o.log || {},
    prep = o.prep || 12;
  at = flow.map((s, i) => new Date(log[s.key] || (i <= idx ? log[flow[idx].key] || o.placedAt : now)));
  const total = prep + (type === 'delivery' ? RIDE : 0),
    wish = o.pickup?.at ? new Date(o.pickup.at).getTime() : 0;
  end =
    idx === last
      ? at[last]
      : new Date(
          Math.max(
            now + 60000,
            type === 'delivery' && log.out ? log.out + RIDE * 60000 : Math.max(wish, o.placedAt + total * 60000),
          ),
        );
  if (type === 'delivery' && log.out) progress = idx === last ? 1 : Math.min(0.94, (now - log.out) / (RIDE * 60000));
  if (type === 'delivery' && o.near && idx < last) progress = Math.max(progress, 0.85);
  overall =
    idx === last ? 1 : Math.min(0.97, Math.max((idx + 0.25) / (last + 0.25), (now - o.placedAt) / (end - o.placedAt)));
  if (o.status === 'ready') {
    end = at[idx];
    return pack(0);
  }
  return pack(idx === last ? 0 : Math.max(1, Math.round((end - now) / 60000)));
  function pack(etaMinutes) {
    const over = idx === last;
    return {
      status: flow[idx].key,
      label: flow[idx].label,
      note: flow[idx].note,
      progress,
      etaMinutes,
      etaTime: end,
      overall,
      over,
      steps: flow.map((s, i) => ({ ...s, at: at[i], done: i < idx || over, active: i === idx && !over })),
    };
  }
}
