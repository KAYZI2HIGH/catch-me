import { getRunnerSpeed } from './heat';
import { nextRandom } from './rng';
import { computeScore } from './scoring';
import {
  type Command,
  type ObstacleEntity,
  type ObstacleType,
  type RunSummary,
  type SimEvent,
  type SimState,
  type StepResult,
} from './state';
import { OBSTACLES, TUNING } from './tuning';

function cloneCooldowns(cooldowns: Record<ObstacleType, number>): Record<ObstacleType, number> {
  return {
    barrier: cooldowns.barrier,
    oil: cooldowns.oil,
    van: cooldowns.van,
    dog: cooldowns.dog,
    scooter: cooldowns.scooter,
    barrel: cooldowns.barrel,
  };
}

function tickCooldowns(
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

export function step(
  state: SimState,
  commands: readonly Command[],
  dt: number = TUNING.SIM_DT,
): StepResult {
  if (state.status === 'escaped') {
    return { state, events: [] };
  }

  const events: SimEvent[] = [];
  let rngState = state.rngState;
  let chaos = Math.min(state.chaosMax, state.chaos + TUNING.CHAOS_REGEN_PER_S * dt);
  let nextEntityId = state.nextEntityId;
  const cooldowns = tickCooldowns(state.cooldowns, dt);
  const obstacles: ObstacleEntity[] = [];

  for (const obs of state.obstacles) {
    if (!obs.landed) {
      const remaining = obs.dropRemainingS - dt;
      if (remaining <= 0) {
        obstacles.push({ ...obs, dropRemainingS: 0, landed: true });
        events.push({ kind: 'landed', id: obs.id, type: obs.type, lane: obs.lane });
      } else {
        obstacles.push({ ...obs, dropRemainingS: remaining });
      }
    } else if (obs.distanceM >= state.distanceM - TUNING.VISIBLE_BEHIND_M) {
      obstacles.push({ ...obs });
    }
  }

  let countdownRemainingS = state.countdownRemainingS;
  let status: SimState['status'] = state.status;
  if (status === 'countdown') {
    countdownRemainingS = Math.max(0, countdownRemainingS - dt);
    if (countdownRemainingS === 0) {
      status = 'running';
    }
  }

  for (const cmd of commands) {
    if (cmd.kind !== 'place') {
      continue;
    }
    if (status === 'countdown') {
      events.push({ kind: 'placeRejected', reason: 'locked' });
      continue;
    }
    if (!state.unlockedObstacles.includes(cmd.type)) {
      events.push({ kind: 'placeRejected', reason: 'locked' });
      continue;
    }
    if (cooldowns[cmd.type] > 0) {
      events.push({ kind: 'placeRejected', reason: 'cooldown' });
      continue;
    }
    if (cmd.distanceM < TUNING.DROP_ZONE_MIN_M || cmd.distanceM > TUNING.DROP_ZONE_MAX_M) {
      events.push({ kind: 'placeRejected', reason: 'zone' });
      continue;
    }
    const spec = OBSTACLES[cmd.type];
    if (chaos < spec.chaosCost) {
      events.push({ kind: 'placeRejected', reason: 'chaos' });
      continue;
    }

    chaos -= spec.chaosCost;
    cooldowns[cmd.type] = spec.cooldownS;
    const id = nextEntityId;
    nextEntityId += 1;

    // Exercise seeded RNG deterministically for future per-placement rolls.
    const rngStep = nextRandom(rngState);
    rngState = rngStep.nextState;

    obstacles.push({
      id,
      type: cmd.type,
      lane: cmd.lane,
      distanceM: state.distanceM + cmd.distanceM,
      dropRemainingS: TUNING.DROP_ANIMATION_S,
      landed: false,
    });
  }

  const clockS = state.clockS + dt;
  const runnerSpeed = getRunnerSpeed(state.heat, clockS);
  const distanceM = state.distanceM + runnerSpeed * dt;
  let gapM = state.gapM + (runnerSpeed - TUNING.CHASER_SPEED_MPS) * dt;

  if (status === 'running' && gapM >= TUNING.ESCAPE_GAP_M) {
    gapM = TUNING.ESCAPE_GAP_M;
    status = 'escaped';
    events.push({ kind: 'escaped' });
  }

  const score = computeScore(distanceM, state.multiplier, state.coins, state.busts);

  const nextState: SimState = {
    ...state,
    rngState,
    tick: state.tick + 1,
    clockS,
    countdownRemainingS,
    status,
    distanceM,
    gapM,
    chaos,
    score,
    nextEntityId,
    obstacles,
    cooldowns: cloneCooldowns(cooldowns),
    runner: {
      ...state.runner,
      speedMps: runnerSpeed,
    },
  };

  return { state: nextState, events };
}

export function toRunSummary(state: SimState): RunSummary {
  return {
    seed: state.seed,
    durationS: state.clockS,
    distanceM: state.distanceM,
    busts: state.busts,
    heatMax: state.heatMax,
    score: state.score,
    coins: state.coins,
    trapStumbles: state.trapStumbles,
    stumblesByType: { ...state.stumblesByType },
    powerUpsUsed: state.powerUpsUsed,
    usedSafetyNetOrRevive: state.usedSafetyNetOrRevive,
  };
}

/**
 * Deterministic 32-bit FNV-1a hash over canonical JSON of SimState.
 */
export function hashSimState(state: SimState): string {
  const payload = JSON.stringify(state);
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
