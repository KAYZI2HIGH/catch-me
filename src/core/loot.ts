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
): { remainingLoot: LootEntity[]; collectedCoins: number } {
  const remainingLoot: LootEntity[] = [];
  let collectedCoins = 0;

  for (const item of loot) {
    if (item.distanceM <= chaserDistanceM) {
      collectedCoins += item.coins;
    } else if (item.distanceM >= runnerDistanceM - TUNING.VISIBLE_BEHIND_M * 4) {
      remainingLoot.push(item);
    }
  }

  return { remainingLoot, collectedCoins };
}
