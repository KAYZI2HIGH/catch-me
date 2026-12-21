import type { Command, Lane, ObstacleType } from '../core/state';
import { TUNING } from '../core/tuning';
import {
  BOTTOM_HUD_TOP_Y,
  TOP_HUD_BOTTOM_Y,
  TRAY_ORDER,
  trayIndexAt,
  type Box,
  type HudLayout,
} from './ui/hudLayout';

/** What a tap on the Game scene means. Only `command` reaches the simulation. */
export type TapAction =
  { kind: 'command'; command: Command } | { kind: 'select'; type: ObstacleType } | { kind: 'none' };

const NONE: TapAction = { kind: 'none' };

function inside(x: number, y: number, box: Box): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

/** Lane whose drop zone is at this point of the road, or null for the HUD and the pavement. */
export function dropLaneAt(x: number, y: number, hud: HudLayout): Lane | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (x < 0 || x >= TUNING.LOGICAL_WIDTH_PX) return null;
  if (y <= TOP_HUD_BOTTOM_Y || y >= BOTTOM_HUD_TOP_Y) return null;
  if (inside(x, y, hud.GAP_METER) || inside(x, y, hud.HOLD_SLOT)) return null;
  return Math.floor(x / TUNING.LANE_WIDTH_PX) as Lane;
}

/**
 * Tray tap selects, hold-slot tap uses the power-up (GDD §7.11), road tap drops the selected
 * obstacle in that lane at the fixed 13 m point (GDD §7.5). Coordinates are road units.
 */
export function resolveTap(
  x: number,
  y: number,
  selected: ObstacleType,
  hud: HudLayout,
): TapAction {
  const type = TRAY_ORDER[trayIndexAt(x, y)];
  if (type !== undefined) return { kind: 'select', type };
  if (inside(x, y, hud.HOLD_SLOT)) return { kind: 'command', command: { kind: 'usePowerUp' } };
  const lane = dropLaneAt(x, y, hud);
  return lane === null
    ? NONE
    : { kind: 'command', command: { kind: 'place', type: selected, lane } };
}
