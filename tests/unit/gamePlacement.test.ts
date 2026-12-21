import { describe, expect, it } from 'vitest';
import { TUNING } from '../../src/core/tuning';
import { dropLaneAt, resolveTap } from '../../src/view/placement';
import { gapMeterY, heatPips, hudLayout } from '../../src/view/ui/hudLayout';
import { viewFrame } from '../../src/view/viewport';

const phone = hudLayout(viewFrame(540, 960));
const tall = hudLayout(viewFrame(540, 1169));
const tablet = hudLayout(viewFrame(720, 960));
const square = hudLayout(viewFrame(960, 960));

describe('gameplay pointer placement', () => {
  it('maps road taps to a lane in every window shape', () => {
    for (const hud of [phone, tall, tablet, square]) {
      expect(dropLaneAt(90, 600, hud)).toBe(0);
      expect(dropLaneAt(180, 480, hud)).toBe(1);
      expect(dropLaneAt(270, 779, hud)).toBe(1);
      expect(dropLaneAt(539, 600, hud)).toBe(2);
    }
  });

  it('ignores the score group, the tray band and anything off the road', () => {
    for (const hud of [phone, tall, tablet, square]) {
      expect(dropLaneAt(270, 112, hud)).toBeNull();
      expect(dropLaneAt(270, -60, hud)).toBeNull(); // street above the play area on a tall phone
      expect(dropLaneAt(270, 780, hud)).toBeNull(); // raised tray slot
      expect(dropLaneAt(270, 936, hud)).toBeNull(); // chaser arrow
      expect(dropLaneAt(-1, 400, hud)).toBeNull(); // pavement
      expect(dropLaneAt(540, 400, hud)).toBeNull();
      expect(dropLaneAt(Number.NaN, 300, hud)).toBeNull();
    }
  });

  it('frees the road under the pieces that move beside it', () => {
    expect(dropLaneAt(30, 300, phone)).toBeNull(); // gap meter
    expect(dropLaneAt(500, 700, phone)).toBeNull(); // hold slot
    expect(dropLaneAt(30, 300, tablet)).toBe(0);
    expect(dropLaneAt(500, 700, tablet)).toBeNull();
    expect(dropLaneAt(30, 300, square)).toBe(0);
    expect(dropLaneAt(500, 700, square)).toBe(2);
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
    expect(resolveTap(270, 400, 'van', phone)).toEqual({
      kind: 'command',
      command: { kind: 'place', type: 'van', lane: 1 },
    });
  });

  it('selects a tray slot, including the raised part of a slot', () => {
    expect(resolveTap(50, 830, 'barrier', phone)).toEqual({ kind: 'select', type: 'barrier' });
    expect(resolveTap(10 + 88 * 3 + 40, 782, 'barrier', phone)).toEqual({
      kind: 'select',
      type: 'dog',
    });
    expect(resolveTap(10 + 88 * 5 + 40, 830, 'barrier', phone)).toEqual({
      kind: 'select',
      type: 'barrel',
    });
  });

  it('uses the held power-up from the hold slot', () => {
    expect(resolveTap(484, 700, 'barrier', phone)).toEqual({
      kind: 'command',
      command: { kind: 'usePowerUp' },
    });
  });

  it('finds the hold slot beside the road in a wide window', () => {
    expect(resolveTap(610, 700, 'barrier', square)).toEqual({
      kind: 'command',
      command: { kind: 'usePowerUp' },
    });
    expect(resolveTap(610, 700, 'barrier', phone)).toEqual({ kind: 'none' });
  });

  it('ignores the chaos bar, chaser arrow and the space right of the last slot', () => {
    expect(resolveTap(270, 893, 'barrier', phone)).toEqual({ kind: 'none' });
    expect(resolveTap(270, 936, 'barrier', phone)).toEqual({ kind: 'none' });
    expect(resolveTap(535, 830, 'barrier', phone)).toEqual({ kind: 'none' });
  });
});
