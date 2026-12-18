import { nextRandom } from '../rng';
import type { Lane, ObstacleEntity } from '../state';
import { TUNING } from '../tuning';
import { NO_LANES, SINGLE_LANE, type ObstacleBehaviour } from './types';

/** Lane occupied at crossing progress p (0..1), counted from the entry edge. */
export function scooterLaneAt(side: -1 | 0 | 1, progress: number): Lane | null {
  if (progress < 0 || progress >= 1 || side === 0) return null;
  const fromEdge = Math.min(2, Math.floor(progress * 3));
  return (side < 0 ? fromEdge : 2 - fromEdge) as Lane;
}

/**
 * Scooter: tall, crosses all 3 lanes at the drop point in 1.2 s after a 0.6 s telegraph
 * (the telegraph uses `dropRemainingS`). Counter: brake or timing. Stumble 1.5 s.
 */
export const scooter: ObstacleBehaviour = {
  forwardSpeedMps: 0,
  lanesAt: (obs, inS) => {
    const lane = scooterLaneAt(obs.side, obs.progress + inS / TUNING.SCOOTER_CROSS_S);
    return lane === null ? NO_LANES : (SINGLE_LANE[lane] ?? NO_LANES);
  },
  advance: (obs, dt) => {
    const progress = obs.progress + dt / TUNING.SCOOTER_CROSS_S;
    return progress >= 1 ? null : { ...obs, progress };
  },
};

/** Enters from the edge nearest the tapped lane; centre lane: seeded RNG picks the side. */
export function chooseScooterSide(
  tappedLane: Lane,
  rngState: number,
): { side: -1 | 1; rngState: number } {
  if (tappedLane === 0) return { side: -1, rngState };
  if (tappedLane === 2) return { side: 1, rngState };
  const roll = nextRandom(rngState);
  return { side: roll.value < 0.5 ? -1 : 1, rngState: roll.nextState };
}

export function isScooter(obs: ObstacleEntity): boolean {
  return obs.type === 'scooter';
}
