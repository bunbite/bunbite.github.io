/* What the parts of the engine share while the site runs.
     lenis   smooth scrolling, null on touch devices and with reduced motion
     live    name of the page whose own code has been started ('home', 'menu' ...)
     light   the page is on screen with still pictures and waits for its live 3D (light.js)
     home    the same for the homepage                                                                                    */
export const shared = { lenis: null, live: null, light: null, home: null };
if (typeof window !== 'undefined') window.__bunbite = shared; // for looking things up in the browser's console, and for tests

/** the page that is on screen: <main data-page="menu"> */
export const pageNow = () => document.querySelector('[data-page]');
/** lets the browser paint and react between two start-up steps */
export const breathe = () => new Promise((r) => setTimeout(r, 0));
