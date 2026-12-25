/* The last step of `npm run build:github`: makes the folder "out" ready for GitHub Pages.
   - .nojekyll: GitHub leaves folders that start with "_" out without it (Next.js keeps its files in _next)
   - menu/index.html is copied to menu.html, so links to the first version of the site (/menu.html) keep working            */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../out');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(
  path.join(out, 'README.md'),
  `# BUNBITE\n\nLive demo: https://bunbite.github.io/\n\nSmash burgers, built in layers: a 3D burger site made with Next.js, three.js and GSAP.\nThese are the finished pages, made with \`npm run build:github\`. Do not edit them here.\n\nThis is a demo: orders, accounts and the restaurant panel (/admin) stay in your own browser and no card is charged.\n`,
);
let n = 0;
for (const page of fs.readdirSync(out, { withFileTypes: true })) {
  const file = path.join(out, page.name, 'index.html');
  if (!page.isDirectory() || page.name.startsWith('_') || page.name === '404' || !fs.existsSync(file)) continue;
  fs.copyFileSync(file, path.join(out, `${page.name}.html`));
  n++;
}
console.log(`out is ready for GitHub Pages: ${n + 1} pages`);
