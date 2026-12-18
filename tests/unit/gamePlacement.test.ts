import { describe, expect, it } from 'vitest';
import { createPlacementCommand } from '../../src/view/placement';

describe('gameplay pointer placement', () => {
  it('maps road taps to a lane at the fixed deployment distance', () => {
    expect(createPlacementCommand(0, 111)).toEqual({
      kind: 'place',
      type: 'barrier',
      lane: 0,
    });
    expect(createPlacementCommand(180, 480)).toEqual({
      kind: 'place',
      type: 'barrier',
      lane: 1,
    });
    expect(createPlacementCommand(539, 600)).toEqual({
      kind: 'place',
      type: 'barrier',
      lane: 2,
    });
  });

  it('ignores HUD taps and invalid pointer coordinates', () => {
    expect(createPlacementCommand(270, 40)).toBeNull();
    expect(createPlacementCommand(20, 300)).toBeNull();
    expect(createPlacementCommand(500, 700)).toBeNull();
    expect(createPlacementCommand(270, 760, 1)).toBeNull();
    expect(createPlacementCommand(270, 800)).toBeNull();
    expect(createPlacementCommand(Number.NaN, 300)).toBeNull();
  });
});
