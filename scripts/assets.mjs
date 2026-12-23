// Draws the SVG art into ready-made PNGs (AGENTS §10): the sprites into one shared sheet, the road
// and side scenery as single images. Same method as Phaser's SVG loader (width and height set on the
// root <svg>, then drawn by the browser), so the pixels match what phones used to draw at load.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createServer } from 'vite';
import { assetHash, svgPath } from './assetHash.mjs';

const ROOT = process.cwd();
const OUT = join(ROOT, 'assets', 'build');

async function loadLists() {
  const vite = await createServer({
    root: ROOT,
    configFile: false,
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  try {
    const assets = await vite.ssrLoadModule('/src/view/assets.ts');
    const sheet = await vite.ssrLoadModule('/src/view/spriteSheet.ts');
    return { assets, sheet };
  } finally {
    await vite.close();
  }
}

/** Runs in the browser: draws each SVG onto a canvas of `width` x `height` at its slot. */
async function drawInPage({ width, height, items }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  for (const item of items) {
    const xml = new DOMParser().parseFromString(item.svg, 'text/xml');
    const root = xml.getElementsByTagName('svg')[0];
    if (!root.hasAttribute('viewBox') && root.getAttribute('width')) {
      root.setAttribute(
        'viewBox',
        `0  0 ${root.getAttribute('width')} ${root.getAttribute('height')}`,
      );
    }
    root.setAttribute('width', `${item.width}px`);
    root.setAttribute('height', `${item.height}px`);
    const blob = new Blob([new XMLSerializer().serializeToString(xml)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(`Could not draw ${item.key}`));
      image.src = url;
    });
    context.drawImage(image, item.x, item.y, item.width, item.height);
    URL.revokeObjectURL(url);
  }
  return canvas.toDataURL('image/png').split(',')[1];
}

const { assets, sheet } = await loadLists();
const groups = {
  sprites: assets.SPRITE_ASSETS,
  road: assets.ROAD_ASSETS,
  side: assets.SIDE_ASSETS,
};
const withSvg = (asset) => ({ ...asset, svg: readFileSync(svgPath(ROOT, asset), 'utf8') });

const slots = sheet.packSheet(groups.sprites);
if (slots.length !== groups.sprites.length) {
  throw new Error(`Only ${slots.length} of ${groups.sprites.length} sprites fit on the sheet.`);
}

const { chromium } = createRequire(join(ROOT, 'package.json'))('@playwright/test');
const browser = await chromium.launch();
const page = await browser.newPage();

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, '.gitkeep'), '');

const write = (file, base64) => writeFileSync(join(OUT, file), Buffer.from(base64, 'base64'));
write(
  'sprite_sheet.png',
  await page.evaluate(drawInPage, {
    width: sheet.SHEET_PX,
    height: sheet.SHEET_PX,
    items: slots.map(withSvg),
  }),
);
const images = {};
for (const asset of [...groups.road, ...groups.side]) {
  const file = `${asset.key}.png`;
  const item = { ...withSvg(asset), x: 0, y: 0 };
  write(
    file,
    await page.evaluate(drawInPage, { width: asset.width, height: asset.height, items: [item] }),
  );
  images[asset.key] = file;
}
await browser.close();

const manifest = {
  sourceHash: assetHash(ROOT, groups),
  sheet: { file: 'sprite_sheet.png', size: sheet.SHEET_PX },
  frames: Object.fromEntries(slots.map((s) => [s.key, [s.x, s.y, s.width, s.height]])),
  images,
};
writeFileSync(join(OUT, 'atlas.json'), `${JSON.stringify(manifest, null, 1)}\n`);

const files = readdirSync(OUT).filter((name) => name !== '.gitkeep');
console.log(
  `assets: ${slots.length} sprites on sprite_sheet.png, ${Object.keys(images).length} scenery images, ${files.length} files in assets/build/.`,
);
