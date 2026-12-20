import type { ObstacleType, PowerUpType } from '../state';
import { OBSTACLES, TUNING } from '../tuning';
import { parseMissionId } from './missions';

export const SAVE_VERSION = 1;

export interface MissionItemSave {
  id: string;
  progress: number;
  target: number;
  completed: boolean;
}

export interface UpgradeLevels {
  chaosRegen: number;
  chaosCap: number;
  safetyNet: number;
  powerUpDuration: Record<PowerUpType, number>;
}

export interface InventorySave {
  scoreBoosters: number;
  safetyNets: number;
}

export interface SaveData {
  version: number;
  coins: number;
  keys: number;
  multiplier: number;
  missionSetIndex: number;
  missions: MissionItemSave[];
  lifetimeBusts: number;
  bestScore: number;
  bestDistance: number;
  upgrades: UpgradeLevels;
  inventory: InventorySave;
  soundEnabled: boolean;
  tutorialComplete: boolean;
  consecutiveShortRuns: number;
  seenObstacles: ObstacleType[];
}

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    coins: 0,
    keys: 0,
    multiplier: TUNING.PERMANENT_MULTIPLIER_START,
    missionSetIndex: 0,
    missions: [],
    lifetimeBusts: 0,
    bestScore: 0,
    bestDistance: 0,
    upgrades: {
      chaosRegen: 0,
      chaosCap: 0,
      safetyNet: 0,
      powerUpDuration: {
        double_score: 0,
        chaos_surge: 0,
        sprint: 0,
        radar: 0,
      },
    },
    inventory: {
      scoreBoosters: 0,
      safetyNets: 0,
    },
    soundEnabled: true,
    tutorialComplete: false,
    consecutiveShortRuns: 0,
    seenObstacles: ['barrier'],
  };
}

function readNonNegInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

function readBoundedInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A set that cannot be finished would stall progress for good, so a bad one is dealt again. */
function readMissions(value: unknown): MissionItemSave[] {
  if (!Array.isArray(value) || value.length !== TUNING.MISSION_SET_SIZE) return [];
  const valid = value.every(
    (item: unknown) =>
      isRecord(item) &&
      typeof item.id === 'string' &&
      parseMissionId(item.id) !== null &&
      Number.isFinite(item.progress) &&
      Number.isFinite(item.target) &&
      typeof item.completed === 'boolean',
  );
  return valid ? (value as MissionItemSave[]) : [];
}

export function migrateSave(raw: unknown): SaveData {
  const defaults = createDefaultSave();
  if (!isRecord(raw)) {
    return defaults;
  }

  const rawUpgrades = isRecord(raw.upgrades) ? raw.upgrades : {};
  const rawPowerUps = isRecord(rawUpgrades.powerUpDuration) ? rawUpgrades.powerUpDuration : {};
  const rawInventory = isRecord(raw.inventory) ? raw.inventory : {};

  return {
    version: SAVE_VERSION,
    coins: readNonNegInt(raw.coins, defaults.coins),
    keys: readNonNegInt(raw.keys, defaults.keys),
    multiplier: readBoundedInt(
      raw.multiplier,
      TUNING.PERMANENT_MULTIPLIER_START,
      TUNING.PERMANENT_MULTIPLIER_CAP,
      defaults.multiplier,
    ),
    missionSetIndex: readNonNegInt(raw.missionSetIndex, defaults.missionSetIndex),
    missions: readMissions(raw.missions),
    lifetimeBusts: readNonNegInt(raw.lifetimeBusts, defaults.lifetimeBusts),
    bestScore: readNonNegInt(raw.bestScore, defaults.bestScore),
    bestDistance: readNonNegInt(raw.bestDistance, defaults.bestDistance),
    upgrades: {
      chaosRegen: readBoundedInt(
        rawUpgrades.chaosRegen,
        0,
        TUNING.CHAOS_REGEN_MAX_LEVEL,
        defaults.upgrades.chaosRegen,
      ),
      chaosCap: readBoundedInt(
        rawUpgrades.chaosCap,
        0,
        TUNING.CHAOS_CAP_MAX_LEVEL,
        defaults.upgrades.chaosCap,
      ),
      safetyNet: readBoundedInt(
        rawUpgrades.safetyNet,
        0,
        TUNING.SAFETY_NET_MAX_LEVEL,
        defaults.upgrades.safetyNet,
      ),
      powerUpDuration: {
        double_score: readBoundedInt(rawPowerUps.double_score, 0, TUNING.POWERUP_MAX_LEVEL, 0),
        chaos_surge: readBoundedInt(rawPowerUps.chaos_surge, 0, TUNING.POWERUP_MAX_LEVEL, 0),
        sprint: readBoundedInt(rawPowerUps.sprint, 0, TUNING.POWERUP_MAX_LEVEL, 0),
        radar: readBoundedInt(rawPowerUps.radar, 0, TUNING.POWERUP_MAX_LEVEL, 0),
      },
    },
    inventory: {
      scoreBoosters: readNonNegInt(rawInventory.scoreBoosters, defaults.inventory.scoreBoosters),
      safetyNets: readNonNegInt(rawInventory.safetyNets, defaults.inventory.safetyNets),
    },
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : defaults.soundEnabled,
    tutorialComplete:
      typeof raw.tutorialComplete === 'boolean' ? raw.tutorialComplete : defaults.tutorialComplete,
    consecutiveShortRuns: readNonNegInt(raw.consecutiveShortRuns, defaults.consecutiveShortRuns),
    seenObstacles: Array.isArray(raw.seenObstacles)
      ? raw.seenObstacles.filter(
          (obs): obs is ObstacleType => typeof obs === 'string' && obs in OBSTACLES,
        )
      : defaults.seenObstacles,
  };
}
