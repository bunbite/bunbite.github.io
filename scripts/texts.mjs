/* npm run texts: lists every text and section that can be changed in the restaurant panel in src/data/texts.json.
   It reads the finished pages in "out", so `npm run texts` makes a static build first.
   To make another text editable: give its element a data-edit with a name of its own ("menu.40"), then run this.
   A section that can be hidden: data-block="menu.something", and its name in BLOCKS below.                          */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = {
  '': 'Home',
  menu: 'Menu',
  burgers: 'Burgers',
  customize: 'Customize',
  combos: 'Combos',
  kids: 'Kids',
  play: 'Play & Save',
  track: 'Tracking',
  contact: 'Contact',
  orders: 'My orders',
  login: 'Log in',
  signup: 'Sign up',
};
const BLOCKS = {
  'menu.pass': 'Layer by layer (the live kitchen)',
  'burgers.all': 'All burgers in two rows',
  'combos.family': 'The packaging family',
  'kids.toys': 'The toys',
  'play.how': 'How the game works',
  'contact.write': 'Message form',
};
const plain = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .join('\n');

const out = { texts: [], blocks: [] };
const seen = new Set();
for (const [page, name] of Object.entries(PAGES)) {
  const html = fs.readFileSync(path.join(root, 'out', page, 'index.html'), 'utf8').split('</main>')[0];
  for (const [, tag, before, key, after, text] of html.matchAll(
    /<(h1|h2|h3|p)((?:\s(?!data-edit)[\w-]+(?:="[^"]*")?)*) data-edit="([\w.]+)"((?:"[^"]*"|[^>"])*)>([\s\S]*?)<\/\1>/g,
  )) {
    if (seen.has(key)) continue;
    seen.add(key);
    const split = /data-split="(\w+)"/.exec(before + after)?.[1];
    const kind = tag !== 'p' || split === 'head' ? 'Headline' : split === 'line' ? 'Small line' : 'Text';
    out.texts.push({ key, page: key.startsWith('footer') ? 'Footer' : name, kind, text: plain(text) });
  }
  for (const [, id] of html.matchAll(/data-block="([\w.]+)"/g))
    if (BLOCKS[id] && !out.blocks.some((b) => b.id === id)) out.blocks.push({ id, page: name, name: BLOCKS[id] });
}
fs.writeFileSync(path.join(root, 'src/data/texts.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.texts.length} texts, ${out.blocks.length} sections`);
