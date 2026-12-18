import { nextRandom } from '../../core/rng';
import type { Command, Lane, ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';

/** A scripted player. `act` runs every sim step and returns that step's commands. */
export interface Bot {
  readonly name: BotName;
  act(state: SimState): Command[];
}

export type BotName = 'NullBot' | 'RandomBot' | 'NoviceBot' | 'TrapperBot';

export const NO_COMMANDS: Command[] = [];

/** Bot-side seeded randomness, separate from the sim's own RNG stream. */
export class BotRng {
  private state: number;

  constructor(seed: number) {
    this.state = (seed ^ 0x9e3779b9) >>> 0 || 1;
  }

  next(): number {
    const r = nextRandom(this.state);
    this.state = r.nextState;
    return r.value;
  }

  pick<T>(items: readonly T[]): T | undefined {
    return items[Math.floor(this.next() * items.length)];
  }
}

/** Same rules as the core placement check: unlocked, off cooldown, full cost in chaos. */
export function canPlace(state: SimState, type: ObstacleType): boolean {
  return (
    state.status === 'running' &&
    state.chaos >= OBSTACLES[type].chaosCost &&
    state.cooldowns[type] <= 0 &&
    state.unlockedObstacles.includes(type)
  );
}

export function place(type: ObstacleType, lane: Lane): Command {
  return { kind: 'place', type, lane };
}

/** Limits a bot to a human-like tap rate. */
export class TapClock {
  private lastTapAtS = -Infinity;

  constructor(private readonly intervalS: number) {}

  ready(clockS: number): boolean {
    return clockS - this.lastTapAtS >= this.intervalS;
  }

  tap(clockS: number): void {
    this.lastTapAtS = clockS;
  }

  reset(): void {
    this.lastTapAtS = -Infinity;
  }
}

/** The lane he is in or committed to. */
export function runnerLane(state: SimState): Lane {
  return state.runner.switchTargetLane ?? state.runner.lane;
}
