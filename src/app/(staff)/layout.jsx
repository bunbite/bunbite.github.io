import '@/styles/panel.css';
import { assetFolder } from '@/lib/asset';

export const metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
  icons: { icon: { url: assetFolder('img/favicon.svg'), type: 'image/svg+xml' } },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

/** The restaurant panel and the riders' page: a calm working screen, without the shell and the styles of the website. */
export default function StaffLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
