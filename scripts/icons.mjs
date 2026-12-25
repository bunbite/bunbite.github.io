/* npm run icons: collects every Google Material Symbol that the site uses (<Icon name="close" />, icon('close') in the engine, "ms: 'close'" in
   comments for names that are put together while the page runs) and writes their official shapes to src/data/icons.js.                    */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const library = path.join(root, 'node_modules/@material-symbols/svg-600/rounded');
const out = path.join(root, 'src/data/icons.js');

const files = fs
  .readdirSync(path.join(root, 'src'), { recursive: true })
  .map((f) => path.join(root, 'src', f))
  .filter((f) => /\.jsx?$/.test(f) && f !== out);
const names = new Set();
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  for (const m of code.matchAll(/(?:#ms-|icon\(\s*'|ms: ')([a-z0-9_]+(?:-fill)?)/g)) names.add(m[1]);
  if (/<Icon\b/.test(code))
    for (const m of code.matchAll(/(?:<Icon name="|\bicon: ')([a-z0-9_]+(?:-fill)?)/g)) names.add(m[1]);
}

// shapes that are already in the file stay as they are, new ones come from the library
const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
const shape = (name) => {
  const here = old.match(new RegExp(`<symbol id="ms-${name}" .*?</symbol>`));
  if (here) return here[0];
  const file = path.join(library, `${name}.svg`);
  if (!fs.existsSync(file)) {
    console.error(`"${name}" is not in the Google library (https://fonts.google.com/icons)`);
    process.exit(1);
  }
  const svg = fs.readFileSync(file, 'utf8').trim();
  return `<symbol id="ms-${name}" viewBox="${svg.match(/viewBox="([^"]+)"/)[1]}">${svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</symbol>`;
};

const list = [...names].sort();
fs.writeFileSync(
  out,
  `/* Made by scripts/icons.mjs, do not edit. Google Material Symbols (Rounded, 600), Apache License 2.0 */\nexport const ICONS = \`${list.map(shape).join('\n')}\`;\n`,
);
console.log(`${list.length} icons: ${list.join(', ')}`);
