/* Every page has its own code in engine/pages. It is loaded when the page is opened and exports
     init(container, options) -> { intro }    starts the page. intro is a paused GSAP timeline, played when the page is shown
     destroy()                                stops everything the page has started
   To add a page: make app/(site)/about/page.jsx with <Page name="about">. If it needs code of its own, add it to PAGES below.
   Without an entry the page still gets the text animations.                                                              */
import { gsap } from './gsap';
import { textTimeline, scrollText } from './text';
import { dietTexts } from './diet-view';
import { dress } from './dress';

const PAGES = {
  home: () => import('@/engine/pages/home'),
  menu: () => import('@/engine/pages/menu'),
  burgers: () => import('@/engine/pages/burgers'),
  customize: () => import('@/engine/pages/customize'),
  combos: () => import('@/engine/pages/combos'),
  kids: () => import('@/engine/pages/kids'),
  orders: () => import('@/engine/pages/orders'),
  track: () => import('@/engine/pages/track'),
  play: () => import('@/engine/pages/play'),
  contact: () => import('@/engine/pages/contact'),
  login: () => import('@/engine/pages/auth'),
  signup: () => import('@/engine/pages/auth'),
};

// a page without code of its own: just the text animations
let ctx = null;
const generic = {
  async init(container) {
    let intro;
    ctx = gsap.context(() => {
      const first = container.querySelector('section');
      intro = first && textTimeline(first);
      scrollText(container, { skip: [first] });
    }, container);
    return { intro };
  },
  destroy() {
    ctx?.revert();
  },
};

const loaded = {};
export async function pageCode(name) {
  if (!PAGES[name]) return generic;
  // asked again when it did not arrive (weak connection)
  const get = (left) =>
    PAGES[name]().catch((e) => {
      if (!left) throw e;
      return new Promise((r) => setTimeout(r, 500)).then(() => get(left - 1));
    });
  return loaded[name] || (loaded[name] = await get(2));
}

/** everything that has to be right on a page before anybody sees it: the restaurant's own menu, prices and texts, Veg / Non-Veg */
export async function ready(container) {
  if (container.querySelector('[data-shelf]')) (await import('@/engine/shop/shelf')).fill(container);
  dietTexts(container);
  dress(container);
}
