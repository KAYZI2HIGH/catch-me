import type Phaser from 'phaser';

/**
 * Packs every sprite and icon into one shared texture at load, so the GPU can draw them in one
 * batch (AGENTS §8). Each sprite keeps its own texture key, so nothing else needs to know.
 */
export const SHEET_PX = 2048;
/** Empty pixels around each sprite, so neighbours never bleed in when scaled. */
const PADDING_PX = 2;

export interface SheetItem {
  key: string;
  width: number;
  height: number;
}

export interface SheetSlot extends SheetItem {
  x: number;
  y: number;
}

/** Shelf packing, tallest first. Items that do not fit are left out. Phaser-free for tests. */
export function packSheet(items: readonly SheetItem[], size = SHEET_PX): SheetSlot[] {
  const sorted = [...items].sort((a, b) => b.height - a.height || b.width - a.width);
  const slots: SheetSlot[] = [];
  let x = PADDING_PX;
  let y = PADDING_PX;
  let shelf = 0;
  for (const item of sorted) {
    if (x + item.width + PADDING_PX > size) {
      x = PADDING_PX;
      y += shelf + PADDING_PX;
      shelf = 0;
    }
    if (item.width + PADDING_PX * 2 > size || y + item.height + PADDING_PX > size) continue;
    slots.push({ ...item, x, y });
    x += item.width + PADDING_PX;
    shelf = Math.max(shelf, item.height);
  }
  return slots;
}

/**
 * Moves the loaded textures onto the sheet. A sprite that does not fit keeps its own texture and
 * still works.
 */
export function buildSpriteSheet(
  textures: Phaser.Textures.TextureManager,
  items: readonly SheetItem[],
): void {
  const sheet = textures.createCanvas('sprite_sheet', SHEET_PX, SHEET_PX);
  if (!sheet) return;
  const slots = packSheet(items.filter((item) => textures.exists(item.key)));
  for (const slot of slots) {
    const image = textures.get(slot.key).getSourceImage() as CanvasImageSource;
    sheet.context.drawImage(image, slot.x, slot.y, slot.width, slot.height);
  }
  sheet.refresh();
  const shared = sheet.source[0]?.glTexture;
  // No WebGL texture to share (Canvas renderer): the separate textures stay in use.
  if (!shared) return;
  for (const { key, x, y, width, height } of slots) {
    textures.remove(key);
    // TextureSource accepts a WebGL texture wrapper; the typings only list DOM sources.
    const source = shared as unknown as HTMLCanvasElement;
    textures.create(key, source, SHEET_PX, SHEET_PX)?.add('__BASE', 0, x, y, width, height);
  }
}
