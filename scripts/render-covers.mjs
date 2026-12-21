// Renders the store covers from the owner's Claude Design boards (Mkt-*.dc.html, saved locally).
// Usage: node scripts/render-covers.mjs <folder with the Mkt-*.dc.html boards>
// Network is blocked: the boards are self-contained SVG, and no font is needed (the logo is shapes).
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const src = process.argv[2];
if (!src) throw new Error('Pass the folder that holds the Mkt-*.dc.html boards.');
const out = resolve('assets/store');
mkdirSync(out, { recursive: true });

// [board, board width, board height, output scale, file]
const JOBS = [
  ['Mkt-app-icon.dc.html', 1024, 1024, 1, 'store_icon_1024.png'],
  ['Mkt-app-icon.dc.html', 1024, 1024, 800 / 1024, 'store_cover_800x800.png'],
  ['Mkt-cover-16x9.dc.html', 1920, 1080, 1, 'store_cover_1920x1080.png'],
  ['Mkt-cover-9x16.dc.html', 1080, 1920, 1, 'store_cover_1080x1920.png'],
];

const browser = await chromium.launch();
for (const [board, w, h, scale, file] of JOBS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(join(resolve(src), board)).href);
  await page.locator(`x-dc > div[style*="width:${w}px;height:${h}px"]`).first().screenshot({ path: join(out, file) });
  console.log(file);
  await ctx.close();
}
await browser.close();
