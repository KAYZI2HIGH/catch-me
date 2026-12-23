import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import atlas from '../../assets/build/atlas.json';
import { assetHash } from '../../scripts/assetHash.mjs';
import { ROAD_ASSETS, SIDE_ASSETS, SPRITE_ASSETS } from '../../src/view/assets';

const ROOT = process.cwd();

describe('Prebuilt art (npm run assets)', () => {
  it('matches the current SVGs and sizes', () => {
    const hash = assetHash(ROOT, { sprites: SPRITE_ASSETS, road: ROAD_ASSETS, side: SIDE_ASSETS });
    // Stale: run `npm run assets` after changing an SVG or a size in src/view/assets.ts.
    expect(atlas.sourceHash).toBe(hash);
  });

  it('has every sprite on the sheet and every scenery image on disk', () => {
    expect(Object.keys(atlas.frames).sort()).toEqual(SPRITE_ASSETS.map((a) => a.key).sort());
    for (const asset of [...ROAD_ASSETS, ...SIDE_ASSETS]) {
      const file = (atlas.images as Record<string, string>)[asset.key];
      expect(file, asset.key).toBeDefined();
      expect(existsSync(join(ROOT, 'assets', 'build', file ?? '')), asset.key).toBe(true);
    }
  });
});
