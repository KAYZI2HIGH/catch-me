import { nextRandom } from './rng';
import type { PowerUpType, SimEvent, SimState } from './state';
import { POWER_UPS, TUNING } from './tuning';

const ORDER: readonly PowerUpType[] = ['double_score', 'chaos_surge', 'sprint', 'radar'];
const TOTAL_WEIGHT = ORDER.reduce((sum, type) => sum + POWER_UPS[type].weight, 0);

/** Weighted crate roll (GDD §7.11 weights 20/30/30/20). */
export function rollPowerUp(rngState: number): { type: PowerUpType; rngState: number } {
  const roll = nextRandom(rngState);
  let pick = roll.value * TOTAL_WEIGHT;
  for (const type of ORDER) {
    pick -= POWER_UPS[type].weight;
    if (pick < 0) return { type, rngState: roll.nextState };
  }
  return { type: 'radar', rngState: roll.nextState };
}

export function isActive(state: Pick<SimState, 'activePowerUp'>, type: PowerUpType): boolean {
  return state.activePowerUp === type;
}

/** Score multiplier M right now: Double Score doubles it while active (GDD §8). */
export function effectiveMultiplier(state: Pick<SimState, 'activePowerUp' | 'multiplier'>): number {
  return isActive(state, 'double_score') ? state.multiplier * 2 : state.multiplier;
}

export function chaserSpeedMps(state: Pick<SimState, 'activePowerUp'>): number {
  return isActive(state, 'sprint')
    ? TUNING.CHASER_SPEED_MPS * TUNING.SPRINT_CHASER_FACTOR
    : TUNING.CHASER_SPEED_MPS;
}

/** Chaos per second: Chaos Surge doubles it; the hidden assist adds 25% early in the run. */
export function chaosRegenPerS(
  state: Pick<SimState, 'activePowerUp' | 'hiddenAssist' | 'chaosRegenFactor'>,
  clockS: number,
): number {
  let regen = TUNING.CHAOS_REGEN_PER_S * state.chaosRegenFactor;
  if (isActive(state, 'chaos_surge')) regen *= 2;
  if (state.hiddenAssist && clockS < TUNING.HIDDEN_ASSIST_DURATION_S) {
    regen *= 1 + TUNING.HIDDEN_ASSIST_CHAOS_BONUS;
  }
  return regen;
}

type PowerUpFields = Pick<
  SimState,
  'heldPowerUp' | 'activePowerUp' | 'activePowerUpRemainingS' | 'powerUpsUsed' | 'chaos'
>;

/** GDD §7.11: each duration upgrade level adds 10%. */
export function powerUpDurationS(type: PowerUpType, level: number): number {
  return POWER_UPS[type].durationS * (1 + TUNING.POWERUP_DURATION_BONUS_PER_LEVEL * level);
}

/**
 * Tap on the hold slot. Ignored when the slot is empty or another power-up is running
 * (they do not stack). Chaos Surge refills the meter on activation.
 */
export function activateHeldPowerUp(
  fields: PowerUpFields,
  chaosMax: number,
  levels: Record<PowerUpType, number>,
  events: SimEvent[],
): PowerUpFields {
  const type = fields.heldPowerUp;
  if (type === null || fields.activePowerUp !== null) return fields;
  events.push({ kind: 'powerUpActivated', type });
  return {
    heldPowerUp: null,
    activePowerUp: type,
    activePowerUpRemainingS: powerUpDurationS(type, levels[type]),
    powerUpsUsed: fields.powerUpsUsed + 1,
    chaos: type === 'chaos_surge' ? chaosMax : fields.chaos,
  };
}

export function tickActivePowerUp(
  active: PowerUpType | null,
  remainingS: number,
  dt: number,
  events: SimEvent[],
): { activePowerUp: PowerUpType | null; activePowerUpRemainingS: number } {
  if (active === null) return { activePowerUp: null, activePowerUpRemainingS: 0 };
  const left = remainingS - dt;
  if (left <= 1e-6) {
    events.push({ kind: 'powerUpEnded', type: active });
    return { activePowerUp: null, activePowerUpRemainingS: 0 };
  }
  return { activePowerUp: active, activePowerUpRemainingS: left };
}

/** GDD §7.10: each collected crate gives a random power-up into an empty hold slot, else 25 coins. */
export function payCrates(
  count: number,
  held: PowerUpType | null,
  rngState: number,
  events: SimEvent[],
): { heldPowerUp: PowerUpType | null; rngState: number; coins: number } {
  let heldPowerUp = held;
  let rng = rngState;
  let coins = 0;
  for (let i = 0; i < count; i++) {
    const roll = rollPowerUp(rng);
    rng = roll.rngState;
    if (heldPowerUp === null) {
      heldPowerUp = roll.type;
      events.push({ kind: 'crateCollected', powerUp: roll.type, coins: 0 });
    } else {
      coins += TUNING.CRATE_FULL_SLOT_COINS;
      events.push({ kind: 'crateCollected', powerUp: null, coins: TUNING.CRATE_FULL_SLOT_COINS });
    }
  }
  return { heldPowerUp, rngState: rng, coins };
}
