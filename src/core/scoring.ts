import { TUNING } from './tuning';

export function computeScore(
  distanceM: number,
  multiplier: number,
  coinsCollected: number,
  busts: number,
): number {
  return (
    Math.floor(distanceM) * multiplier +
    coinsCollected +
    busts * TUNING.BUST_SCORE_BONUS * multiplier
  );
}
