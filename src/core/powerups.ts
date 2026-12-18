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
  state: Pick<SimState, 'activePowerUp' | 'hiddenAssist'>,
  clockS: number,
): number {
  let regen = TUNING.CHAOS_REGEN_PER_S;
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

/**
 * Tap on the hold slot. Ignored when the slot is empty or another power-up is running
 * (they do not stack). Chaos Surge refills the meter on activation.
 */
export function activateHeldPowerUp(
  fields: PowerUpFields,
  chaosMax: number,
  events: SimEvent[],
): PowerUpFields {
  const type = fields.heldPowerUp;
  if (type === null || fields.activePowerUp !== null) return fields;
  events.push({ kind: 'powerUpActivated', type });
  return {
    heldPowerUp: null,
    activePowerUp: type,
    activePowerUpRemainingS: POWER_UPS[type].durationS,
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
