import type { Lane, ObstacleEntity, RunnerState } from '../state';
import { TUNING } from '../tuning';

export interface BarrierHitResult {
  hitObstacleId: number | null;
  trap: boolean;
}

function hasThreatInLane(
  obstacles: readonly ObstacleEntity[],
  lane: Lane,
  minDistanceM: number,
  maxDistanceM: number,
  ignoreId: number,
): boolean {
  for (const obs of obstacles) {
    if (
      obs.id !== ignoreId &&
      obs.landed &&
      obs.lane === lane &&
      obs.distanceM >= minDistanceM &&
      obs.distanceM <= maxDistanceM
    ) {
      return true;
    }
  }
  return false;
}

export function resolveBarrierCollision(
  obstacles: readonly ObstacleEntity[],
  runner: RunnerState,
  prevDistanceM: number,
  nextDistanceM: number,
  clockS: number,
  lookaheadM: number,
): BarrierHitResult {
  if (runner.stunRemainingS > 0 || runner.immunityRemainingS > 0 || runner.jumpRemainingS > 0) {
    return { hitObstacleId: null, trap: false };
  }

  const minSweep = prevDistanceM - TUNING.BARRIER_HITBOX_HALF_M;
  const maxSweep = nextDistanceM + TUNING.BARRIER_HITBOX_HALF_M;

  for (const obs of obstacles) {
    if (
      obs.landed &&
      obs.type === 'barrier' &&
      obs.lane === runner.lane &&
      obs.distanceM >= minSweep &&
      obs.distanceM <= maxSweep
    ) {
      const recentSwitch = clockS - runner.lastLaneChangeAtS <= TUNING.TRAP_STUMBLE_WINDOW_S;
      const otherLanes: Lane[] = ([0, 1, 2] as const).filter((l) => l !== runner.lane);
      const bothBlocked = otherLanes.every((lane) =>
        hasThreatInLane(
          obstacles,
          lane,
          prevDistanceM - 1,
          nextDistanceM + lookaheadM,
          obs.id,
        ),
      );
      return {
        hitObstacleId: obs.id,
        trap: recentSwitch && bothBlocked,
      };
    }
  }

  return { hitObstacleId: null, trap: false };
}

export function getReviveKeyCost(keyRevivesUsed: number): number {
  const index = Math.min(Math.max(0, keyRevivesUsed), TUNING.REVIVE_KEY_PRICES.length - 1);
  return TUNING.REVIVE_KEY_PRICES[index] ?? 8;
}
