import type { Command, ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';
import { BotRng, canPlace, NO_COMMANDS, place, TapClock, type Bot } from './types';

/** Taps at most this often: a casual player's pace. */
const CASUAL_TAP_S = 0.25;
const LANES = [0, 1, 2] as const;
const USE_POWER_UP: Command[] = [{ kind: 'usePowerUp' }];

function wantsPowerUp(state: SimState): boolean {
  return state.status === 'running' && state.heldPowerUp !== null && state.activePowerUp === null;
}

/** GDD §16: never places. The run must end at 36 s ± 1 s. */
export function createNullBot(): Bot {
  return { name: 'NullBot', act: () => NO_COMMANDS };
}

/** GDD §16: a random affordable obstacle at a random lane whenever possible. */
export function createRandomBot(seed: number): Bot {
  const rng = new BotRng(seed);
  const taps = new TapClock(CASUAL_TAP_S);
  const ready: ObstacleType[] = [];
  return {
    name: 'RandomBot',
    act(state) {
      if (wantsPowerUp(state)) return USE_POWER_UP;
      if (!taps.ready(state.clockS)) return NO_COMMANDS;
      ready.length = 0;
      for (const type of state.unlockedObstacles) if (canPlace(state, type)) ready.push(type);
      const type = rng.pick(ready);
      const lane = rng.pick(LANES);
      if (type === undefined || lane === undefined) return NO_COMMANDS;
      taps.tap(state.clockS);
      return [place(type, lane)];
    },
  };
}

/** A new player's first obstacles (rank 1 and 2), the one they reach for first leading. */
const NOVICE_KIT: readonly ObstacleType[] = ['barrier', 'oil'];

/**
 * GDD §16 (revised 2026-12-18): drops a barrier, or oil when the barrier is not ready, at
 * the fixed 13 m point in the lane the Runner is heading for (the lane he is switching
 * into, else the lane his last decision aimed at, else his own).
 */
export function createNoviceBot(): Bot {
  const taps = new TapClock(CASUAL_TAP_S);
  return {
    name: 'NoviceBot',
    act(state) {
      if (wantsPowerUp(state)) return USE_POWER_UP;
      if (!taps.ready(state.clockS)) return NO_COMMANDS;
      const type = NOVICE_KIT.find(
        (t) => canPlace(state, t) && state.chaos >= OBSTACLES[t].chaosCost,
      );
      if (type === undefined) return NO_COMMANDS;
      taps.tap(state.clockS);
      const lane = state.runner.switchTargetLane ?? state.runner.intentLane;
      return [place(type, lane)];
    },
  };
}
