import { normalizeSeed } from './rng';
import { TUNING } from './tuning';

export type Lane = 0 | 1 | 2;
export type ObstacleType = 'barrier' | 'oil' | 'van' | 'dog' | 'scooter' | 'barrel';
export type PowerUpType = 'double_score' | 'chaos_surge' | 'sprint' | 'radar';

export type Command =
  | { kind: 'place'; type: ObstacleType; lane: Lane; distanceM: number }
  | { kind: 'usePowerUp' }
  | { kind: 'revive'; source: 'ad' | 'key' };

export type SimEvent =
  | { kind: 'landed'; id: number; type: ObstacleType; lane: Lane }
  | { kind: 'stumble'; type: ObstacleType; trap: boolean }
  | { kind: 'lootDropped'; coins: number }
  | { kind: 'crateCollected' }
  | { kind: 'busted'; heat: number }
  | { kind: 'safetyNetUsed' }
  | { kind: 'escaped' }
  | { kind: 'placeRejected'; reason: 'chaos' | 'cooldown' | 'zone' | 'locked' };

export interface ObstacleEntity {
  id: number;
  type: ObstacleType;
  lane: Lane;
  distanceM: number;
  dropRemainingS: number;
  landed: boolean;
}

export interface RunnerState {
  lane: Lane;
  speedMps: number;
  stunRemainingS: number;
  immunityRemainingS: number;
  slipRemainingS: number;
  jumpRemainingS: number;
}

export interface SimState {
  seed: number;
  rngState: number;
  tick: number;
  clockS: number;
  countdownRemainingS: number;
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
  multiplier: number;
  heldPowerUp: PowerUpType | null;
  activePowerUp: PowerUpType | null;
  activePowerUpRemainingS: number;
  nextEntityId: number;
  obstacles: ObstacleEntity[];
  cooldowns: Record<ObstacleType, number>;
  unlockedObstacles: ObstacleType[];
  runner: RunnerState;
  trapStumbles: number;
  stumblesByType: Record<ObstacleType, number>;
  powerUpsUsed: number;
  usedSafetyNetOrRevive: boolean;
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
    clockS: 0,
    countdownRemainingS: TUNING.COUNTDOWN_DURATION_S,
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
    multiplier,
    heldPowerUp: null,
    activePowerUp: null,
    activePowerUpRemainingS: 0,
    nextEntityId: 1,
    obstacles: [],
    cooldowns: createZeroStumbles(),
    unlockedObstacles: unlocked,
    runner: {
      lane: 1,
      speedMps: TUNING.RUNNER_BASE_SPEED_MPS,
      stunRemainingS: 0,
      immunityRemainingS: 0,
      slipRemainingS: 0,
      jumpRemainingS: 0,
    },
    trapStumbles: 0,
    stumblesByType: createZeroStumbles(),
    powerUpsUsed: 0,
    usedSafetyNetOrRevive: false,
  };
}
