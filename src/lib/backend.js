/* Where do orders, accounts and the menu live?
   demo   (now)   everything runs in the visitor's own browser. The whole site can be tried without a server.
   live           the site asks the backend: NEXT_PUBLIC_API_URL, by default the routes of this project under /api/shop.
   Set in .env.local or on the host: NEXT_PUBLIC_BACKEND=live                                                             */
export const BACKEND = process.env.NEXT_PUBLIC_BACKEND === 'live' ? 'live' : 'demo';
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '/api/shop').replace(/\/$/, '');
