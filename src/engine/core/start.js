/* Everything that moves starts here. Called once, by components/layout/SiteEngine.jsx, when React has taken over the page.
   The engine works on the finished HTML: React renders the pages, the engine animates them, runs the 3D and the shop.
   It keeps running while the visitor goes from page to page.                                                             */
import { ICONS } from '@/data/icons';
import { ScrollTrigger } from './gsap';
import { shared, pageNow, breathe } from './shared';
import { setupScroll } from './scroll';
import { setupNav } from './nav';
import { setupDiet } from './diet-view';
import { setupReceipt } from '@/engine/shop/receipt';
import { setupBag } from '@/engine/shop/bag';
import { freshCatalog } from '@/services/api';
import { dress, dressShell } from './dress';
import { awake } from './awake';
import { ready } from './pages';
import { firstLoad } from './first-load';
import { setupTransitions, fetchAhead } from './transitions';

// the restaurant's own menu (prices, sold out, texts). The first page waits for it, for a moment at most
const menuReady = freshCatalog(true);

let started = null;
export function start(router) {
  return (started ||= run(router));
}

async function run(router) {
  document.getElementById('icons').innerHTML = ICONS; // behind the loading screen, before anything else runs
  setupScroll();
  setupNav();
  await breathe();
  setupReceipt(shared.lenis);
  await breathe();
  setupBag(shared.lenis);
  await breathe();
  setupDiet();
  await breathe();
  setupTransitions(router);

  document.addEventListener('catalog:change', async () => {
    dressShell();
    await ready(pageNow());
    ScrollTrigger.refresh();
  });
  document.addEventListener('allergies:change', () => dress(pageNow()));
  // back on the tab after a while: is the menu still the same?
  addEventListener('visibilitychange', () => !document.hidden && freshCatalog());

  try {
    await firstLoad(menuReady);
  } catch (err) {
    console.error('first load', err);
    showAnyway();
  }
  try {
    sessionStorage.removeItem('bb:again'); // everything arrived (HeadScripts.jsx)
  } catch {
    /* private window */
  }
  awake.then(() => setTimeout(fetchAhead, 1000));
}

/** something went wrong: a page without animation is better than a loading screen that stays */
function showAnyway() {
  window.__loadDone = true;
  document.body.dataset.loading = 'false';
  document.getElementById('loader').style.display = 'none';
  const page = pageNow();
  page.style.opacity = page.style.visibility = '';
}
