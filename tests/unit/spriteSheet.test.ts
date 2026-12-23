import { describe, expect, it } from 'vitest';
import { SPRITE_ASSETS } from '../../src/view/assets';
import { packSheet, SHEET_PX } from '../../src/view/spriteSheet';

describe('sprite sheet packing', () => {
  const slots = packSheet(SPRITE_ASSETS);

  it('fits every sprite and icon on one 2048 px sheet', () => {
    expect(slots).toHaveLength(SPRITE_ASSETS.length);
    for (const s of slots) {
      expect(s.x + s.width).toBeLessThanOrEqual(SHEET_PX);
      expect(s.y + s.height).toBeLessThanOrEqual(SHEET_PX);
    }
  });

  it('never overlaps two sprites', () => {
    const hits = slots.filter((a, i) =>
      slots.some(
        (b, j) =>
          j > i &&
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height,
      ),
    );
    expect(hits).toEqual([]);
  });

  it('leaves out what does not fit', () => {
    expect(packSheet([{ key: 'big', width: 300, height: 10 }], 256)).toEqual([]);
  });
});
