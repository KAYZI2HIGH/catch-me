/**
 * Layout of the shared sprite sheet that `npm run assets` draws (AGENTS §8: one texture, one GPU
 * batch). Phaser-free so the build script and tests can use it.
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
