import { nextShortRunStreak } from '../assist';
import type { ObstacleType, RunSummary } from '../state';
import { TUNING } from '../tuning';
import { createMissionSet, isSetComplete, progressMissions } from './missions';
import { rankFor, unlockedObstaclesFor } from './rank';
import type { MissionItemSave, SaveData } from './save';

export interface RunResult {
  save: SaveData;
  /** This run's set with its final progress, even when the save already moved to the next set. */
  missionsAfterRun: MissionItemSave[];
  completedMissionSets: number;
  /** The set was completed at the ×30 cap, so it paid coins instead of a step. */
  multiplierCapped: boolean;
  coinsEarned: number;
  rankBefore: number;
  rankAfter: number;
  newlyUnlocked: ObstacleType[];
  newBestScore: boolean;
}

export interface RunEndOptions {
  doubleCoins?: boolean;
  /** Left through Pause: it says nothing about skill, so the hidden assist ignores it (GDD §7.13). */
  abandoned?: boolean;
}

/**
 * GDD §9: bank coins (doubled by the rewarded ad), lifetime busts and bests; progress missions;
 * each completed set raises the multiplier by 1 (cap 30; a coin bundle at the cap) and gives a key,
 * then the next set starts. Also ends the tutorial and updates the hidden-assist streak.
 */
export function applyRunResult(
  input: SaveData,
  run: RunSummary,
  options: RunEndOptions = {},
): RunResult {
  const coinsEarned = run.coins * (options.doubleCoins ? 2 : 1);
  const lifetimeBusts = input.lifetimeBusts + run.busts;
  const rankBefore = rankFor(input.lifetimeBusts);
  const rankAfter = rankFor(lifetimeBusts);
  const unlocked = unlockedObstaclesFor(rankAfter);

  let save: SaveData = {
    ...input,
    coins: input.coins + coinsEarned,
    lifetimeBusts,
    bestScore: Math.max(input.bestScore, run.score),
    bestDistance: Math.max(input.bestDistance, Math.floor(run.distanceM)),
    tutorialComplete: true,
    consecutiveShortRuns: options.abandoned
      ? input.consecutiveShortRuns
      : nextShortRunStreak(input.consecutiveShortRuns, run.durationS),
  };
  const current =
    save.missions.length > 0
      ? save.missions
      : createMissionSet(save.missionSetIndex, unlockedObstaclesFor(rankBefore));
  save = { ...save, missions: progressMissions(current, run) };

  const missionsAfterRun = save.missions;
  let completedMissionSets = 0;
  let multiplierCapped = false;
  // One run completes at most the current set; the next set starts fresh.
  if (isSetComplete(save.missions)) {
    completedMissionSets = 1;
    const atCap = save.multiplier >= TUNING.PERMANENT_MULTIPLIER_CAP;
    multiplierCapped = atCap;
    const nextSet = save.missionSetIndex + 1;
    save = {
      ...save,
      multiplier: Math.min(TUNING.PERMANENT_MULTIPLIER_CAP, save.multiplier + 1),
      coins: save.coins + (atCap ? TUNING.MISSION_SET_MAXED_COINS : 0),
      keys: save.keys + TUNING.MISSION_SET_KEYS,
      missionSetIndex: nextSet,
      missions: createMissionSet(nextSet, unlocked),
    };
  }

  return {
    save,
    missionsAfterRun,
    completedMissionSets,
    multiplierCapped,
    coinsEarned,
    rankBefore,
    rankAfter,
    newlyUnlocked: unlocked.filter((type) => !unlockedObstaclesFor(rankBefore).includes(type)),
    newBestScore: run.score > input.bestScore,
  };
}

/** Missions shown before the first run: set 0 with what is unlocked now. */
export function ensureMissions(save: SaveData): SaveData {
  if (save.missions.length > 0) return save;
  return {
    ...save,
    missions: createMissionSet(
      save.missionSetIndex,
      unlockedObstaclesFor(rankFor(save.lifetimeBusts)),
    ),
  };
}
