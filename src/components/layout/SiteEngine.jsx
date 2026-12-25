'use client';

import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// asked for as soon as this file is there, so it arrives while React is still taking over the page
const engine = typeof window === 'undefined' ? null : import('@/engine/core/start');

/** Connects Next.js with everything that moves. The engine gets the router, and decides during its page transition when a page is swapped. */
export default function SiteEngine({ children }) {
  const router = useRouter();
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    engine?.then(({ start }) =>
      start({
        push: (href) => router.push(href, { scroll: false }),
        prefetch: (href) => router.prefetch(href),
        again: () => setVisit((n) => n + 1), // the same page once more, freshly made
      }),
    );
  }, [router]);

  return <Fragment key={visit}>{children}</Fragment>;
}
