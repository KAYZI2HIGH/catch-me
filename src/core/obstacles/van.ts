import { nextRandom } from '../rng';
import type { Lane, ObstacleEntity } from '../state';
import { OBSTACLES } from '../tuning';
import { lanePair, NO_LANES, type ObstacleBehaviour } from './types';

/** Van: tall, 2 lanes, drives forward at 4 m/s. Cannot be jumped. Stumble 1.5 s. */
export const van: ObstacleBehaviour = {
  forwardSpeedMps: OBSTACLES.van.speedMps,
  lanesAt: (obs) => (obs.lane2 === null ? NO_LANES : lanePair(obs.lane, obs.lane2)),
  advance: (obs, dt) => ({ ...obs, distanceM: obs.distanceM + OBSTACLES.van.speedMps * dt }),
};

/**
 * Second lane: the tapped lane's neighbour closest to the Runner's lane. If the tapped
 * lane is the Runner's centre lane, the seeded RNG picks the side (DECISIONS 2026-12-18).
 */
export function chooseVanSecondLane(
  tappedLane: Lane,
  runnerLane: Lane,
  rngState: number,
): { lane2: Lane; rngState: number } {
  if (tappedLane !== runnerLane) {
    return { lane2: (tappedLane + Math.sign(runnerLane - tappedLane)) as Lane, rngState };
  }
  if (tappedLane !== 1) {
    return { lane2: 1, rngState };
  }
  const roll = nextRandom(rngState);
  return { lane2: roll.value < 0.5 ? 0 : 2, rngState: roll.nextState };
}

export function isVan(obs: ObstacleEntity): boolean {
  return obs.type === 'van';
}
