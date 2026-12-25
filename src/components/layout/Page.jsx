/** The frame of every page. `name` connects it to its code (engine/core/pages.js) and to its styles.
    `solidNav`: the bar on top keeps its background, for pages with content right under it. */
export default function Page({ name, solidNav = false, children, ...rest }) {
  return (
    <main data-page={name} data-nav-solid={solidNav ? '' : undefined} {...rest}>
      {children}
    </main>
  );
}
