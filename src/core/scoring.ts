import { TUNING } from './tuning';

/**
 * GDD §8: Score = floor(distance) × M + coins + busts × 150 × M. Points are added as they
 * are earned, with M at that moment, so Double Score doubles only what it covers.
 */
export function distancePoints(prevDistanceM: number, nextDistanceM: number, m: number): number {
  return (Math.floor(nextDistanceM) - Math.floor(prevDistanceM)) * m;
}

export function bustPoints(m: number): number {
  return TUNING.BUST_SCORE_BONUS * m;
}
