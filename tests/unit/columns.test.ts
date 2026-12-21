import { describe, expect, it } from 'vitest';
import { columns, stackTops } from '../../src/view/ui/columns';
import { viewFrame } from '../../src/view/viewport';

describe('menu columns (design board "Menu anchors")', () => {
  it('splits into two columns from 1,088 units', () => {
    expect(columns(viewFrame(1080, 960))).toMatchObject({ two: false, leftX: 20, endX: 520 });
    const wide = columns(viewFrame(1708, 960));
    expect(wide).toMatchObject({ two: true, leftX: -254, rightX: 294, endX: 794 });
  });

  it('shares free space between the gaps, then centres the stack', () => {
    // Missions on a square window, as drawn: 128 to 924.
    const heights = [150, 23, 132, 132, 132, 100];
    const tops = stackTops(heights, 104, 940, 24);
    expect(tops[0]).toBeGreaterThanOrEqual(104);
    expect((tops[5] ?? 0) + 100).toBeLessThanOrEqual(940);
    for (let i = 1; i < tops.length; i++) {
      expect((tops[i] ?? 0) - (tops[i - 1] ?? 0) - (heights[i - 1] ?? 0)).toBe(24);
    }
  });

  it('fits the tightest screen, Shop Upgrades, in the shortest window', () => {
    const heights = [80, ...Array<number>(7).fill(100)];
    const tops = stackTops(heights, 104, 940, 16);
    expect(tops[0]).toBe(104);
    expect((tops[7] ?? 0) + 100).toBe(940);
  });
});
