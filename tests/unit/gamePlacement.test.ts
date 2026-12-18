import { describe, expect, it } from 'vitest';
import { TUNING } from '../../src/core/tuning';
import { createPlacementCommand, resolveTap } from '../../src/view/placement';
import { gapMeterY, heatPips } from '../../src/view/ui/hudLayout';

const place = (lane: number) => ({ kind: 'place', type: 'barrier', lane });

describe('gameplay pointer placement', () => {
  it('maps road taps to a lane at the fixed deployment distance', () => {
    expect(createPlacementCommand(0, 113)).toEqual(place(0));
    expect(createPlacementCommand(180, 480)).toEqual(place(1));
    expect(createPlacementCommand(539, 600)).toEqual(place(2));
    // The chaser arrow moved into the tray band, so the road above the tray is open.
    expect(createPlacementCommand(270, 779)).toEqual(place(1));
    // Just outside the gap meter (x 17-47) and the hold slot (x 434-534, y 650-750).
    expect(createPlacementCommand(48, 300)).toEqual(place(0));
    expect(createPlacementCommand(433, 700)).toEqual(place(2));
  });

  it('ignores HUD taps and invalid pointer coordinates', () => {
    expect(createPlacementCommand(270, 40)).toBeNull(); // score
    expect(createPlacementCommand(270, 112)).toBeNull(); // heat meter bottom edge
    expect(createPlacementCommand(30, 300)).toBeNull(); // gap meter
    expect(createPlacementCommand(500, 700)).toBeNull(); // hold slot
    expect(createPlacementCommand(270, 780)).toBeNull(); // raised tray slot
    expect(createPlacementCommand(270, 936)).toBeNull(); // chaser arrow
    expect(createPlacementCommand(Number.NaN, 300)).toBeNull();
  });
});

describe('HUD layout helpers', () => {
  it('fills heat pips orange to 5, then recolours them gold from the left', () => {
    expect(heatPips(0)).toEqual(['off', 'off', 'off', 'off', 'off']);
    expect(heatPips(3)).toEqual(['orange', 'orange', 'orange', 'off', 'off']);
    expect(heatPips(5)).toEqual(['orange', 'orange', 'orange', 'orange', 'orange']);
    expect(heatPips(7)).toEqual(['gold', 'gold', 'orange', 'orange', 'orange']);
    expect(heatPips(10)).toEqual(['gold', 'gold', 'gold', 'gold', 'gold']);
    expect(heatPips(16)).toEqual(['gold', 'gold', 'gold', 'gold', 'gold']);
  });

  it('maps the gap meter at 12.4 px per metre from y 536 (0 m) to y 164 (30 m)', () => {
    expect(gapMeterY(0, TUNING.ESCAPE_GAP_M)).toBe(536);
    expect(gapMeterY(10, TUNING.ESCAPE_GAP_M)).toBeCloseTo(536 - 124);
    expect(gapMeterY(30, TUNING.ESCAPE_GAP_M)).toBe(164);
    expect(gapMeterY(45, TUNING.ESCAPE_GAP_M)).toBe(164);
  });
});

describe('tap routing', () => {
  it('places the selected obstacle on a road tap', () => {
    expect(resolveTap(270, 400, 'van')).toEqual({
      kind: 'command',
      command: { kind: 'place', type: 'van', lane: 1 },
    });
  });

  it('selects a tray slot, including the raised part of a slot', () => {
    expect(resolveTap(50, 830, 'barrier')).toEqual({ kind: 'select', type: 'barrier' });
    expect(resolveTap(10 + 88 * 3 + 40, 782, 'barrier')).toEqual({ kind: 'select', type: 'dog' });
    expect(resolveTap(10 + 88 * 5 + 40, 830, 'barrier')).toEqual({
      kind: 'select',
      type: 'barrel',
    });
  });

  it('uses the held power-up from the hold slot', () => {
    expect(resolveTap(484, 700, 'barrier')).toEqual({
      kind: 'command',
      command: { kind: 'usePowerUp' },
    });
  });

  it('ignores the chaos bar, chaser arrow and the space right of the last slot', () => {
    expect(resolveTap(270, 893, 'barrier')).toEqual({ kind: 'none' });
    expect(resolveTap(270, 936, 'barrier')).toEqual({ kind: 'none' });
    expect(resolveTap(535, 830, 'barrier')).toEqual({ kind: 'none' });
  });
});
