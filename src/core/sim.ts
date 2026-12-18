import { decideRunnerAction, updatePerception } from './ai/runnerAi';
import { stepBustHold } from './bust';
import { getAiTier, getRunnerSpeed } from './heat';
import { applyHit, findCollision, isLaneClearNear } from './collision';
import { collectPassedLoot, getBustCoins, getStumbleCoins } from './loot';
import { OBSTACLE_BEHAVIOURS } from './obstacles';
import { chooseSpookLane, findSpookingDog } from './obstacles/dog';
import { applyPlacements, tickCooldowns } from './placement';
import { applyRevive } from './revive';
import { advanceRunnerTimers, computeEffectiveRunnerSpeed } from './runner';
import { computeScore } from './scoring';
import {
  type Command,
  type ObstacleEntity,
  type RunSummary,
  type SimEvent,
  type SimState,
  type StepResult,
} from './state';
import { TUNING } from './tuning';

export function step(
  state: SimState,
  commands: readonly Command[],
  dt: number = TUNING.SIM_DT,
): StepResult {
  if (state.status === 'escaped') {
    for (const cmd of commands) {
      if (cmd.kind === 'revive') {
        const revived = applyRevive(state, cmd.source);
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
    return { state: stepBustHold(state, dt, clockS, events), events };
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
      const moved = OBSTACLE_BEHAVIOURS[obs.type].advance(obs, dt, state.runner.lane);
      if (moved) obstacles.push(moved);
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

  const recentLanes = [...state.recentPlacementLanes];
  const placed = applyPlacements(
    commands,
    { state, status, chaos, cooldowns, obstacles, recentLanes, nextEntityId, rngState },
    events,
  );
  chaos = placed.chaos;
  nextEntityId = placed.nextEntityId;
  rngState = placed.rngState;

  let runner = advanceRunnerTimers(state.runner, dt, clockS);
  const cappedHeat = Math.min(state.heat, (state.aiTierCap - 1) * TUNING.HEAT_PER_TIER);
  const tier = getAiTier(cappedHeat);

  obstacles = updatePerception(obstacles, state.distanceM, tier.lookaheadM, clockS);

  let aiTickAccumulatorS = state.aiTickAccumulatorS + dt;
  if (status === 'running') {
    while (aiTickAccumulatorS >= TUNING.AI_DECISION_INTERVAL_S) {
      aiTickAccumulatorS -= TUNING.AI_DECISION_INTERVAL_S;
      const decision = decideRunnerAction(
        obstacles,
        runner,
        state.distanceM,
        clockS,
        tier,
        rngState,
        recentLanes,
      );
      rngState = decision.rngState;
      if (decision.kind === 'switch') {
        runner = {
          ...runner,
          switchTargetLane: decision.targetLane,
          switchRemainingS: TUNING.AI_SWITCH_DURATION_S,
        };
      } else if (decision.kind === 'brake') {
        runner = { ...runner, brakeRemainingS: TUNING.SCOOTER_BRAKE_DURATION_S };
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
    const hit = findCollision(
      obstacles,
      runner,
      prevDistanceM,
      distanceM,
      dt,
      clockS,
      tier.lookaheadM,
    );
    if (hit) {
      // A hit obstacle is spent; an oil slick dries (DECISIONS 2026-12-18).
      obstacles = obstacles.filter((o) => o.id !== hit.obs.id);
      runner = applyHit(runner, hit.obs);
      stumblesByType[hit.obs.type] += 1;
      if (hit.trap) {
        trapStumbles += 1;
      }
      const dropCoins = getStumbleCoins(state.heat);
      loot.push({ id: nextEntityId, lane: runner.lane, distanceM, coins: dropCoins });
      nextEntityId += 1;
      events.push({ kind: 'stumble', type: hit.obs.type, trap: hit.trap });
      events.push({ kind: 'lootDropped', coins: dropCoins });
    }

    // A spook is a forced shift, so it ignores the lane-change cooldown and slip lock,
    // but a switch already under way cannot be interrupted (GDD §7.9).
    const spooker =
      runner.switchRemainingS > 0 || runner.stunRemainingS > 0
        ? null
        : findSpookingDog(obstacles, runner, distanceM);
    if (spooker) {
      const spook = chooseSpookLane(
        spooker,
        runner,
        (lane) => isLaneClearNear(obstacles, lane, distanceM),
        rngState,
      );
      rngState = spook.rngState;
      obstacles = obstacles.filter((o) => o.id !== spooker.id);
      runner = {
        ...runner,
        spookRemainingS: TUNING.DOG_NO_CONTROL_S,
        switchTargetLane: spook.lane,
        switchRemainingS: spook.lane === null ? 0 : TUNING.AI_SWITCH_DURATION_S,
      };
      events.push({ kind: 'spooked' });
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
      recentPlacementLanes: recentLanes,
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
