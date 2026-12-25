import '@/styles/site.css';
import '@/styles/custom.css';
import HeadScripts from '@/components/layout/HeadScripts';
import SiteEngine from '@/components/layout/SiteEngine';
import Loader from '@/components/layout/Loader';
import Curtain from '@/components/layout/Curtain';
import Header from '@/components/layout/Header';
import MobileMenu from '@/components/layout/MobileMenu';
import BagDrawer from '@/components/layout/BagDrawer';
import ReceiptPrinter from '@/components/layout/ReceiptPrinter';
import { assetFolder } from '@/lib/asset';
import { SITE_URL } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: { url: assetFolder('img/favicon.svg'), type: 'image/svg+xml' } },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f4ecdd' };

const FONTS = [
  'league-gothic-latin-400-normal',
  'bowlby-one-sc-latin-400-normal',
  'oswald-latin-wght-normal',
  'space-mono-latin-400-normal',
];

/** The shell around every page of the website. It stays while the visitor goes from page to page, only `children` changes. */
export default function SiteLayout({ children }) {
  return (
    // the scripts in <head> write on <html> before React is there: data-diet, no-orders
    <html lang="en" suppressHydrationWarning>
      <head>
        {FONTS.map((font) => (
          <link
            key={font}
            rel="preload"
            href={assetFolder(`fonts/${font}.woff2`)}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        <HeadScripts />
        <noscript>
          <style>{`#loader { display: none }`}</style>
        </noscript>
      </head>
      <body
        className="bg-paper font-sans text-ink overflow-x-hidden data-[loading=true]:overflow-hidden"
        data-loading="true"
        suppressHydrationWarning
      >
        {/* every icon shape once, filled in by engine/core/start.js */}
        <svg id="icons" className="hidden" aria-hidden="true" />
        <div className="grain pointer-events-none fixed -inset-1/2 z-[95] opacity-[.06]" aria-hidden="true" />
        <Loader />
        <Curtain />
        <Header />
        <MobileMenu />
        {/* the one 3D canvas of the whole site (engine/three/gl.js) */}
        <canvas className="webgl pointer-events-none fixed inset-0 z-[2] size-full" aria-hidden="true" />
        <BagDrawer />
        <ReceiptPrinter />
        <SiteEngine>{children}</SiteEngine>
      </body>
    </html>
  );
}
