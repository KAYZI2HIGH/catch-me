import { decideRunnerAction, updatePerception } from './ai/runnerAi';
import { getAiTier, getRunnerSpeed } from './heat';
import { collectPassedLoot, getBustCoins, getStumbleCoins } from './loot';
import { resolveBarrierCollision } from './obstacles/barrier';
import { nextRandom } from './rng';
import { computeScore } from './scoring';
import {
  type Command,
  type ObstacleEntity,
  type ObstacleType,
  type RunSummary,
  type RunnerState,
  type SimEvent,
  type SimState,
  type StepResult,
} from './state';
import { OBSTACLES, TUNING } from './tuning';

function tickCooldowns(cooldowns: Record<ObstacleType, number>, dt: number): Record<ObstacleType, number> {
  return {
    barrier: Math.max(0, cooldowns.barrier - dt),
    oil: Math.max(0, cooldowns.oil - dt),
    van: Math.max(0, cooldowns.van - dt),
    dog: Math.max(0, cooldowns.dog - dt),
    scooter: Math.max(0, cooldowns.scooter - dt),
    barrel: Math.max(0, cooldowns.barrel - dt),
  };
}

function advanceRunnerTimers(runner: RunnerState, dt: number, clockS: number): RunnerState {
  let stunRemainingS = runner.stunRemainingS;
  let rampRemainingS = runner.rampRemainingS;
  let immunityRemainingS = Math.max(0, runner.immunityRemainingS - dt);

  if (stunRemainingS > 0) {
    stunRemainingS = stunRemainingS - dt;
    if (stunRemainingS <= 1e-6) {
      stunRemainingS = 0;
      rampRemainingS = TUNING.STUMBLE_RAMP_BACK_S;
      immunityRemainingS = TUNING.STUMBLE_IMMUNITY_S;
    }
  } else if (rampRemainingS > 0) {
    rampRemainingS = rampRemainingS - dt;
    if (rampRemainingS <= 1e-6) {
      rampRemainingS = 0;
    }
  }

  let lane = runner.lane;
  let switchTargetLane = runner.switchTargetLane;
  let switchRemainingS = runner.switchRemainingS;
  let switchCooldownS = Math.max(0, runner.switchCooldownS - dt);
  let lastLaneChangeAtS = runner.lastLaneChangeAtS;

  if (switchRemainingS > 0 && switchTargetLane !== null) {
    switchRemainingS = switchRemainingS - dt;
    if (switchRemainingS <= 1e-6) {
      switchRemainingS = 0;
      lane = switchTargetLane;
      switchTargetLane = null;
      switchCooldownS = TUNING.AI_SWITCH_COOLDOWN_S;
      lastLaneChangeAtS = clockS;
    }
  }

  return {
    ...runner,
    lane,
    stunRemainingS,
    rampRemainingS,
    immunityRemainingS,
    slipRemainingS: Math.max(0, runner.slipRemainingS - dt),
    jumpRemainingS: Math.max(0, runner.jumpRemainingS - dt),
    jumpCooldownS: Math.max(0, runner.jumpCooldownS - dt),
    switchTargetLane,
    switchRemainingS,
    switchCooldownS,
    lastLaneChangeAtS,
    reviveSlowRemainingS: Math.max(0, runner.reviveSlowRemainingS - dt),
  };
}

function computeEffectiveRunnerSpeed(baseSpeed: number, runner: RunnerState): number {
  let factor = 1.0;
  if (runner.stunRemainingS > 0) {
    factor *= TUNING.STUMBLE_SPEED_FACTOR;
  } else if (runner.rampRemainingS > 0) {
    const progress = 1 - runner.rampRemainingS / TUNING.STUMBLE_RAMP_BACK_S;
    factor *= TUNING.STUMBLE_SPEED_FACTOR + (1 - TUNING.STUMBLE_SPEED_FACTOR) * progress;
  }
  if (runner.reviveSlowRemainingS > 0) {
    factor *= TUNING.REVIVE_SLOW_FACTOR;
  }
  return baseSpeed * factor;
}

function handleReviveCommand(state: SimState, source: 'ad' | 'key'): SimState {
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

export function step(state: SimState, commands: readonly Command[], dt: number = TUNING.SIM_DT): StepResult {
  if (state.status === 'escaped') {
    for (const cmd of commands) {
      if (cmd.kind === 'revive') {
        const revived = handleReviveCommand(state, cmd.source);
        if (revived !== state) {
          return { state: revived, events: [] };
        }
      }
    }
    return { state, events: [] };
  }

  const events: SimEvent[] = [];
  const clockS = state.clockS + dt;

  if (state.status === 'bust_hold') {
    const remaining = Math.max(0, state.bustHoldRemainingS - dt);
    if (remaining === 0) {
      const nextHeat = state.heat + 1;
      const nextBusts = state.busts + 1;
      events.push({ kind: 'busted', heat: nextHeat });
      const nextState: SimState = {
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
        score: computeScore(state.distanceM, state.multiplier, state.coins, nextBusts),
        runner: {
          ...state.runner,
          lane: 1,
          speedMps: getRunnerSpeed(nextHeat, clockS),
          stunRemainingS: 0,
          rampRemainingS: 0,
          immunityRemainingS: 0,
          jumpRemainingS: 0,
          switchTargetLane: null,
          switchRemainingS: 0,
        },
      };
      return { state: nextState, events };
    }
    return {
      state: { ...state, tick: state.tick + 1, clockS, bustHoldRemainingS: remaining },
      events,
    };
  }

  let rngState = state.rngState;
  let chaos = Math.min(state.chaosMax, state.chaos + TUNING.CHAOS_REGEN_PER_S * dt);
  let nextEntityId = state.nextEntityId;
  const cooldowns = tickCooldowns(state.cooldowns, dt);
  let obstacles: ObstacleEntity[] = [];

  for (const obs of state.obstacles) {
    if (!obs.landed) {
      const remaining = obs.dropRemainingS - dt;
      if (remaining <= 1e-6) {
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

  let runner = advanceRunnerTimers(state.runner, dt, clockS);
  const cappedHeat = Math.min(state.heat, (state.aiTierCap - 1) * TUNING.HEAT_PER_TIER);
  const tier = getAiTier(cappedHeat);

  obstacles = updatePerception(obstacles, state.distanceM, tier.lookaheadM, clockS);

  let aiTickAccumulatorS = state.aiTickAccumulatorS + dt;
  if (status === 'running') {
    while (aiTickAccumulatorS >= TUNING.AI_DECISION_INTERVAL_S) {
      aiTickAccumulatorS -= TUNING.AI_DECISION_INTERVAL_S;
      const decision = decideRunnerAction(obstacles, runner, state.distanceM, clockS, tier, rngState);
      rngState = decision.rngState;
      if (decision.kind === 'switch') {
        runner = {
          ...runner,
          switchTargetLane: decision.targetLane,
          switchRemainingS: TUNING.AI_SWITCH_DURATION_S,
        };
      } else if (decision.kind === 'jump') {
        runner = {
          ...runner,
          jumpRemainingS: TUNING.AI_JUMP_AIRTIME_S,
          jumpCooldownS: TUNING.AI_JUMP_COOLDOWN_S,
        };
      }
    }
  }

  const baseSpeed = getRunnerSpeed(state.heat, Math.max(0, clockS));
  const effectiveSpeed = computeEffectiveRunnerSpeed(baseSpeed, runner);
  const prevDistanceM = state.distanceM;
  const distanceM = prevDistanceM + effectiveSpeed * dt;
  runner = { ...runner, speedMps: effectiveSpeed };

  const loot = [...state.loot];
  const stumblesByType = { ...state.stumblesByType };
  let trapStumbles = state.trapStumbles;

  if (status === 'running') {
    const hit = resolveBarrierCollision(
      obstacles,
      runner,
      prevDistanceM,
      distanceM,
      clockS,
      tier.lookaheadM,
    );
    if (hit.hitObstacleId !== null) {
      obstacles = obstacles.filter((o) => o.id !== hit.hitObstacleId);
      runner = {
        ...runner,
        stunRemainingS: OBSTACLES.barrier.stunDurationS,
        rampRemainingS: 0,
        switchTargetLane: null,
        switchRemainingS: 0,
      };
      stumblesByType.barrier += 1;
      if (hit.trap) {
        trapStumbles += 1;
      }
      const dropCoins = getStumbleCoins(state.heat);
      loot.push({ id: nextEntityId, lane: runner.lane, distanceM, coins: dropCoins });
      nextEntityId += 1;
      events.push({ kind: 'stumble', type: 'barrier', trap: hit.trap });
      events.push({ kind: 'lootDropped', coins: dropCoins });
    }
  }

  let gapM = state.gapM;
  let bustHoldRemainingS = 0;
  let coins = state.coins;
  let remainingLoot = loot;

  if (status === 'running') {
    gapM += (effectiveSpeed - TUNING.CHASER_SPEED_MPS) * dt;
    if (state.tutorialActive && clockS < TUNING.TUTORIAL_ESCAPE_UNLOCK_S) {
      gapM = Math.min(gapM, TUNING.TUTORIAL_GAP_CLAMP_M);
    }

    const chaserDistanceM = distanceM - gapM;
    const collected = collectPassedLoot(remainingLoot, chaserDistanceM, distanceM);
    remainingLoot = collected.remainingLoot;
    coins += collected.collectedCoins;

    if (gapM <= 0) {
      gapM = 0;
      status = 'bust_hold';
      bustHoldRemainingS = TUNING.BUST_HOLD_S;
      const bustCoins = getBustCoins(state.heat);
      coins += bustCoins;
      events.push({ kind: 'lootDropped', coins: bustCoins });
    } else if (gapM >= TUNING.ESCAPE_GAP_M) {
      gapM = TUNING.ESCAPE_GAP_M;
      status = 'escaped';
      events.push({ kind: 'escaped' });
    }
  }

  const score = computeScore(distanceM, state.multiplier, coins, state.busts);

  return {
    state: {
      ...state,
      rngState,
      tick: state.tick + 1,
      clockS,
      countdownRemainingS,
      bustHoldRemainingS,
      aiTickAccumulatorS,
      status,
      distanceM,
      gapM,
      chaos,
      coins,
      score,
      nextEntityId,
      obstacles,
      loot: remainingLoot,
      cooldowns,
      runner,
      trapStumbles,
      stumblesByType,
    },
    events,
  };
}

export function toRunSummary(state: SimState): RunSummary {
  return {
    seed: state.seed,
    durationS: Math.max(0, state.clockS),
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

export function hashSimState(state: SimState): string {
  const payload = JSON.stringify(state);
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
