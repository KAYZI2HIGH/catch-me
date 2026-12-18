import { nextRandom } from '../rng';
import type { Lane, ObstacleEntity, RunnerState } from '../state';
import { TUNING } from '../tuning';
import { NO_LANES, type ObstacleBehaviour } from './types';

const LATERAL_LANES_PER_S = TUNING.DOG_LATERAL_SPEED_MPS / TUNING.LANE_WIDTH_M;

/**
 * Stray dog: lands at the drop point, then moves sideways toward the Runner's lane at
 * 10 m/s, staying at that road position (DECISIONS 2026-12-18). It never causes a
 * stumble, so it blocks no lanes; within 2 m it spooks the Runner (see `findSpookingDog`).
 */
export const dog: ObstacleBehaviour = {
  forwardSpeedMps: 0,
  lanesAt: () => NO_LANES,
  advance: (obs, dt, runnerLane) => {
    const delta = runnerLane - obs.lanePos;
    if (delta === 0) return obs;
    const stepLanes = Math.min(Math.abs(delta), LATERAL_LANES_PER_S * dt);
    return { ...obs, lanePos: obs.lanePos + Math.sign(delta) * stepLanes };
  },
};

/** The Runner's sideways position in lane units, sliding during a switch. */
export function runnerLanePos(runner: RunnerState): number {
  if (runner.switchTargetLane === null || runner.switchRemainingS <= 0) return runner.lane;
  const t = 1 - runner.switchRemainingS / TUNING.AI_SWITCH_DURATION_S;
  return runner.lane + (runner.switchTargetLane - runner.lane) * Math.min(Math.max(t, 0), 1);
}

export function findSpookingDog(
  obstacles: readonly ObstacleEntity[],
  runner: RunnerState,
  runnerDistanceM: number,
): ObstacleEntity | null {
  if (runner.spookRemainingS > 0) return null;
  const pos = runnerLanePos(runner);
  for (const obs of obstacles) {
    if (obs.type !== 'dog' || !obs.landed) continue;
    const dx = (obs.lanePos - pos) * TUNING.LANE_WIDTH_M;
    const dy = obs.distanceM - runnerDistanceM;
    if (dx * dx + dy * dy <= TUNING.DOG_SPOOK_DISTANCE_M * TUNING.DOG_SPOOK_DISTANCE_M) {
      return obs;
    }
  }
  return null;
}

/**
 * Forced shift to the nearest free lane away from the dog (GDD §7.8). "Away" is the way
 * the dog was moving; a dog that never moved sideways leaves both sides open. Returns
 * null when no adjacent lane exists on an allowed side.
 */
export function chooseSpookLane(
  dogObs: ObstacleEntity,
  runner: RunnerState,
  isLaneFree: (lane: Lane) => boolean,
  rngState: number,
): { lane: Lane | null; rngState: number } {
  const from = runner.switchTargetLane ?? runner.lane;
  const direction = Math.sign(from - dogObs.lane);
  const sides = direction === 0 ? [-1, 1] : [direction, -direction];
  const awaySide = sides[0] ?? 1;
  const candidates = sides
    .map((side) => from + side)
    .filter((lane): lane is Lane => lane >= 0 && lane <= 2);

  const free = candidates.filter((lane) => isLaneFree(lane));
  const pool = free.length > 0 ? free : candidates;
  if (pool.length === 0) return { lane: null, rngState };
  if (direction !== 0) {
    // Prefer the away side whenever it is in the pool.
    const away = pool.find((lane) => lane === from + awaySide);
    return { lane: away ?? pool[0] ?? null, rngState };
  }
  if (pool.length === 1) return { lane: pool[0] ?? null, rngState };
  const roll = nextRandom(rngState);
  return { lane: pool[roll.value < 0.5 ? 0 : 1] ?? null, rngState: roll.nextState };
}
