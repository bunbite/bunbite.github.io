/* /api/shop/*  Connects the rules of the shop (src/backend/handle.js) with the web. Only in builds with a server: the static build
   for GitHub Pages leaves files that end in ".server.js" out (next.config.mjs).
   Environment variable: ADMIN_KEY, the password of /admin.                                                                       */
import { handle } from '@/backend/handle';
import { serverStore } from '@/backend/store';
import { SHOP } from '@/data/config';

export const dynamic = 'force-dynamic';
const MAX_BODY = 1024 * 1024;
const HEADERS = ['x-guest', 'x-token', 'x-admin-key', 'x-rider'];

const json = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

/** the clock on the restaurant's wall, wherever the server is */
const shopTime = () => new Date(new Date().toLocaleString('en-US', { timeZone: SHOP.timezone || 'America/New_York' }));

// one at a time: the catalogue is kept in memory while a request is answered, so two requests must not mix
let line = Promise.resolve();
const inLine = (work) => {
  const run = line.then(work);
  line = run.catch(() => {});
  return run;
};

async function answer(req, { params }) {
  const path = (await params).path.join('/');
  let body = null;
  if (req.method === 'POST') {
    // other sites cannot send JSON without asking the browser first
    if (!/^application\/json/.test(req.headers.get('content-type') || '')) return json(415, { message: 'Send JSON.' });
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json(413, { message: 'That is too large.' });
    try {
      body = JSON.parse(raw);
    } catch {
      return json(400, { message: 'Not valid JSON.' });
    }
  }
  try {
    const result = await inLine(() =>
      handle(
        {
          store: serverStore(),
          adminKey: process.env.ADMIN_KEY,
          local: false,
          ip: req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown',
          shopTime,
        },
        {
          method: req.method,
          path,
          query: Object.fromEntries(req.nextUrl.searchParams),
          body,
          headers: Object.fromEntries(HEADERS.map((h) => [h, req.headers.get(h) || ''])),
        },
      ),
    );
    if (result.image)
      return new Response(Buffer.from(result.image.data, 'base64'), {
        headers: { 'Content-Type': result.image.type, 'Cache-Control': 'public, max-age=31536000, immutable' },
      });
    return json(result.status, result.body);
  } catch (err) {
    if (err.status) return json(err.status, { message: err.message });
    console.error(err);
    return json(500, { message: 'Something went wrong. Please try again.' });
  }
}

export { answer as GET, answer as POST };
