import { nextRandom } from './rng';
import type { Command, ObstacleEntity, ObstacleType, SimEvent, SimState } from './state';
import { OBSTACLES, TUNING } from './tuning';

export function tickCooldowns(
  cooldowns: Record<ObstacleType, number>,
  dt: number,
): Record<ObstacleType, number> {
  return {
    barrier: Math.max(0, cooldowns.barrier - dt),
    oil: Math.max(0, cooldowns.oil - dt),
    van: Math.max(0, cooldowns.van - dt),
    dog: Math.max(0, cooldowns.dog - dt),
    scooter: Math.max(0, cooldowns.scooter - dt),
    barrel: Math.max(0, cooldowns.barrel - dt),
  };
}

export interface PlacementInput {
  state: SimState;
  status: SimState['status'];
  chaos: number;
  cooldowns: Record<ObstacleType, number>;
  obstacles: ObstacleEntity[];
  nextEntityId: number;
  rngState: number;
}

export interface PlacementResult {
  chaos: number;
  nextEntityId: number;
  rngState: number;
}

/**
 * GDD §7.5: placement needs the obstacle unlocked, off cooldown and chaos above zero;
 * it consumes up to the listed cost and deploys a fixed 13 m ahead. Mutates `cooldowns`
 * and `obstacles`, which are fresh per-step copies owned by the caller.
 */
export function applyPlacements(
  commands: readonly Command[],
  input: PlacementInput,
  events: SimEvent[],
): PlacementResult {
  const { state, status, cooldowns, obstacles } = input;
  let { chaos, nextEntityId, rngState } = input;

  for (const cmd of commands) {
    if (cmd.kind !== 'place') continue;
    if (status === 'countdown' || !state.unlockedObstacles.includes(cmd.type)) {
      events.push({ kind: 'placeRejected', reason: 'locked' });
      continue;
    }
    if (cooldowns[cmd.type] > 0) {
      events.push({ kind: 'placeRejected', reason: 'cooldown' });
      continue;
    }
    const spec = OBSTACLES[cmd.type];
    if (state.chaos <= 0 || chaos <= 0) {
      events.push({ kind: 'placeRejected', reason: 'chaos' });
      continue;
    }

    chaos = Math.max(0, chaos - spec.chaosCost);
    cooldowns[cmd.type] = spec.cooldownS;
    obstacles.push({
      id: nextEntityId,
      type: cmd.type,
      lane: cmd.lane,
      distanceM: state.distanceM + TUNING.OBSTACLE_DEPLOY_DISTANCE_M,
      dropRemainingS: TUNING.DROP_ANIMATION_S,
      landed: false,
      firstSeenAtS: null,
    });
    nextEntityId += 1;
    rngState = nextRandom(rngState).nextState;
  }

  return { chaos, nextEntityId, rngState };
}
