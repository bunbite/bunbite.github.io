# BUNBITE: guide for the backend developer

The front-end is finished. Every screen already works in **demo mode**: the rules of the shop run inside the visitor's browser and keep their data in localStorage. Your job is to give the same rules a real server and a database.

```
page  ->  src/services/shop.js  ->  src/services/api.js  --demo-->  src/backend/handle.js + localStorage
                                                         --live-->  /api/shop/*  ->  src/backend/handle.js + src/backend/store.js (database)
```

The pages never talk to the server directly. If your answers have the shape described below, no page has to change.

## What to do

1. Choose a database and write the four functions in `src/backend/store.js` (`get`, `set`, `del`, `list`). One table is enough to begin with.
2. Set `ADMIN_KEY` on the server (16 characters or more) and `NEXT_PUBLIC_BACKEND=live`. See `.env.example`.
3. Run `npm run build` and `npm start`. While you work, `?backend=live` or `?backend=demo` behind an address switches one browser tab.
4. Run `npm test` with your store too (`kinds` in `tests/shop.test.mjs`).
5. Then the open points at the end of this page.

`handle.js` is complete and tested, so you can keep it. You may also replace it with your own tables and queries, or with a separate server (`NEXT_PUBLIC_API_URL`). A server on another address must allow the site with CORS, including the four headers below.

GitHub Pages only serves files. The live version needs a host that runs Node (Vercel, Netlify, or your own server).

## Rules for every request

- Base address `/api/shop`. JSON in, JSON out. Money in dollars with two decimals, times in milliseconds.
- An error is a status of 400 or higher with `{ message }`. The site shows `message` to the visitor. `field` names the input that is wrong.
- Never trust a price, a coupon or a total from the browser. `quote()` in `src/data/price.js` works out the bill, on both sides with the same code.

| Header | Who | Value |
|---|---|---|
| `x-guest` | every browser | random id of 20 to 64 characters. Orders without an account belong to it. Store only its hash |
| `x-token` | logged-in customers | from `login` or `signup`. Store only its hash. Lasts 60 days with "remember me", else 1 day |
| `x-admin-key` | restaurant | equals `ADMIN_KEY` |
| `x-rider` | riders | `<rider id>.<key>` from the personal link |

## Customers

| Request | Send | Answer |
|---|---|---|
| `GET catalog` | | `{ patch }`: what the restaurant changed. `{}` when nothing changed. May be cached for about 20 seconds |
| `GET me` | `?orders=1` for the orders too | `{ user, orders, coupons }`, `user` is `null` for a guest |
| `POST signup` | `name, email, phone, password` | 201 `{ token, user }` |
| `POST login` | `email, password, remember` | `{ token, user }`, 401 when wrong |
| `POST logout` | | `{ ok }` |
| `POST profile` | `name, phone, addresses, allergies` (any of them) | `{ user }` |
| `POST forgot` | `email` | `{ ok }`. Always the same answer. Sends nothing yet |
| `POST coupon` | `code, lines, type` | `{ coupon }`, 409 with the reason |
| `POST game` | `score` | 201: a coupon of 5, 10, 15 or 20 % for 7 days |
| `POST order` | see below | 201: the order |
| `GET order` | `?id=&k=` (`k` is the key of the order), or nothing for the newest | the order |
| `GET chat` | `?id=&k=` | `{ open, messages, rider, order }` |
| `POST chat` | `id, k, text` | `{ open, messages, rider }` |
| `POST tip` | `id, k, amount` | the order |
| `POST message` | `name, email, phone, topic, message` | 201 `{ ticket }` |

### Placing an order

```js
{
  type: 'delivery',                 // or 'pickup', 'dinein'
  lines: [
    { id: 'fries-m', qty: 1, note: '', opts: ['season:peri', 'dip:mayo'] },
    { id: 'c-4f2k', qty: 1, custom: { base, bun, main, qty, cheese, veggies, sauces, bed, size, extras } },   // a burger
  ],
  name, phone, note,
  address: { label, address, area, instructions, save },   // delivery. { key } for one of the sample addresses
  pickup: { location, at },                                // pickup. at: 0 is as soon as possible
  table: '7',                                              // dine-in
  coupon, tip, allergies, allergyNote,
  expect: 24.18,                    // the total on the visitor's screen
}
```

Checks: something in the bag, everything for sale (409 `{ sold }` or `{ gone }`), a customized burger needs an account (401 `{ login: true }`), address, phone, table, coupon, and the total. If the total differs from `expect`, answer 409 `{ changed: true }`; nothing is ordered.

### An order

`id` (BB-1234), `key`, `type`, `status`, `auto`, `log` (status: time), `placedAt`, `prep`, `near`, `items`, `totals`, `total`, `tips`, `note`, `allergies`, `allergyNote`, `clashes`, `customer`, `shop`, `payment`, `rider`, `route`, `distanceM`, `pickup`, `table`, `reward`. The browser never gets `owner`, `ip` and `staffNote`.

Steps (`flowOf` in `src/data/order-state.js`): delivery `confirmed, preparing, out, delivered`; pickup `confirmed, preparing, ready, collected`; dine-in `confirmed, preparing, served`. Every order can be `cancelled`. With `auto: true` (demo) an order moves by itself.

## Riders

| Request | Send | Answer |
|---|---|---|
| `GET rider/orders` | | `{ rider, orders, tips }`, only the orders of this rider |
| `POST rider/status` | `id, status`: `out`, `near` or `delivered` | the order |
| `POST rider/chat` | `id, text` | the chat |

## Restaurant panel

| Request | Send |
|---|---|
| `GET admin/catalog`, `POST admin/catalog` | `section, id, value`: menu, ingredients, options, allergens, texts, settings |
| `POST admin/image` | `data`: a data URL (JPG, PNG, WebP) up to about 650 kB. Answer `{ url }` |
| `GET admin/orders` | `?days=2`, or `all` |
| `POST admin/order` | `id` with `status`, `rider`, `payment` or `staffNote` |
| `GET admin/chat` | `?id=` |
| `GET admin/riders`, `POST admin/riders` | `rider`, `remove`, `link` (new personal link) or `unlink` |
| `GET admin/coupons`, `POST admin/coupon` | an offer |
| `GET admin/customers` | |
| `GET admin/messages`, `POST admin/message` | |

## What is stored

| Key | What |
|---|---|
| `catalog` | the changes of the restaurant |
| `user/<id>`, `session/<hash>` | accounts (password: PBKDF2 with a salt) and logins |
| `order/<id>` | an order |
| `own/<owner>/<id>`, `feed/<newest first>-<id>` | lists: orders of one customer, all orders |
| `coupon/<code>`, `wallet/<owner>/<code>`, `offer/<code>` | coupons, who has them, public offers |
| `chat/<order id>`, `message/<id>`, `img/<id>` | chats, contact form, uploaded pictures |
| `riders`, `reward/<owner>`, `limit/<what>` | riders, rewards given, slowed-down tries |

With real SQL tables the lists `own`, `feed` and `wallet` become ordinary queries with an index.

## Still open

- **Payment**: nothing is charged. `payment` is `{ method: 'Card', status: 'paid', demo: true }`. Add a provider such as Stripe between "place order" and the receipt.
- **Email**: "forgot password", order confirmation.
- **Live updates**: tracking, chat, panel and rider page ask every few seconds. Works, but web sockets or server-sent events are kinder to the server.
- **Delivery position**: the scooter on the map follows the time, not GPS.
- **Pictures** from the panel are kept in the store. Move them to file storage when there are many.
- **Several servers at once**: `handle.js` keeps the catalogue in memory while it answers, so `route.server.js` answers one request after another per server process. Fine for one restaurant; for much traffic, pass the catalogue as an argument.
- **Demo things to switch off** in the panel under Settings: demo mode, sample addresses. The demo login (`DEMO` in `handle.js`) should go too.
