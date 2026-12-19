import { normalizeSeed } from './rng';
import { TUNING } from './tuning';

export type Lane = 0 | 1 | 2;
export type ObstacleType = 'barrier' | 'oil' | 'van' | 'dog' | 'scooter' | 'barrel';
export type PowerUpType = 'double_score' | 'chaos_surge' | 'sprint' | 'radar';

export type Command =
  | { kind: 'place'; type: ObstacleType; lane: Lane }
  | { kind: 'usePowerUp' }
  | { kind: 'revive'; source: 'ad' | 'key' };

export type SimEvent =
  | { kind: 'landed'; id: number; type: ObstacleType; lane: Lane }
  | { kind: 'stumble'; type: ObstacleType; trap: boolean }
  | { kind: 'lootDropped'; coins: number }
  | { kind: 'crateDropped' }
  /** `powerUp` went to the hold slot; when the slot was full it became `coins` instead. */
  | { kind: 'crateCollected'; powerUp: PowerUpType | null; coins: number }
  | { kind: 'powerUpActivated'; type: PowerUpType }
  | { kind: 'powerUpEnded'; type: PowerUpType }
  | { kind: 'busted'; heat: number }
  | { kind: 'spooked' }
  | { kind: 'telegraph'; type: 'scooter'; side: -1 | 1 }
  | { kind: 'safetyNetUsed' }
  | { kind: 'escaped' }
  | { kind: 'placeRejected'; reason: 'chaos' | 'cooldown' | 'locked' };

export interface ObstacleEntity {
  id: number;
  type: ObstacleType;
  /** Tapped lane. For the dog, the lane it spawned in. */
  lane: Lane;
  /** Van only: the second lane it covers. */
  lane2: Lane | null;
  /** Dog only: sideways position in lane units (0 = lane 0 centre). Equals `lane` for others. */
  lanePos: number;
  /** Scooter only: entry edge, -1 left or 1 right; 0 for other obstacles. */
  side: -1 | 0 | 1;
  /** Scooter only: crossing progress 0..1 after the telegraph. */
  progress: number;
  distanceM: number;
  /** Drop time remaining; for the scooter, the telegraph time remaining. */
  dropRemainingS: number;
  landed: boolean;
  firstSeenAtS: number | null;
}

export interface LootEntity {
  id: number;
  lane: Lane;
  distanceM: number;
  coins: number;
  /** A crate holds a random power-up instead of coins (GDD §7.10). */
  crate: boolean;
}

export interface RunnerState {
  lane: Lane;
  speedMps: number;
  stunRemainingS: number;
  rampRemainingS: number;
  immunityRemainingS: number;
  slipRemainingS: number;
  /** Dog spook: no control while > 0 (GDD §7.8). */
  spookRemainingS: number;
  /** Scooter brake: speed ×0.5 while > 0 (GDD §7.9). */
  brakeRemainingS: number;
  jumpRemainingS: number;
  jumpCooldownS: number;
  switchTargetLane: Lane | null;
  switchRemainingS: number;
  switchCooldownS: number;
  lastLaneChangeAtS: number;
  reviveSlowRemainingS: number;
  /** Safety Net catch: speed ×0.6 while > 0 (GDD §7.12). */
  safetyNetSlowRemainingS: number;
  /** Lane his last decision aimed for; Radar shows it (GDD §7.11). */
  intentLane: Lane;
}

export interface SimState {
  seed: number;
  rngState: number;
  tick: number;
  clockS: number;
  countdownRemainingS: number;
  bustHoldRemainingS: number;
  aiTickAccumulatorS: number;
  status: 'countdown' | 'running' | 'bust_hold' | 'escaped';
  distanceM: number;
  gapM: number;
  heat: number;
  busts: number;
  heatMax: number;
  chaos: number;
  chaosMax: number;
  coins: number;
  score: number;
  /**
   * Distance and bust points so far. Accrued step by step so Double Score only doubles
   * what is earned while it runs (GDD §8). Score = scorePoints + coins.
   */
  scorePoints: number;
  multiplier: number;
  heldPowerUp: PowerUpType | null;
  activePowerUp: PowerUpType | null;
  activePowerUpRemainingS: number;
  nextEntityId: number;
  /** Clock time of the last crate drop; crates are at least 20 s apart. */
  lastCrateAtS: number;
  /** GDD §7.13: faster chaos regen early in this run. Never shown. */
  hiddenAssist: boolean;
  /** Chaos regen upgrade: 1 + 0.1 per level (GDD §9.5). */
  chaosRegenFactor: number;
  /** Power-up duration upgrade levels: +10% duration each (GDD §7.11, §9.5). */
  powerUpLevels: Record<PowerUpType, number>;
  /** Safety Net strength 1–3 when one is equipped, 0 without (GDD §7.12). */
  safetyNetLevel: number;
  safetyNetUsed: boolean;
  obstacles: ObstacleEntity[];
  loot: LootEntity[];
  cooldowns: Record<ObstacleType, number>;
  unlockedObstacles: ObstacleType[];
  /** Last tapped lanes, newest last, for tier 5 pattern memory (GDD §7.9 rule 6). */
  recentPlacementLanes: Lane[];
  runner: RunnerState;
  trapStumbles: number;
  stumblesByType: Record<ObstacleType, number>;
  powerUpsUsed: number;
  usedSafetyNetOrRevive: boolean;
  adReviveUsed: boolean;
  keyRevivesUsed: number;
  tutorialActive: boolean;
  aiTierCap: 1 | 2 | 3 | 4 | 5;
}

export interface StepResult {
  state: SimState;
  events: SimEvent[];
}

export interface RunSummary {
  seed: number;
  durationS: number;
  distanceM: number;
  busts: number;
  heatMax: number;
  score: number;
  coins: number;
  trapStumbles: number;
  stumblesByType: Record<ObstacleType, number>;
  powerUpsUsed: number;
  usedSafetyNetOrRevive: boolean;
}

export interface RunOptions {
  unlockedObstacles?: readonly ObstacleType[];
  multiplier?: number;
  chaosMax?: number;
  tutorialActive?: boolean;
  aiTierCap?: 1 | 2 | 3 | 4 | 5;
  hiddenAssist?: boolean;
  chaosRegenLevel?: number;
  powerUpLevels?: Record<PowerUpType, number>;
  safetyNetLevel?: number;
}

function createZeroStumbles(): Record<ObstacleType, number> {
  return {
    barrier: 0,
    oil: 0,
    van: 0,
    dog: 0,
    scooter: 0,
    barrel: 0,
  };
}

export function createInitialState(seed: number, options: RunOptions = {}): SimState {
  const normalizedSeed = normalizeSeed(seed);
  const unlocked = options.unlockedObstacles
    ? [...options.unlockedObstacles]
    : (['barrier'] as ObstacleType[]);
  const multiplier = Math.max(TUNING.PERMANENT_MULTIPLIER_START, options.multiplier ?? 1);
  const chaosMax = options.chaosMax ?? TUNING.CHAOS_BASE_MAX;

  return {
    seed: normalizedSeed,
    rngState: normalizedSeed,
    tick: 0,
    clockS: -TUNING.COUNTDOWN_DURATION_S,
    countdownRemainingS: TUNING.COUNTDOWN_DURATION_S,
    bustHoldRemainingS: 0,
    aiTickAccumulatorS: 0,
    status: 'countdown',
    distanceM: 0,
    gapM: TUNING.STARTING_GAP_M,
    heat: 0,
    busts: 0,
    heatMax: 0,
    chaos: chaosMax,
    chaosMax,
    coins: 0,
    score: 0,
    scorePoints: 0,
    multiplier,
    heldPowerUp: null,
    activePowerUp: null,
    activePowerUpRemainingS: 0,
    nextEntityId: 1,
    lastCrateAtS: -999,
    hiddenAssist: options.hiddenAssist ?? false,
    chaosRegenFactor: 1 + TUNING.CHAOS_REGEN_BONUS_PER_LEVEL * (options.chaosRegenLevel ?? 0),
    powerUpLevels: options.powerUpLevels
      ? { ...options.powerUpLevels }
      : { double_score: 0, chaos_surge: 0, sprint: 0, radar: 0 },
    safetyNetLevel: options.safetyNetLevel ?? 0,
    safetyNetUsed: false,
    obstacles: [],
    loot: [],
    cooldowns: createZeroStumbles(),
    unlockedObstacles: unlocked,
    recentPlacementLanes: [],
    runner: {
      lane: 1,
      speedMps: TUNING.RUNNER_BASE_SPEED_MPS,
      stunRemainingS: 0,
      rampRemainingS: 0,
      immunityRemainingS: 0,
      slipRemainingS: 0,
      spookRemainingS: 0,
      brakeRemainingS: 0,
      jumpRemainingS: 0,
      jumpCooldownS: 0,
      switchTargetLane: null,
      switchRemainingS: 0,
      switchCooldownS: 0,
      lastLaneChangeAtS: -999,
      reviveSlowRemainingS: 0,
      safetyNetSlowRemainingS: 0,
      intentLane: 1,
    },
    trapStumbles: 0,
    stumblesByType: createZeroStumbles(),
    powerUpsUsed: 0,
    usedSafetyNetOrRevive: false,
    adReviveUsed: false,
    keyRevivesUsed: 0,
    tutorialActive: options.tutorialActive ?? false,
    aiTierCap: options.aiTierCap ?? 5,
  };
}
