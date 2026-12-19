import { describe, expect, it } from 'vitest';
import { TUNING } from '../../src/core/tuning';
import { gateStrip, STRIP_PX, stripTexture } from '../../src/view/biomes';

const STRIP_M = STRIP_PX / TUNING.PIXELS_PER_METER;

describe('road biomes (GDD §13)', () => {
  it('rotates Downtown, Harbor, Highway with one gate between each pair', () => {
    const seen: string[] = [];
    for (let i = 0; i < 260; i++) {
      const texture = stripTexture(i);
      if (texture !== seen[seen.length - 1]) seen.push(texture);
    }
    expect(seen).toEqual([
      'bg_downtown_road',
      'bg_downtown_to_harbor',
      'bg_harbor_road',
      'bg_harbor_to_highway',
      'bg_highway_road',
      'bg_highway_to_downtown',
      'bg_downtown_road',
      'bg_downtown_to_harbor',
      'bg_harbor_road',
      'bg_harbor_to_highway',
      'bg_highway_road',
      'bg_highway_to_downtown',
      'bg_downtown_road',
    ]);
  });

  it('puts every gate within half a strip of its 1,000 m mark', () => {
    const runnerM = (STRIP_PX - TUNING.RUNNER_SCREEN_Y) / TUNING.PIXELS_PER_METER;
    for (let n = 1; n <= 12; n++) {
      const reachedAtM = (gateStrip(n) + 0.5) * STRIP_M - runnerM;
      expect(Math.abs(reachedAtM - n * TUNING.BIOME_LENGTH_M)).toBeLessThanOrEqual(STRIP_M / 2);
    }
  });
});
