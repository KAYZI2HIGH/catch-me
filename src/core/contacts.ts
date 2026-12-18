import { applyHit, findCollision, isLaneClearNear } from './collision';
import { getStumbleCoins, rollCrate } from './loot';
import { chooseSpookLane, findSpookingDog } from './obstacles/dog';
import type { LootEntity, ObstacleEntity, ObstacleType, RunnerState, SimEvent } from './state';
import { TUNING } from './tuning';

/** Per-step working set for Runner contacts. The arrays are fresh copies owned by the step. */
export interface ContactInput {
  obstacles: ObstacleEntity[];
  loot: LootEntity[];
  runner: RunnerState;
  stumblesByType: Record<ObstacleType, number>;
  trapStumbles: number;
  nextEntityId: number;
  rngState: number;
  lastCrateAtS: number;
}

/**
 * Collisions (stumble, slip), their loot and crate drops (GDD §7.6, §7.10), then the dog
 * spook (§7.8). Returns the updated working set.
 */
export function resolveContacts(
  input: ContactInput,
  prevDistanceM: number,
  distanceM: number,
  dt: number,
  clockS: number,
  heat: number,
  lookaheadM: number,
  events: SimEvent[],
): ContactInput {
  let { obstacles, runner, trapStumbles, nextEntityId, rngState, lastCrateAtS } = input;
  const { loot, stumblesByType } = input;

  const hit = findCollision(obstacles, runner, prevDistanceM, distanceM, dt, clockS, lookaheadM);
  if (hit) {
    // A hit obstacle is spent; an oil slick dries (DECISIONS 2026-12-18).
    obstacles = obstacles.filter((o) => o.id !== hit.obs.id);
    runner = applyHit(runner, hit.obs);
    stumblesByType[hit.obs.type] += 1;
    if (hit.trap) trapStumbles += 1;

    const dropCoins = getStumbleCoins(heat);
    loot.push({ id: nextEntityId, lane: runner.lane, distanceM, coins: dropCoins, crate: false });
    nextEntityId += 1;
    events.push({ kind: 'stumble', type: hit.obs.type, trap: hit.trap });
    events.push({ kind: 'lootDropped', coins: dropCoins });

    const crate = rollCrate(clockS, lastCrateAtS, rngState);
    rngState = crate.rngState;
    if (crate.drop) {
      loot.push({ id: nextEntityId, lane: runner.lane, distanceM, coins: 0, crate: true });
      nextEntityId += 1;
      lastCrateAtS = clockS;
      events.push({ kind: 'crateDropped' });
    }
  }

  // A spook is a forced shift, so it ignores the lane-change cooldown and slip lock,
  // but a switch already under way cannot be interrupted (GDD §7.9).
  const spooker =
    runner.switchRemainingS > 0 || runner.stunRemainingS > 0
      ? null
      : findSpookingDog(obstacles, runner, distanceM);
  if (spooker) {
    const current = obstacles;
    const spook = chooseSpookLane(
      spooker,
      runner,
      (lane) => isLaneClearNear(current, lane, distanceM),
      rngState,
    );
    rngState = spook.rngState;
    obstacles = obstacles.filter((o) => o.id !== spooker.id);
    runner = {
      ...runner,
      spookRemainingS: TUNING.DOG_NO_CONTROL_S,
      switchTargetLane: spook.lane,
      switchRemainingS: spook.lane === null ? 0 : TUNING.AI_SWITCH_DURATION_S,
      intentLane: spook.lane ?? runner.lane,
    };
    events.push({ kind: 'spooked' });
  }

  return {
    obstacles,
    loot,
    runner,
    stumblesByType,
    trapStumbles,
    nextEntityId,
    rngState,
    lastCrateAtS,
  };
}
