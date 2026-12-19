import { isHiddenAssistDue } from '../assist';
import type { RunOptions } from '../state';
import { TUNING } from '../tuning';
import { rankFor, unlockedObstaclesFor } from './rank';
import type { SaveData } from './save';

/** Pre-run choices (GDD §9.4): at most one of each item per run. */
export interface Equip {
  scoreBooster: boolean;
  safetyNet: boolean;
}

/**
 * Run options from the save and the equipped items, plus the save with those items used up.
 * An item the player does not own is ignored. The tutorial run offers the barrier only.
 */
export function prepareRun(save: SaveData, equip: Equip): { options: RunOptions; save: SaveData } {
  const booster = equip.scoreBooster && save.inventory.scoreBoosters > 0;
  const net = equip.safetyNet && save.inventory.safetyNets > 0;
  const tutorial = !save.tutorialComplete;
  return {
    options: {
      unlockedObstacles: tutorial ? ['barrier'] : unlockedObstaclesFor(rankFor(save.lifetimeBusts)),
      multiplier: save.multiplier + (booster ? TUNING.SCORE_BOOSTER_BONUS : 0),
      chaosMax: TUNING.CHAOS_BASE_MAX + TUNING.CHAOS_CAP_PER_LEVEL * save.upgrades.chaosCap,
      chaosRegenLevel: save.upgrades.chaosRegen,
      powerUpLevels: { ...save.upgrades.powerUpDuration },
      safetyNetLevel: net ? save.upgrades.safetyNet + 1 : 0,
      tutorialActive: tutorial,
      hiddenAssist: isHiddenAssistDue(save.consecutiveShortRuns),
    },
    save: {
      ...save,
      inventory: {
        scoreBoosters: save.inventory.scoreBoosters - (booster ? 1 : 0),
        safetyNets: save.inventory.safetyNets - (net ? 1 : 0),
      },
    },
  };
}
