/* Files in public/assets: 3D models, pictures, sounds, fonts.
   Hosts and browsers keep these files for a long time. After replacing a model or a picture, raise ASSET_VERSION, and every
   visitor gets the new file at once. (Code and styles do not need this: Next.js names those files after their content.)      */
export const ASSET_VERSION = '11';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** asset('img/food/p-classic.webp') -> '/assets/img/food/p-classic.webp?v=11' */
export const asset = (path) => `${BASE}/assets/${path}?v=${ASSET_VERSION}`;
/** a folder, for loaders that put the file name behind it themselves */
export const assetFolder = (path) => `${BASE}/assets/${path}`;
