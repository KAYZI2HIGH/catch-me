import { nextRandom } from './rng';
import type { LootEntity } from './state';
import { TUNING } from './tuning';

export function getStumbleCoins(heat: number): number {
  return TUNING.LOOT_STUMBLE_BASE + Math.max(0, heat);
}

export function getBustCoins(heat: number): number {
  return TUNING.LOOT_BUST_BASE + TUNING.LOOT_BUST_PER_HEAT * Math.max(0, heat);
}

export function collectPassedLoot(
  loot: readonly LootEntity[],
  chaserDistanceM: number,
  runnerDistanceM: number,
): { remainingLoot: LootEntity[]; collectedCoins: number; collectedCrates: number } {
  const remainingLoot: LootEntity[] = [];
  let collectedCoins = 0;
  let collectedCrates = 0;

  for (const item of loot) {
    if (item.distanceM <= chaserDistanceM) {
      collectedCoins += item.coins;
      if (item.crate) collectedCrates += 1;
    } else if (item.distanceM >= runnerDistanceM - TUNING.VISIBLE_BEHIND_M * 4) {
      remainingLoot.push(item);
    }
  }

  return { remainingLoot, collectedCoins, collectedCrates };
}

/**
 * GDD §7.10: each stumble has a 12% crate chance, at least 20 s after the last crate.
 * The RNG is only consumed when a crate is allowed, so the cooldown is part of the seed path.
 */
export function rollCrate(
  clockS: number,
  lastCrateAtS: number,
  rngState: number,
): { drop: boolean; rngState: number } {
  if (clockS - lastCrateAtS < TUNING.CRATE_MIN_INTERVAL_S) return { drop: false, rngState };
  const roll = nextRandom(rngState);
  return { drop: roll.value < TUNING.CRATE_DROP_CHANCE, rngState: roll.nextState };
}
