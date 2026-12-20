import type { ObstacleType, PowerUpType } from './state';

export type ObstacleHeight = 'low' | 'medium' | 'tall';

export interface ObstacleSpec {
  readonly height: ObstacleHeight;
  /** Half the obstacle's length along the road, for collision (manifest hitbox column). */
  readonly hitHalfM: number;
  readonly widthLanes: number;
  readonly chaosCost: number;
  readonly cooldownS: number;
  readonly stunDurationS: number;
  readonly speedMps: number;
  readonly unlockRank: number;
}

export interface AiTierSpec {
  readonly tier: 1 | 2 | 3 | 4 | 5;
  readonly reactionS: number;
  readonly lookaheadM: number;
  readonly mistakeRate: number;
  readonly jumpRate: number;
  readonly patternMemory: boolean;
}

export interface PowerUpSpec {
  readonly weight: number;
  readonly durationS: number;
}

export const TUNING = {
  SIM_DT: 1 / 60,
  MAX_FRAME_STEPS: 5,
  COUNTDOWN_DURATION_S: 1.0,

  LOGICAL_WIDTH_PX: 540,
  LOGICAL_HEIGHT_PX: 960,
  PIXELS_PER_METER: 40,
  RUNNER_SCREEN_Y: 640,
  LANE_COUNT: 3,
  LANE_WIDTH_PX: 180,
  VISIBLE_AHEAD_M: 16,
  VISIBLE_BEHIND_M: 8,
  CHASER_VISIBLE_GAP_M: 8,
  DANGER_VIGNETTE_GAP_M: 20,

  RUNNER_BASE_SPEED_MPS: 8.0,
  HEAT_SPEED_STEP_MPS: 0.4,
  RUNNER_SPEED_CAP_MPS: 12.0,
  ANTI_MARATHON_START_S: 480,
  ANTI_MARATHON_INTERVAL_S: 10,
  ANTI_MARATHON_STEP_MPS: 0.1,
  ANTI_MARATHON_CAP_MPS: 14.0,
  CHASER_SPEED_MPS: 7.5,

  STARTING_GAP_M: 12,
  ESCAPE_GAP_M: 30,
  POST_BUST_GAP_M: 15,
  BUST_HOLD_S: 0.8,
  BUST_CHAOS_BONUS: 50,

  OBSTACLE_DEPLOY_DISTANCE_M: 13,
  DROP_ANIMATION_S: 0.3,

  CHAOS_BASE_MAX: 100,
  CHAOS_REGEN_PER_S: 20,
  CHAOS_CAP_PER_LEVEL: 10,
  CHAOS_CAP_MAX_LEVEL: 5,
  CHAOS_REGEN_BONUS_PER_LEVEL: 0.1,
  CHAOS_REGEN_MAX_LEVEL: 5,

  STUMBLE_SPEED_FACTOR: 0.2,
  STUMBLE_RAMP_BACK_S: 0.4,
  STUMBLE_IMMUNITY_S: 0.6,
  TRAP_STUMBLE_WINDOW_S: 1.0,

  OIL_SPEED_FACTOR: 0.6,
  OIL_DURATION_S: 0.8,
  DOG_SPOOK_DISTANCE_M: 2,
  DOG_NO_CONTROL_S: 0.3,
  SCOOTER_TELEGRAPH_S: 0.6,
  SCOOTER_CROSS_S: 1.2,
  SCOOTER_BRAKE_FACTOR: 0.5,
  SCOOTER_BRAKE_DURATION_S: 0.5,
  /** Lane width in metres: 180 px / 40 px per m. */
  LANE_WIDTH_M: 4.5,
  /** Dog's sideways speed toward the Runner's lane (GDD §7.8: 10 m/s). */
  DOG_LATERAL_SPEED_MPS: 10,

  AI_TICK_HZ: 10,
  AI_DECISION_INTERVAL_S: 0.1,
  AI_SWITCH_DURATION_S: 0.25,
  AI_SWITCH_COOLDOWN_S: 0.5,
  AI_JUMP_AIRTIME_S: 0.6,
  AI_JUMP_COOLDOWN_S: 1.2,
  AI_MIN_REACTION_S: 0.2,
  /** Heat at which tiers 1–5 start (GDD §7.4, aligned with the §16 bands 2026-12-18). */
  AI_TIER_MIN_HEAT: [0, 3, 6, 10, 15] as const,
  /** Tier 5 remembers this many tapped lanes (GDD §7.9 rule 6). */
  AI_PATTERN_MEMORY_SIZE: 3,
  /** Tier 5 scores a remembered lane this many seconds less safe, per memory entry. */
  AI_PATTERN_PENALTY_S: 0.15,

  LOOT_STUMBLE_BASE: 3,
  LOOT_BUST_BASE: 20,
  LOOT_BUST_PER_HEAT: 5,
  CRATE_DROP_CHANCE: 0.12,
  CRATE_MIN_INTERVAL_S: 20,
  CRATE_FULL_SLOT_COINS: 25,

  SPRINT_CHASER_FACTOR: 1.4,
  POWERUP_DURATION_BONUS_PER_LEVEL: 0.1,
  POWERUP_MAX_LEVEL: 5,

  SAFETY_NET_RESET_GAPS_M: [20, 16, 12] as const,
  SAFETY_NET_SLOW_FACTOR: 0.6,
  SAFETY_NET_SLOW_DURATION_S: 2.0,
  /** Strength upgrades bought (0–2): strength levels 1–3 reset the gap to 20 / 16 / 12 m (GDD §9.5). */
  SAFETY_NET_MAX_LEVEL: 2,

  /** The run music gains a layer at each of these heats (GDD §14). */
  MUSIC_LAYER_HEATS: [6, 12] as const,

  REVIVE_GAP_M: 10,
  REVIVE_SLOW_FACTOR: 0.5,
  REVIVE_SLOW_DURATION_S: 4.0,
  REVIVE_KEY_PRICES: [1, 2, 4, 8] as const,

  HIDDEN_ASSIST_SHORT_RUN_S: 60,
  HIDDEN_ASSIST_STREAK: 2,
  HIDDEN_ASSIST_CHAOS_BONUS: 0.25,
  HIDDEN_ASSIST_DURATION_S: 90,

  PERMANENT_MULTIPLIER_START: 1,
  PERMANENT_MULTIPLIER_CAP: 30,
  SCORE_BOOSTER_BONUS: 5,
  BUST_SCORE_BONUS: 150,

  MISSION_SET_SIZE: 3,
  MISSION_SCALE_PER_SET: 0.25,
  /** GDD §9.2: a set completed at the ×30 cap pays a coin bundle (amount not in the GDD; DECISIONS). */
  MISSION_SET_MAXED_COINS: 250,
  MISSION_SET_KEYS: 1,
  SHOP_SCORE_BOOSTER_COST: 120,
  SHOP_SAFETY_NET_COST: 100,
  UPGRADE_COST_BASE: 100,
  UPGRADE_COST_GROWTH: 1.6,

  TUTORIAL_ESCAPE_UNLOCK_S: 45,
  TUTORIAL_GAP_CLAMP_M: 29,

  INTERSTITIAL_MIN_RUN_S: 60,
  INTERSTITIAL_COOLDOWN_S: 90,

  BIOME_LENGTH_M: 1000,
} as const;

export const OBSTACLES: Record<ObstacleType, ObstacleSpec> = {
  barrier: {
    hitHalfM: 0.5,
    height: 'low',
    widthLanes: 1,
    chaosCost: 20,
    cooldownS: 0.6,
    stunDurationS: 1.2,
    speedMps: 0,
    unlockRank: 1,
  },
  oil: {
    hitHalfM: 0.7,
    height: 'low',
    widthLanes: 1,
    chaosCost: 15,
    cooldownS: 0.4,
    stunDurationS: 0.8,
    speedMps: 0,
    unlockRank: 2,
  },
  van: {
    hitHalfM: 1.4,
    height: 'tall',
    widthLanes: 2,
    chaosCost: 50,
    cooldownS: 3.0,
    stunDurationS: 1.5,
    speedMps: 4,
    unlockRank: 3,
  },
  dog: {
    hitHalfM: 0.5,
    height: 'medium',
    widthLanes: 1,
    chaosCost: 35,
    cooldownS: 1.5,
    stunDurationS: 0,
    speedMps: 10,
    unlockRank: 4,
  },
  scooter: {
    hitHalfM: 0.55,
    height: 'tall',
    widthLanes: 3,
    chaosCost: 40,
    cooldownS: 2.0,
    stunDurationS: 1.5,
    speedMps: 0,
    unlockRank: 5,
  },
  barrel: {
    hitHalfM: 0.7,
    height: 'medium',
    widthLanes: 1,
    chaosCost: 30,
    cooldownS: 1.0,
    stunDurationS: 1.4,
    speedMps: 5,
    unlockRank: 6,
  },
};

export const AI_TIERS: readonly AiTierSpec[] = [
  {
    tier: 1,
    reactionS: 0.6,
    lookaheadM: 8,
    mistakeRate: 0.2,
    jumpRate: 0.5,
    patternMemory: false,
  },
  {
    tier: 2,
    reactionS: 0.52,
    lookaheadM: 8,
    mistakeRate: 0.12,
    jumpRate: 1.0,
    patternMemory: false,
  },
  {
    tier: 3,
    reactionS: 0.4,
    lookaheadM: 11.2,
    mistakeRate: 0.08,
    jumpRate: 1.0,
    patternMemory: false,
  },
  {
    tier: 4,
    reactionS: 0.38,
    lookaheadM: 11,
    mistakeRate: 0.04,
    jumpRate: 1.0,
    patternMemory: false,
  },
  {
    tier: 5,
    reactionS: 0.34,
    lookaheadM: 11.2,
    mistakeRate: 0.02,
    jumpRate: 1.0,
    patternMemory: true,
  },
];

export const POWER_UPS: Record<PowerUpType, PowerUpSpec> = {
  double_score: { weight: 20, durationS: 15 },
  chaos_surge: { weight: 30, durationS: 8 },
  sprint: { weight: 30, durationS: 6 },
  radar: { weight: 20, durationS: 8 },
};

export const RANK_BUST_THRESHOLDS: readonly number[] = [0, 5, 15, 35, 70, 120];

/** GDD §9.2 mission pool, base targets in brackets; target = round(base × (1 + 0.25 × set)). */
export const MISSION_BASES = {
  busts_in_run: 2,
  distance_in_run: 500,
  coins_in_run: 150,
  powerups_in_run: 1,
  heat_reach: 3,
  // Lowered from 3 (DECISIONS 2026-12-19, review m11): trap stumbles are rare.
  trap_stumbles: 1,
  stumbles_by_type: 8,
  clean_run_busts: 4,
} as const;
