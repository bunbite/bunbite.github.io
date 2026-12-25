'use client';

import { useEffect } from 'react';

const SCREENS = {
  admin: () => import('@/engine/staff/admin'),
  rider: () => import('@/engine/staff/rider'),
};

/** An empty screen that its own code fills in: src/engine/staff/admin.js or rider.js. The backend checks the key with every request. */
export default function StaffScreen({ name }) {
  useEffect(() => {
    SCREENS[name]().catch((err) => {
      console.error(err);
      document
        .querySelector('.wait')
        ?.replaceChildren('This page could not be loaded. Check the connection and load it again.');
    });
  }, [name]);

  return (
    <>
      <div id="app">
        <p className="wait">Loading…</p>
      </div>
      <noscript>This page needs JavaScript.</noscript>
    </>
  );
}
