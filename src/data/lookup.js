/* Names, texts and prices for the pages, straight from the catalogue. Change them in kit.js, menu.js or catalog.js and every page follows. */
import { CAT } from './catalog.js';
import { MENU, money } from './menu.js';

const product = (id) =>
  CAT.products[id] ||
  (() => {
    throw new Error(`No product "${id}" in the catalogue (src/data/catalog.js)`);
  })();
export const nameOf = (id) => product(id).name;
export const descOf = (id) => product(id).desc;
export function priceOf(id) {
  if (!MENU[id]) throw new Error(`No item "${id}" on the menu (src/data/menu.js)`);
  return money(MENU[id].price);
}
