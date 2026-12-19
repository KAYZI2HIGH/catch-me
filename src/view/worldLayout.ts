import { runnerLanePos } from '../core/obstacles/dog';
import type { ObstacleEntity, ObstacleType, RunnerState } from '../core/state';
import { TUNING } from '../core/tuning';

/** Placeholder sizes in px from docs/ASSETS.md (design handoff frames). */
export const OBSTACLE_FRAME_PX: Record<ObstacleType, { w: number; h: number }> = {
  barrier: { w: 168, h: 64 },
  oil: { w: 156, h: 116 },
  van: { w: 344, h: 232 },
  dog: { w: 80, h: 112 },
  scooter: { w: 144, h: 92 },
  barrel: { w: 84, h: 84 },
};

/** GDD §13.0.1 / design decision 8: the bark is a cosmetic tell at 3 m; the spook stays at 2 m. */
export const DOG_BARK_TELL_M = 3;

/** Scooter warning arrow sits this far in from the screen edge (obs_scooter_warn is 136 px wide). */
export const SCOOTER_WARN_INSET_PX = 68;

/** Screen y of something `aheadM` metres in front of the Runner. */
export function worldY(aheadM: number): number {
  return TUNING.RUNNER_SCREEN_Y - aheadM * TUNING.PIXELS_PER_METER;
}

/** Centre x for a lane position in lane units (0 = lane 0 centre, fractional for the dog). */
export function lanePosX(lanePos: number): number {
  return TUNING.LANE_WIDTH_PX * lanePos + TUNING.LANE_WIDTH_PX / 2;
}

/** Centre x of an obstacle's body: the van spans two lanes, the scooter crosses the road. */
export function obstacleX(obs: ObstacleEntity): number {
  switch (obs.type) {
    case 'van':
      return lanePosX(obs.lane2 === null ? obs.lane : (obs.lane + obs.lane2) / 2);
    case 'dog':
      return lanePosX(obs.lanePos);
    case 'scooter': {
      // Starts just off the entry edge and leaves past the far edge as progress goes 0 → 1.
      const w = OBSTACLE_FRAME_PX.scooter.w;
      const span = TUNING.LOGICAL_WIDTH_PX + w;
      const fromLeft = -w / 2 + obs.progress * span;
      return obs.side < 0 ? fromLeft : TUNING.LOGICAL_WIDTH_PX - fromLeft;
    }
    default:
      return lanePosX(obs.lane);
  }
}

/** Where the scooter's warning arrow sits during its telegraph. */
export function scooterWarnX(side: -1 | 0 | 1): number {
  return side < 0 ? SCOOTER_WARN_INSET_PX : TUNING.LOGICAL_WIDTH_PX - SCOOTER_WARN_INSET_PX;
}

export function isDogBarking(
  obs: ObstacleEntity,
  runner: RunnerState,
  runnerDistanceM: number,
): boolean {
  if (obs.type !== 'dog' || !obs.landed) return false;
  const dx = (obs.lanePos - runnerLanePos(runner)) * TUNING.LANE_WIDTH_M;
  const dy = obs.distanceM - runnerDistanceM;
  return dx * dx + dy * dy <= DOG_BARK_TELL_M * DOG_BARK_TELL_M;
}
