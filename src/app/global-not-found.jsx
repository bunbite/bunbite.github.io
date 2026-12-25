import '@/styles/site.css';
import '@/styles/custom.css';

export const metadata = { title: 'Page not found — BUNBITE', robots: { index: false } };

/** For an address that does not exist. It stands on its own: no shell, no engine. */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="grid min-h-svh place-items-center bg-paper px-pad font-sans text-ink">
        <main className="text-center">
          <p className="font-logo text-[28px] text-ketchup">BUNBITE</p>
          <h1 className="t-hero mt-6">
            Dropped<span className="dot">.</span>
          </h1>
          <p className="lede mx-auto">This page fell off the tray. The burgers are still where you left them.</p>
          <p className="flex flex-wrap justify-center gap-3">
            {/* normal links: they load the website with everything it needs */}
            {}
            <a href="/menu" className="btn-red">
              See the menu
            </a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="btn-line">
              Go to the start
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
