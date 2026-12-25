import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const PAGES = [
  '',
  'burgers',
  'menu',
  'customize',
  'combos',
  'kids',
  'orders',
  'track',
  'play',
  'contact',
  'login',
  'signup',
];

export default function sitemap() {
  return PAGES.map((page) => ({ url: `${SITE_URL}/${page}` }));
}
