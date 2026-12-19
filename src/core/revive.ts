import { getRunnerSpeed } from './heat';
import { computeEffectiveRunnerSpeed } from './runner';
import type { RunnerState, SimState } from './state';
import { TUNING } from './tuning';

/**
 * GDD §7.12: gap 10 m, Runner ×0.5 for 4 s, chaos refilled, road cleared, heat unchanged.
 * Returns the same state object when the revive is not allowed.
 */
export function applyRevive(state: SimState, source: 'ad' | 'key'): SimState {
  if (state.status !== 'escaped') {
    return state;
  }
  if (source === 'ad' && state.adReviveUsed) {
    return state;
  }
  const nextRunner: RunnerState = {
    ...state.runner,
    stunRemainingS: 0,
    rampRemainingS: 0,
    immunityRemainingS: TUNING.STUMBLE_IMMUNITY_S,
    slipRemainingS: 0,
    spookRemainingS: 0,
    brakeRemainingS: 0,
    safetyNetSlowRemainingS: 0,
    jumpRemainingS: 0,
    switchTargetLane: null,
    switchRemainingS: 0,
    reviveSlowRemainingS: TUNING.REVIVE_SLOW_DURATION_S,
  };
  const baseSpeed = getRunnerSpeed(state.heat, Math.max(0, state.clockS));
  nextRunner.speedMps = computeEffectiveRunnerSpeed(baseSpeed, nextRunner);

  return {
    ...state,
    status: 'running',
    gapM: TUNING.REVIVE_GAP_M,
    chaos: state.chaosMax,
    obstacles: [],
    adReviveUsed: source === 'ad' ? true : state.adReviveUsed,
    keyRevivesUsed: source === 'key' ? state.keyRevivesUsed + 1 : state.keyRevivesUsed,
    usedSafetyNetOrRevive: true,
    runner: nextRunner,
  };
}

/** GDD §7.12: key revives cost 1, 2, 4, 8 keys, capped at 8. */
export function getReviveKeyCost(keyRevivesUsed: number): number {
  const index = Math.min(Math.max(0, keyRevivesUsed), TUNING.REVIVE_KEY_PRICES.length - 1);
  return TUNING.REVIVE_KEY_PRICES[index] ?? 8;
}

/** GDD §7.12 / §9.5: Safety Net strength 1, 2, 3 resets the gap to 20, 16, 12 m. */
export function safetyNetGapM(strength: number): number {
  const gaps = TUNING.SAFETY_NET_RESET_GAPS_M;
  return gaps[Math.min(Math.max(strength, 1), gaps.length) - 1] ?? gaps[0];
}
