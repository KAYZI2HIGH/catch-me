import { OBSTACLE_BEHAVIOURS } from './obstacles';
import type { Lane, ObstacleEntity, RunnerState } from './state';
import { OBSTACLES, TUNING } from './tuning';

export interface CollisionHit {
  obs: ObstacleEntity;
  trap: boolean;
}

/**
 * True when the obstacle's body passed over the Runner's position during this step.
 * Uses positions relative to the Runner so moving obstacles (van, barrel) are swept too.
 */
export function sweptOverlap(
  obs: ObstacleEntity,
  prevRunnerM: number,
  nextRunnerM: number,
  dt: number,
): boolean {
  const half = OBSTACLES[obs.type].hitHalfM;
  const prevObsM = obs.distanceM - OBSTACLE_BEHAVIOURS[obs.type].forwardSpeedMps * dt;
  const relPrev = prevObsM - prevRunnerM;
  const relNow = obs.distanceM - nextRunnerM;
  return Math.min(relPrev, relNow) <= half && Math.max(relPrev, relNow) >= -half;
}

function blocksLane(obs: ObstacleEntity, lane: Lane): boolean {
  return obs.landed && OBSTACLE_BEHAVIOURS[obs.type].lanesAt(obs, 0).includes(lane);
}

function laneThreatened(
  obstacles: readonly ObstacleEntity[],
  lane: Lane,
  minM: number,
  maxM: number,
  ignoreId: number,
): boolean {
  for (const obs of obstacles) {
    if (
      obs.id !== ignoreId &&
      obs.distanceM >= minM &&
      obs.distanceM <= maxM &&
      blocksLane(obs, lane)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * First obstacle the Runner runs into this step, or null. Jumping clears only low
 * obstacles (GDD §7.9); stun and post-stumble immunity clear everything.
 * Trap (GDD §7.6): he changed lane within the last second and both other lanes are threatened.
 */
export function findCollision(
  obstacles: readonly ObstacleEntity[],
  runner: RunnerState,
  prevRunnerM: number,
  nextRunnerM: number,
  dt: number,
  clockS: number,
  lookaheadM: number,
): CollisionHit | null {
  if (runner.stunRemainingS > 0 || runner.immunityRemainingS > 0) return null;
  const airborne = runner.jumpRemainingS > 0;

  for (const obs of obstacles) {
    if (!blocksLane(obs, runner.lane)) continue;
    if (airborne && OBSTACLES[obs.type].height === 'low') continue;
    // Already slipping: more oil does not extend the slip.
    if (obs.type === 'oil' && runner.slipRemainingS > 0) continue;
    if (!sweptOverlap(obs, prevRunnerM, nextRunnerM, dt)) continue;

    const recentSwitch = clockS - runner.lastLaneChangeAtS <= TUNING.TRAP_STUMBLE_WINDOW_S;
    let bothBlocked = true;
    for (let lane = 0 as Lane; lane <= 2; lane = (lane + 1) as Lane) {
      if (lane === runner.lane) continue;
      if (!laneThreatened(obstacles, lane, prevRunnerM - 1, nextRunnerM + lookaheadM, obs.id)) {
        bothBlocked = false;
        break;
      }
    }
    return { obs, trap: recentSwitch && bothBlocked };
  }
  return null;
}

/** Runner state after a hit. Oil slips (no stun); every other obstacle stuns. */
export function applyHit(runner: RunnerState, obs: ObstacleEntity): RunnerState {
  if (obs.type === 'oil') {
    return { ...runner, slipRemainingS: TUNING.OIL_DURATION_S };
  }
  return {
    ...runner,
    stunRemainingS: OBSTACLES[obs.type].stunDurationS,
    rampRemainingS: 0,
    switchTargetLane: null,
    switchRemainingS: 0,
  };
}

/** Lane is free when nothing blocks it close to the Runner right now (dog spook target). */
export function isLaneClearNear(
  obstacles: readonly ObstacleEntity[],
  lane: Lane,
  runnerM: number,
): boolean {
  for (const obs of obstacles) {
    if (!blocksLane(obs, lane)) continue;
    if (
      Math.abs(obs.distanceM - runnerM) <=
      OBSTACLES[obs.type].hitHalfM + TUNING.DOG_SPOOK_DISTANCE_M
    ) {
      return false;
    }
  }
  return true;
}
