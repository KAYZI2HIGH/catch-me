// Renders the store covers and the page icons from the owner's Claude Design boards (Mkt-*.dc.html, saved locally).
// Usage: node scripts/render-covers.mjs <folder with the Mkt-*.dc.html boards>
// Network is blocked: the boards are self-contained SVG, and no font is needed (the logo is shapes).
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const src = process.argv[2];
if (!src) throw new Error('Pass the folder that holds the Mkt-*.dc.html boards.');
const STORE = resolve('assets/store');
const PUBLIC = resolve('public');
mkdirSync(STORE, { recursive: true });

// [board, board width, board height, output scale, folder, file]
const JOBS = [
  ['Mkt-app-icon.dc.html', 1024, 1024, 1, STORE, 'store_icon_1024.png'],
  ['Mkt-app-icon.dc.html', 1024, 1024, 800 / 1024, STORE, 'store_cover_800x800.png'],
  ['Mkt-cover-16x9.dc.html', 1920, 1080, 1, STORE, 'store_cover_1920x1080.png'],
  ['Mkt-cover-9x16.dc.html', 1080, 1920, 1, STORE, 'store_cover_1080x1920.png'],
  // The icon board is drawn to read at 64 px, so the tab icon uses that size.
  ['Mkt-app-icon.dc.html', 1024, 1024, 64 / 1024, PUBLIC, 'favicon.png'],
  ['Mkt-app-icon.dc.html', 1024, 1024, 180 / 1024, PUBLIC, 'apple-touch-icon.png'],
];

const browser = await chromium.launch();
for (const [board, w, h, scale, out, file] of JOBS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(join(resolve(src), board)).href);
  await page.locator(`x-dc > div[style*="width:${w}px;height:${h}px"]`).first().screenshot({ path: join(out, file) });
  console.log(file);
  await ctx.close();
}
await browser.close();
