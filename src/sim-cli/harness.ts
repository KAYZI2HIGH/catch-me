import { step } from '../core/sim';
import { createInitialState, type ObstacleType } from '../core/state';
import { TUNING } from '../core/tuning';
import { createBot } from './bots';
import type { BotName } from './bots/types';

const ALL_OBSTACLES: ObstacleType[] = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'];
/** Stop a run that never ends; anything past the 12 min hard limit is already a failure. */
export const MAX_RUN_S = 30 * 60;

/** One chase of one thief: from the start or the last bust to his bust or escape. */
export interface Attempt {
  heat: number;
  durationS: number;
  escaped: boolean;
}

export interface RunRecord {
  seed: number;
  durationS: number;
  heatMax: number;
  busts: number;
  capped: boolean;
  score: number;
  coins: number;
  stumbles: number;
  trapStumbles: number;
  stumblesByType: Record<ObstacleType, number>;
  powerUpsUsed: number;
  cratesDropped: number;
  attempts: Attempt[];
}

/**
 * GDD §16: all obstacles unlocked, multiplier 1, no tutorial, no revive or Safety Net.
 * The run ends at the first escape.
 */
export function runOne(botName: BotName, seed: number): RunRecord {
  const bot = createBot(botName, seed);
  let state = createInitialState(seed, { unlockedObstacles: ALL_OBSTACLES, aiTierCap: 5 });
  const attempts: Attempt[] = [];
  let attemptStartS = 0;
  let cratesDropped = 0;
  const maxTicks = Math.ceil((MAX_RUN_S + TUNING.COUNTDOWN_DURATION_S) / TUNING.SIM_DT);

  for (let tick = 0; tick < maxTicks && state.status !== 'escaped'; tick++) {
    const result = step(state, bot.act(state), TUNING.SIM_DT);
    state = result.state;
    for (const event of result.events) {
      if (event.kind === 'busted') {
        attempts.push({
          heat: event.heat - 1,
          durationS: state.clockS - attemptStartS,
          escaped: false,
        });
        attemptStartS = state.clockS;
      } else if (event.kind === 'escaped') {
        attempts.push({ heat: state.heat, durationS: state.clockS - attemptStartS, escaped: true });
      } else if (event.kind === 'crateDropped') {
        cratesDropped += 1;
      }
    }
  }

  let stumbles = 0;
  for (const type of ALL_OBSTACLES) stumbles += state.stumblesByType[type];
  return {
    seed,
    durationS: Math.max(0, state.clockS),
    heatMax: state.heatMax,
    busts: state.busts,
    capped: state.status !== 'escaped',
    score: state.score,
    coins: state.coins,
    stumbles,
    trapStumbles: state.trapStumbles,
    stumblesByType: { ...state.stumblesByType },
    powerUpsUsed: state.powerUpsUsed,
    cratesDropped,
    attempts,
  };
}
