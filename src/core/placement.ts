import { chooseScooterSide } from './obstacles/scooter';
import { chooseVanSecondLane } from './obstacles/van';
import { nextRandom } from './rng';
import type { Command, Lane, ObstacleEntity, ObstacleType, SimEvent, SimState } from './state';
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
  /** Fresh copy of `recentPlacementLanes`, mutated in place. */
  recentLanes: Lane[];
  nextEntityId: number;
  rngState: number;
}

export interface PlacementResult {
  chaos: number;
  nextEntityId: number;
  rngState: number;
}

/**
 * GDD §7.5: placement needs the obstacle unlocked, off cooldown and its full chaos cost
 * (DECISIONS 2026-12-18);
 * it consumes up to the listed cost and deploys a fixed 13 m ahead. Mutates `cooldowns`
 * and `obstacles`, which are fresh per-step copies owned by the caller.
 */
export function applyPlacements(
  commands: readonly Command[],
  input: PlacementInput,
  events: SimEvent[],
): PlacementResult {
  const { state, status, cooldowns, obstacles, recentLanes } = input;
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
    if (chaos < spec.chaosCost) {
      events.push({ kind: 'placeRejected', reason: 'chaos' });
      continue;
    }

    chaos -= spec.chaosCost;
    cooldowns[cmd.type] = spec.cooldownS;
    rngState = nextRandom(rngState).nextState;

    let lane2: Lane | null = null;
    let side: -1 | 0 | 1 = 0;
    let dropRemainingS: number = TUNING.DROP_ANIMATION_S;
    if (cmd.type === 'van') {
      const pick = chooseVanSecondLane(cmd.lane, state.runner.lane, rngState);
      lane2 = pick.lane2;
      rngState = pick.rngState;
    } else if (cmd.type === 'scooter') {
      const pick = chooseScooterSide(cmd.lane, rngState);
      side = pick.side;
      rngState = pick.rngState;
      // The scooter does not drop: it enters after the horn-and-arrow telegraph.
      dropRemainingS = TUNING.SCOOTER_TELEGRAPH_S;
      events.push({ kind: 'telegraph', type: 'scooter', side });
    }

    recentLanes.push(cmd.lane);
    if (recentLanes.length > TUNING.AI_PATTERN_MEMORY_SIZE) recentLanes.shift();

    obstacles.push({
      id: nextEntityId,
      type: cmd.type,
      lane: cmd.lane,
      lane2,
      lanePos: cmd.lane,
      side,
      progress: 0,
      distanceM: state.distanceM + TUNING.OBSTACLE_DEPLOY_DISTANCE_M,
      dropRemainingS,
      landed: false,
      firstSeenAtS: null,
    });
    nextEntityId += 1;
  }

  return { chaos, nextEntityId, rngState };
}
