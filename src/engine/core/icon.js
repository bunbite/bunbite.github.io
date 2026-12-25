/** A Google Material Symbol (Rounded, weight 600). Names: https://fonts.google.com/icons ("star" or, filled, "star-fill").
    The shapes are in data/icons.js; after using a new name run `npm run build:icons`, then `npm run build`.                 */
export const icon = (name, cls = '') => `<svg class="ms ${cls}" aria-hidden="true"><use href="#ms-${name}"/></svg>`;
/* names that are chosen while the page runs, so tools/icons.mjs finds them: ms: 'two_wheeler' ms: 'storefront' ms: 'table_restaurant' ms: 'home' ms: 'work' ms: 'group' ms: 'location_on' ms: 'remove' ms: 'delete' ms: 'add'
   ms: 'check' ms: 'sell' ms: 'warning-fill' ms: 'info' ms: 'favorite-fill' ms: 'volunteer_activism' ms: 'skillet' */
