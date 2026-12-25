import NextLink from 'next/link';

/** next/link for this site. The page transition (engine/core/transitions.js) handles the click, and fetches the linked pages ahead
    when the first page is up and running; next/link would do that earlier, in the way of the first picture. */
export default function Link(props) {
  return <NextLink prefetch={false} {...props} />;
}
