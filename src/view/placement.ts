import type { Command, Lane, ObstacleType } from '../core/state';
import { TUNING } from '../core/tuning';
import {
  BOTTOM_HUD_TOP_Y,
  HUD_LAYOUT,
  isHoldSlotTap,
  TOP_HUD_BOTTOM_Y,
  TRAY_ORDER,
  trayIndexAt,
} from './ui/hudLayout';

/** What a tap on the Game scene means. Only `command` reaches the simulation. */
export type TapAction =
  { kind: 'command'; command: Command } | { kind: 'select'; type: ObstacleType } | { kind: 'none' };

const NONE: TapAction = { kind: 'none' };

function insideRect(
  x: number,
  y: number,
  rect: { x: number; y: number; w: number; h: number },
): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** The chaser arrow sits inside the bottom HUD band, so it needs no zone of its own. */
function isHudTap(x: number, y: number): boolean {
  return (
    y <= TOP_HUD_BOTTOM_Y ||
    y >= BOTTOM_HUD_TOP_Y ||
    insideRect(x, y, HUD_LAYOUT.GAP_METER) ||
    isHoldSlotTap(x, y)
  );
}

/** A road tap drops `type` in the tapped lane at the fixed 13 m point (GDD §7.5). */
export function createPlacementCommand(
  pointerX: number,
  pointerY: number,
  type: ObstacleType = 'barrier',
): Command | null {
  if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY) || isHudTap(pointerX, pointerY)) {
    return null;
  }
  const maxX = TUNING.LOGICAL_WIDTH_PX - 1;
  const x = Math.max(0, Math.min(maxX, pointerX));
  const lane = Math.floor(x / TUNING.LANE_WIDTH_PX) as Lane;
  return { kind: 'place', type, lane };
}

/** Tray tap selects, hold-slot tap uses the power-up (GDD §7.11), road tap places. */
export function resolveTap(pointerX: number, pointerY: number, selected: ObstacleType): TapAction {
  if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) return NONE;
  const slot = trayIndexAt(pointerX, pointerY);
  const type = TRAY_ORDER[slot];
  if (type !== undefined) return { kind: 'select', type };
  if (isHoldSlotTap(pointerX, pointerY)) {
    return { kind: 'command', command: { kind: 'usePowerUp' } };
  }
  const command = createPlacementCommand(pointerX, pointerY, selected);
  return command ? { kind: 'command', command } : NONE;
}
