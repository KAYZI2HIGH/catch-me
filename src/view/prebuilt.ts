import Phaser from 'phaser';
import atlas from '../../assets/build/atlas.json';

/**
 * The art drawn ahead of time by `npm run assets`. Every sprite keeps its own texture key, cut
 * from the one sheet, so the rest of the game never needs to know.
 */
const PNG_URLS = import.meta.glob<string>('../../assets/build/*.png', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

const SHEET_KEY = 'sprite_sheet';

function pngUrl(file: string): string {
  const url = PNG_URLS[`../../assets/build/${file}`];
  if (!url) throw new Error(`Missing ${file} in assets/build/ (run npm run assets)`);
  return url;
}

const IMAGES: Readonly<Record<string, string>> = atlas.images;
const FRAMES: Readonly<Record<string, readonly number[]>> = atlas.frames;

/** Keys of every sprite on the sheet. */
export const SPRITE_KEYS: readonly string[] = Object.keys(FRAMES);

export function queueSpriteSheet(load: Phaser.Loader.LoaderPlugin): void {
  load.image(SHEET_KEY, pngUrl(atlas.sheet.file));
}

/** Queues one road or side image unless it is already loaded or queued. */
export function queueImage(scene: Phaser.Scene, key: string): void {
  const file = IMAGES[key];
  if (!file) throw new Error(`No prebuilt image for ${key}`);
  if (!scene.textures.exists(key)) scene.load.image(key, pngUrl(file));
}

/**
 * Gives every sprite its own texture key on the loaded sheet. The keys share the sheet's GPU
 * texture, so the GPU still draws them in one batch (AGENTS §8) and nothing is uploaded twice.
 */
export function exposeSprites(textures: Phaser.Textures.TextureManager): void {
  if (!textures.exists(SHEET_KEY)) return;
  const sheet = textures.get(SHEET_KEY);
  const source = sheet.source[0];
  const size = atlas.sheet.size;
  for (const [key, frame] of Object.entries(FRAMES)) {
    const [x = 0, y = 0, w = 0, h = 0] = frame;
    if (textures.exists(key)) continue;
    // A WebGL texture can back another texture; the typings only list DOM sources.
    const shared = (source?.glTexture ?? source?.image) as unknown as HTMLImageElement;
    textures.create(key, shared, size, size)?.add('__BASE', 0, x, y, w, h);
  }
}
