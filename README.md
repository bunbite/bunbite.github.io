# BUNBITE

3D burger site. Next.js 16 (App Router), React 19, plain JavaScript, Tailwind CSS 4, GSAP, three.js.

## Start

```
npm install
npm run dev        http://localhost:3000
```

Needs Node 20.9 or newer. Live Server cannot run this project; use `npm run dev`.

| Command | What it does |
|---|---|
| `npm run dev` | work on the site, every change shows at once |
| `npm run build`, `npm start` | the finished site with a server (Netlify, Vercel, own server). Needed once the backend is there |
| `npm run build:github` | the finished site as plain files in `out`, for GitHub Pages |
| `npm test` | the rules of the shop: prices, orders, coupons, chat, panel |
| `npm run lint`, `npm run format` | check and tidy the code |
| `npm run icons` | after using a new icon name |
| `npm run texts` | after making a new text editable in the panel |

## Folders

| Folder | What is in it |
|---|---|
| `src/app` | the addresses of the site: one folder per page. `(site)` has the header, the bag and the footer; `(staff)` is the restaurant panel and the rider page; `api/shop` is the door to the backend |
| `src/components` | what is on the pages: one folder per page, one file per section. `layout` is the frame around every page, `ui` the small parts |
| `src/engine` | everything that moves: page transition, scroll animations, 3D scenes, bag, checkout, game. Runs only in the browser |
| `src/data` | menu, ingredients, prices, settings |
| `src/services` | the only place where the site talks to the backend |
| `src/backend` | the rules of the shop, and the empty place for the database |
| `src/state` | the burger that is being built, Veg / Non-Veg |
| `src/styles` | `site.css`, `panel.css` for the staff pages, `custom.css` for your own rules (loaded last) |
| `public/assets` | 3D models, pictures, sounds, fonts |

## How a page works

React writes the page (`src/components`), so it is complete before any script runs. Then `SiteEngine` starts the engine, which animates that page and starts its 3D. Each page has a file in `src/engine/pages` with `init(container)` and `destroy()`; the list is in `src/engine/core/pages.js`.

**Page transition**: `src/engine/core/transitions.js`. A curtain rises, Next.js changes the page behind it, the curtain leaves. Same look and timing as before with Barba.js. It works for every normal link, for Back and for Forward.

**Text animations**: `data-split="head|line|body"` or `data-reveal` on an element.

**Add a page**: a folder in `src/app/(site)` with `page.jsx`, its sections in `src/components/<name>`, and, only when it needs its own script, `src/engine/pages/<name>.js` plus one line in `pages.js`.

**Pictures and models**: in `public/assets`, used with `asset('img/…')`. After replacing a file, raise `ASSET_VERSION` in `src/lib/asset.js`.

## Backend

Not built yet. The site runs in demo mode: orders, accounts and the panel work, but stay in the visitor's browser. See `docs/BACKEND.md`.

Restaurant panel: `/admin`. Riders: `/rider` with a personal link from the panel.

## 3D sources

The Blender files and the tools that make the models are in the first project (`burger-layers/blender`, `burger-layers/tools`), because the website does not need them.
