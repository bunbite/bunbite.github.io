/* Two ways to build the same project:
     npm run build          the normal Next.js app, for a host that runs Node (Netlify, Vercel, your own server). This one can have the backend.
     npm run build:static   plain files in the folder "out", for hosts that only serve files (GitHub Pages). The shop runs in demo mode there.  */
const STATIC = process.env.NEXT_OUTPUT === 'static';
const PAGES = 'burgers|menu|customize|combos|kids|orders|track|play|contact|login|signup|admin|rider';

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false, // no AGENTS.md written into the project
  images: { unoptimized: true }, // the pictures in public/assets are already small WebP files
  experimental: { globalNotFound: true, agentUpgrade: false },
  // files that need a server end in ".server.js" (src/app/api/...). Without a server they are left out
  pageExtensions: STATIC ? ['jsx', 'js'] : ['server.js', 'jsx', 'js'],
  ...(STATIC
    ? { output: 'export', trailingSlash: true }
    : {
        // addresses of the first version of the site: /menu.html -> /menu
        redirects: async () => [
          { source: '/index.html', destination: '/', permanent: true },
          { source: `/:page(${PAGES}).html`, destination: '/:page', permanent: true },
        ],
        headers: async () => [
          {
            // every file in /assets is asked for with a version number (src/lib/asset.js), so browsers may keep it
            source: '/assets/:path*',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
          },
          {
            source: '/:page(admin|rider)',
            headers: [
              { key: 'Cache-Control', value: 'no-store' },
              { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Referrer-Policy', value: 'no-referrer' },
            ],
          },
        ],
      }),
};
