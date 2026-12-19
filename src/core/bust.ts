import { getRunnerSpeed } from './heat';
import { effectiveMultiplier } from './powerups';
import { bustPoints } from './scoring';
import { createInitialState, type SimEvent, type SimState } from './state';
import { TUNING } from './tuning';

/** GDD §7.3: hold 0.8 s, then heat +1, road cleared, chaos +50, next thief at the post-bust gap. */
export function stepBustHold(
  state: SimState,
  dt: number,
  clockS: number,
  events: SimEvent[],
): SimState {
  const remaining = Math.max(0, state.bustHoldRemainingS - dt);
  if (remaining > 0) {
    return { ...state, tick: state.tick + 1, clockS, bustHoldRemainingS: remaining };
  }

  const nextHeat = state.heat + 1;
  const nextBusts = state.busts + 1;
  const scorePoints = state.scorePoints + bustPoints(effectiveMultiplier(state));
  events.push({ kind: 'busted', heat: nextHeat });
  return {
    ...state,
    tick: state.tick + 1,
    clockS,
    bustHoldRemainingS: 0,
    status: 'running',
    heat: nextHeat,
    busts: nextBusts,
    heatMax: Math.max(state.heatMax, nextHeat),
    gapM: TUNING.POST_BUST_GAP_M,
    chaos: Math.min(state.chaosMax, state.chaos + TUNING.BUST_CHAOS_BONUS),
    obstacles: [],
    scorePoints,
    score: scorePoints + state.coins,
    // A new thief: nothing from the busted one (slip, spook, brake, revive slow) carries over.
    runner: {
      ...createInitialState(state.seed).runner,
      speedMps: getRunnerSpeed(nextHeat, clockS),
    },
  };
}
