/* The address and the words that search engines and link previews get. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bunbite.github.io').replace(/\/$/, '');

/** metadata for a page: export const metadata = pageMeta({ path, title, description }) */
export const pageMeta = ({ path, title, description }) => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    type: 'website',
    url: path,
    siteName: 'BUNBITE',
    images: ['/assets/img/hero-bun.webp'],
  },
});
