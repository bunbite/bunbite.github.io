/* THE PLACE FOR THE DATABASE. Not built yet: the site runs in demo mode until this file is finished (docs/BACKEND.md).

   The rules in handle.js need only these four functions. Keys look like "order/BB-48213", "user/3f…", "coupon/BITE15-7K3M".

     get(key)                          -> { value, etag }, or null when there is nothing
     set(key, value, { etag, fresh })  -> true when it was saved
                                          etag:  save only when the entry still has this etag, else false (two people at the same time)
                                          fresh: save only when the key does not exist yet, else false
     del(key)
     list(prefix)                      -> all keys that start with prefix, sorted

   One table is enough to begin with:   shop (key text primary key, value jsonb not null, etag text not null)
   Or replace handle.js with your own tables and queries: as long as the answers stay the same, the pages do not change.       */
export function serverStore() {
  throw Object.assign(new Error('The backend is not connected yet. See docs/BACKEND.md.'), { status: 501 });
}
