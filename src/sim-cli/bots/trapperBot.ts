import type { Command, Lane, ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';
import { BotRng, canPlace, NO_COMMANDS, place, runnerLane, TapClock, type Bot } from './types';

/** A skilled player's tap pace. */
const SKILLED_TAP_S = 0.15;
/** Give up on a pincer if he has not committed to the open lane by then. */
const COMMIT_TIMEOUT_S = 2.0;
/** Close with the first of these that is ready: tall or medium, so he cannot jump it. */
const CLOSERS: readonly ObstacleType[] = ['barrier', 'barrel', 'van'];
/** Share of traps that use the dog instead of the pincer. */
const HERD_SHARE = 0.35;

type Plan =
  | { kind: 'none' }
  | { kind: 'pincer'; open: Lane; queue: Command[]; startedAtS: number }
  | { kind: 'herd'; queue: Command[] };

function others(lane: Lane): [Lane, Lane] {
  if (lane === 0) return [1, 2];
  if (lane === 1) return [0, 2];
  return [0, 1];
}

function chaosFor(types: readonly ObstacleType[]): number {
  let sum = 0;
  for (const t of types) sum += OBSTACLES[t].chaosCost;
  return sum;
}

/**
 * GDD §16 TrapperBot: a scripted skilled-human proxy.
 * - Pincer: block two lanes (a barrel he cannot jump in his lane, oil beside it), wait until
 *   he commits to the third, then close it.
 * - Herding: a barrier beside him and a dog on his other side; the spook pushes him into it.
 * It waits until it can afford a whole pattern so it never wastes a half-built trap.
 */
export function createTrapperBot(seed: number): Bot {
  const rng = new BotRng(seed);
  const taps = new TapClock(SKILLED_TAP_S);
  let plan: Plan = { kind: 'none' };
  let lastBusts = 0;

  /** Pattern chosen for the next trap; the bot waits until it can afford all of it. */
  let nextPattern: 'pincer' | 'herd' = 'pincer';

  function startPlan(state: SimState): void {
    const lane = runnerLane(state);
    if (nextPattern === 'herd') {
      const ready =
        canPlace(state, 'dog') &&
        canPlace(state, 'barrier') &&
        state.chaos >= chaosFor(['dog', 'barrier']);
      if (!ready) return;
      // Push him from the dog's side into the barrier; at an edge the dog starts in his lane.
      // The dog goes first so the barrier lands a little further up the road than the dog:
      // the spook comes 2 m before the dog and the forced switch ends on the barrier.
      const target: Lane = lane === 1 ? (rng.next() < 0.5 ? 0 : 2) : 1;
      const dogLane: Lane = lane === 1 ? ((2 - target) as Lane) : lane;
      plan = { kind: 'herd', queue: [place('dog', dogLane), place('barrier', target)] };
    } else {
      const ready =
        canPlace(state, 'barrel') &&
        canPlace(state, 'oil') &&
        state.chaos >= chaosFor(['barrel', 'oil', 'barrier']);
      if (!ready) return;
      // Leave a neighbour open so he must switch; his own lane is always blocked.
      const [a, b] = others(lane);
      const open: Lane = lane === 1 ? (rng.next() < 0.5 ? a : b) : 1;
      const blocked = open === a ? b : a;
      plan = {
        kind: 'pincer',
        open,
        // A barrel in his lane cannot be jumped, so he has to commit sideways.
        queue: [place('barrel', lane), place('oil', blocked)],
        startedAtS: state.clockS,
      };
    }
    nextPattern = rng.next() < HERD_SHARE ? 'herd' : 'pincer';
  }

  function nextCommand(state: SimState): Command | null {
    if (plan.kind === 'none') startPlan(state);
    if (plan.kind === 'none') return null;

    const queued = plan.queue[0];
    if (queued) {
      if (queued.kind === 'place' && !canPlace(state, queued.type)) return null;
      plan.queue.shift();
      if (plan.kind === 'herd' && plan.queue.length === 0) plan = { kind: 'none' };
      return queued;
    }

    if (plan.kind === 'pincer') {
      const committed = runnerLane(state) === plan.open;
      if (committed) {
        const closer = CLOSERS.find((t) => canPlace(state, t));
        if (!closer) return null;
        const open = plan.open;
        plan = { kind: 'none' };
        return place(closer, open);
      }
      if (state.clockS - plan.startedAtS > COMMIT_TIMEOUT_S) plan = { kind: 'none' };
    }
    return null;
  }

  return {
    name: 'TrapperBot',
    act(state) {
      if (state.busts !== lastBusts) {
        // The road was cleared by the bust: start over.
        lastBusts = state.busts;
        plan = { kind: 'none' };
      }
      if (state.status !== 'running') return NO_COMMANDS;
      // Sprint and Double Score are best used straight away; so is anything else held.
      if (state.heldPowerUp !== null && state.activePowerUp === null) {
        return [{ kind: 'usePowerUp' }];
      }
      if (!taps.ready(state.clockS)) return NO_COMMANDS;
      const command = nextCommand(state);
      if (!command) return NO_COMMANDS;
      taps.tap(state.clockS);
      return [command];
    },
  };
}
