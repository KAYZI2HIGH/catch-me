import type { Command, Lane } from '../core/state';
import { TUNING } from '../core/tuning';
import { BOTTOM_HUD_TOP_Y, HUD_LAYOUT, TOP_HUD_BOTTOM_Y } from './ui/hudLayout';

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
    insideRect(x, y, HUD_LAYOUT.HOLD_SLOT)
  );
}

export function createPlacementCommand(pointerX: number, pointerY: number): Command | null {
  if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY) || isHudTap(pointerX, pointerY)) {
    return null;
  }

  const maxX = TUNING.LOGICAL_WIDTH_PX - 1;
  const x = Math.max(0, Math.min(maxX, pointerX));
  const lane = Math.floor(x / TUNING.LANE_WIDTH_PX) as Lane;

  return { kind: 'place', type: 'barrier', lane };
}
