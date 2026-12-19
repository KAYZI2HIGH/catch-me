import type { ObstacleType } from '../state';
import { OBSTACLES, RANK_BUST_THRESHOLDS } from '../tuning';

const ALL_TYPES = Object.keys(OBSTACLES) as ObstacleType[];

/** GDD §9.3: rank 1–6 from lifetime busts. */
export function rankFor(lifetimeBusts: number): number {
  let rank = 1;
  RANK_BUST_THRESHOLDS.forEach((minBusts, i) => {
    if (lifetimeBusts >= minBusts) rank = i + 1;
  });
  return rank;
}

/** Obstacles unlocked at a rank, in tray (rank) order. */
export function unlockedObstaclesFor(rank: number): ObstacleType[] {
  return ALL_TYPES.filter((type) => OBSTACLES[type].unlockRank <= rank);
}

/** Lifetime busts needed for the next rank, or null at the top rank. */
export function nextRankBusts(lifetimeBusts: number): number | null {
  return RANK_BUST_THRESHOLDS[rankFor(lifetimeBusts)] ?? null;
}

/** Share of the way from this rank to the next, 0 to 1 (1 at the top rank). */
export function rankProgress(lifetimeBusts: number): number {
  const next = nextRankBusts(lifetimeBusts);
  if (next === null) return 1;
  const from = RANK_BUST_THRESHOLDS[rankFor(lifetimeBusts) - 1] ?? 0;
  return (lifetimeBusts - from) / (next - from);
}
