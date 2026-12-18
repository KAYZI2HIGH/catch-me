import type { Command, Lane } from '../core/state';
import { TUNING } from '../core/tuning';

const HUD_TOP_BOTTOM_Y = 110;
const HUD_BOTTOM_TOP_Y = 776;
const GAP_METER_RIGHT_X = 52;
const GAP_METER_TOP_Y = 140;
const GAP_METER_BOTTOM_Y = 560;
const HOLD_SLOT_LEFT_X = TUNING.LOGICAL_WIDTH_PX - 88;
const HOLD_SLOT_TOP_Y = 656;
const HOLD_SLOT_BOTTOM_Y = 744;
const CHASER_ARROW_TOP_Y = 744;
const CHASER_ARROW_BOTTOM_Y = 776;
const CHASER_ARROW_HALF_WIDTH = 20;

function isHudTap(x: number, y: number, runnerLane: Lane): boolean {
  const arrowX = TUNING.LANE_WIDTH_PX * runnerLane + TUNING.LANE_WIDTH_PX / 2;
  return (
    y <= HUD_TOP_BOTTOM_Y ||
    y >= HUD_BOTTOM_TOP_Y ||
    (x <= GAP_METER_RIGHT_X && y >= GAP_METER_TOP_Y && y <= GAP_METER_BOTTOM_Y) ||
    (x >= HOLD_SLOT_LEFT_X && y >= HOLD_SLOT_TOP_Y && y <= HOLD_SLOT_BOTTOM_Y) ||
    (Math.abs(x - arrowX) <= CHASER_ARROW_HALF_WIDTH &&
      y >= CHASER_ARROW_TOP_Y &&
      y <= CHASER_ARROW_BOTTOM_Y)
  );
}

export function createPlacementCommand(
  pointerX: number,
  pointerY: number,
  runnerLane: Lane = 1,
): Command | null {
  if (
    !Number.isFinite(pointerX) ||
    !Number.isFinite(pointerY) ||
    isHudTap(pointerX, pointerY, runnerLane)
  ) {
    return null;
  }

  const maxX = TUNING.LOGICAL_WIDTH_PX - 1;
  const x = Math.max(0, Math.min(maxX, pointerX));
  const lane = Math.floor(x / TUNING.LANE_WIDTH_PX) as Lane;

  return { kind: 'place', type: 'barrier', lane };
}
