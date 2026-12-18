/**
 * In-run HUD geometry from the design handoff (board 23), logical px on 540 × 960.
 * Rects are top-left x, y. Shared by GameHud (drawing) and placement (tap-blocking) so
 * the two cannot drift apart. Phaser-free so it can be unit tested.
 */
export const HUD_LAYOUT = {
  PAUSE: { x: 8, y: 8, w: 80, h: 80, tile: 64 },
  SCORE: { x: 110, y: 10, w: 320, h: 60, cy: 40 },
  COINS: { x: 432, y: 18, w: 100, h: 44 },
  HEAT: { x: 180, y: 72, w: 180, h: 40, cy: 92, pips: 5, pipD: 28 },
  GAP_METER: { x: 17, y: 143, w: 30, h: 414, zeroY: 536, fullY: 164 },
  HOLD_SLOT: { x: 434, y: 650, w: 100, h: 100, cx: 484, cy: 700, circleD: 88 },
  TRAY: { x0: 10, step: 88, y: 790, size: 80, selectedRise: 10, slots: 6 },
  COST_PILL: { w: 42, h: 26 },
  CHAOS_BAR: { x: 10, y: 878, w: 520, h: 30 },
  CHASER_ARROW: { y: 914, size: 44 },
} as const;

/** Tray slots left to right, in GDD §7.8 rank order. */
export const TRAY_ORDER = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'] as const;

/** Tray slot under a tap (its 80 px tile, raised or not), or -1 for the gaps between. */
export function trayIndexAt(x: number, y: number): number {
  const { x0, step, y: top, size, selectedRise, slots } = HUD_LAYOUT.TRAY;
  if (y < top - selectedRise || y > top + size) return -1;
  const index = Math.floor((x - x0) / step);
  const inTile = x - x0 - index * step <= size;
  return index >= 0 && index < slots && inTile ? index : -1;
}

/** The hold slot's touch area is its 100 px square. */
export function isHoldSlotTap(x: number, y: number): boolean {
  const r = HUD_LAYOUT.HOLD_SLOT;
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Taps at or above this y hit the top HUD (pause, score, coins, heat meter). */
export const TOP_HUD_BOTTOM_Y = HUD_LAYOUT.HEAT.y + HUD_LAYOUT.HEAT.h;
/** Taps at or below this y hit the tray, chaos bar or chaser arrow (a raised tray slot starts here). */
export const BOTTOM_HUD_TOP_Y = HUD_LAYOUT.TRAY.y - HUD_LAYOUT.TRAY.selectedRise;

export type HeatPip = 'off' | 'orange' | 'gold';

/**
 * Five pips fill orange for heat 1–5; from heat 6 they recolour gold from the left,
 * so heat 10+ shows five gold pips and the number label carries the exact value.
 */
export function heatPips(heat: number, out: HeatPip[] = []): HeatPip[] {
  const count = HUD_LAYOUT.HEAT.pips;
  const lit = Math.min(Math.max(0, heat), count);
  const gold = Math.min(Math.max(0, heat - count), count);
  out.length = count;
  for (let i = 0; i < count; i += 1) {
    out[i] = i < gold ? 'gold' : i < lit ? 'orange' : 'off';
  }
  return out;
}

/** Screen y for a gap value on the meter: 0 m at zeroY, 30 m at fullY (12.4 px/m). */
export function gapMeterY(gapM: number, escapeGapM: number): number {
  const ratio = Math.min(Math.max(gapM / escapeGapM, 0), 1);
  const { zeroY, fullY } = HUD_LAYOUT.GAP_METER;
  return zeroY - ratio * (zeroY - fullY);
}
