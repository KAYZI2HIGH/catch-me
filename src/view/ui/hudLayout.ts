import type { ViewFrame } from '../viewport';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface HudLayout {
  readonly frame: ViewFrame;
  /** 80 px touch area around a 64 px tile. */
  readonly PAUSE: Box;
  /** Centre of the score and its multiplier chip. */
  readonly SCORE: { readonly cx: number; readonly cy: number };
  readonly HEAT: Box;
  readonly COINS: Box;
  readonly NET: { readonly cx: number; readonly cy: number; readonly size: number };
  readonly GAP_METER: Box;
  readonly HOLD_SLOT: Box & { readonly cx: number; readonly cy: number; readonly circleD: number };
}

export const HEAT_PIPS = 5;
const GAP_ZERO_Y = 536;
const GAP_FULL_Y = 164;
const ROAD_W = 540;

/** Pieces that stay on the road in every window. Road units, like everything here. */
export const TRAY = { x0: 10, step: 88, y: 790, size: 80, selectedRise: 10, slots: 6 } as const;
export const CHAOS_BAR = { x: 10, y: 878, w: 520, h: 34 } as const;
export const CHASER_ARROW = { y: 916, size: 44 } as const;

/**
 * In-run HUD positions from the design board "HUD anchors": wide windows move pieces from the road
 * to the pavement beside it; tall ones lift the top group above the play area. Shared by the HUD
 * (drawing) and placement (tap-blocking) so the two cannot drift apart. Phaser-free for tests.
 */
export function hudLayout(frame: ViewFrame): HudLayout {
  const top = frame.top + frame.safeTop;
  const wide = frame.mode === 'wide';
  const meterX = wide ? -117 : frame.mode === 'medium' ? -65 : 17;
  const holdX = wide ? ROAD_W + 70 : 484;
  return {
    frame,
    PAUSE: { x: wide ? -100 : 8, y: top + 8, w: 80, h: 80 },
    SCORE: { cx: wide ? 174 : 270, cy: top + 40 },
    // Five flames, then the heat number inside the same pill.
    HEAT: wide ? { x: 330, y: top + 20, w: 220, h: 40 } : { x: 160, y: top + 72, w: 220, h: 40 },
    COINS: { x: wide ? ROAD_W + 20 : 432, y: top + 18, w: 100, h: 44 },
    NET: wide ? { cx: ROAD_W + 70, cy: top + 100, size: 52 } : { cx: 92, cy: 142, size: 52 },
    GAP_METER: { x: meterX, y: 143, w: 30, h: 414 },
    HOLD_SLOT: { x: holdX - 50, y: 650, w: 100, h: 100, cx: holdX, cy: 700, circleD: 88 },
  };
}

/** Tray slots left to right, in GDD §7.8 rank order. */
export const TRAY_ORDER = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'] as const;

/** Tray slot under a tap (its 80 px tile, raised or not), or -1 for the gaps between. */
export function trayIndexAt(x: number, y: number): number {
  const { x0, step, y: top, size, selectedRise, slots } = TRAY;
  if (y < top - selectedRise || y > top + size) return -1;
  const index = Math.floor((x - x0) / step);
  const inTile = x - x0 - index * step <= size;
  return index >= 0 && index < slots && inTile ? index : -1;
}

/** Taps at or above this y are not road taps: the score group is there, or the street above it. */
export const TOP_HUD_BOTTOM_Y = 112;
/** Taps at or below this y hit the tray, chaos bar or chaser arrow (a raised tray slot starts here). */
export const BOTTOM_HUD_TOP_Y = TRAY.y - TRAY.selectedRise;

export type HeatPip = 'off' | 'orange' | 'gold';

/**
 * Five pips fill orange for heat 1–5; from heat 6 they recolour gold from the left,
 * so heat 10+ shows five gold pips and the number label carries the exact value.
 */
export function heatPips(heat: number, out: HeatPip[] = []): HeatPip[] {
  const count = HEAT_PIPS;
  const lit = Math.min(Math.max(0, heat), count);
  const gold = Math.min(Math.max(0, heat - count), count);
  out.length = count;
  for (let i = 0; i < count; i += 1) {
    out[i] = i < gold ? 'gold' : i < lit ? 'orange' : 'off';
  }
  return out;
}

/** Screen y for a gap value on the meter: 0 m at y 536, 30 m at y 164 (12.4 px/m). */
export function gapMeterY(gapM: number, escapeGapM: number): number {
  const ratio = Math.min(Math.max(gapM / escapeGapM, 0), 1);
  return GAP_ZERO_Y - ratio * (GAP_ZERO_Y - GAP_FULL_Y);
}
