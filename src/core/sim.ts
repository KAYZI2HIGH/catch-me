import { decideRunnerAction, updatePerception } from './ai/runnerAi';
import { stepBustHold } from './bust';
import { getAiTier, getRunnerSpeed } from './heat';
import { resolveContacts } from './contacts';
import { collectPassedLoot, getBustCoins } from './loot';
import { OBSTACLE_BEHAVIOURS } from './obstacles';
import { applyPlacements, tickCooldowns } from './placement';
import { applyRevive, safetyNetGapM } from './revive';
import { advanceRunnerTimers, computeEffectiveRunnerSpeed } from './runner';
import {
  activateHeldPowerUp,
  chaosRegenPerS,
  chaserSpeedMps,
  effectiveMultiplier,
  payCrates,
  tickActivePowerUp,
} from './powerups';
import { distancePoints } from './scoring';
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
  let chaos = Math.min(state.chaosMax, state.chaos + chaosRegenPerS(state, clockS) * dt);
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

  let power = {
    heldPowerUp: state.heldPowerUp,
    ...tickActivePowerUp(state.activePowerUp, state.activePowerUpRemainingS, dt, events),
    powerUpsUsed: state.powerUpsUsed,
    chaos,
  };
  if (status === 'running' && commands.some((c) => c.kind === 'usePowerUp')) {
    power = activateHeldPowerUp(power, state.chaosMax, state.powerUpLevels, events);
  }
  chaos = power.chaos;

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
  const tier = getAiTier(state.heat, state.aiTierCap);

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
      runner = { ...runner, intentLane: decision.intentLane };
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

  let loot = [...state.loot];
  let stumblesByType = { ...state.stumblesByType };
  let trapStumbles = state.trapStumbles;
  let lastCrateAtS = state.lastCrateAtS;

  if (status === 'running') {
    const contacts = resolveContacts(
      {
        obstacles,
        loot,
        runner,
        stumblesByType,
        trapStumbles,
        nextEntityId,
        rngState,
        lastCrateAtS,
      },
      prevDistanceM,
      distanceM,
      dt,
      clockS,
      state.heat,
      tier.lookaheadM,
      events,
    );
    ({
      obstacles,
      loot,
      runner,
      stumblesByType,
      trapStumbles,
      nextEntityId,
      rngState,
      lastCrateAtS,
    } = contacts);
  }

  let gapM = state.gapM;
  let bustHoldRemainingS = 0;
  let coins = state.coins;
  let remainingLoot = loot;
  let heldPowerUp = power.heldPowerUp;
  let safetyNetUsed = state.safetyNetUsed;

  if (status === 'running') {
    gapM += (effectiveSpeed - chaserSpeedMps(power)) * dt;
    // A new player always gets to see a bust: no escape before the first one (GDD 10.4).
    if (state.tutorialActive && state.busts === 0 && clockS < TUNING.TUTORIAL_ESCAPE_UNLOCK_S) {
      gapM = Math.min(gapM, TUNING.TUTORIAL_GAP_CLAMP_M);
    }

    const chaserDistanceM = distanceM - gapM;
    const collected = collectPassedLoot(remainingLoot, chaserDistanceM, distanceM);
    remainingLoot = collected.remainingLoot;
    coins += collected.collectedCoins;
    const payout = payCrates(collected.collectedCrates, heldPowerUp, rngState, events);
    heldPowerUp = payout.heldPowerUp;
    rngState = payout.rngState;
    coins += payout.coins;

    if (gapM <= 0) {
      gapM = 0;
      status = 'bust_hold';
      bustHoldRemainingS = TUNING.BUST_HOLD_S;
      const bustCoins = getBustCoins(state.heat);
      coins += bustCoins;
      events.push({ kind: 'lootDropped', coins: bustCoins });
    } else if (gapM >= TUNING.ESCAPE_GAP_M && state.safetyNetLevel > 0 && !safetyNetUsed) {
      // GDD §7.12: the Safety Net absorbs one escape per run.
      safetyNetUsed = true;
      gapM = safetyNetGapM(state.safetyNetLevel);
      runner = { ...runner, safetyNetSlowRemainingS: TUNING.SAFETY_NET_SLOW_DURATION_S };
      events.push({ kind: 'safetyNetUsed' });
    } else if (gapM >= TUNING.ESCAPE_GAP_M) {
      gapM = TUNING.ESCAPE_GAP_M;
      status = 'escaped';
      events.push({ kind: 'escaped' });
    }
  }

  const scorePoints =
    state.scorePoints +
    distancePoints(
      prevDistanceM,
      distanceM,
      effectiveMultiplier({ activePowerUp: power.activePowerUp, multiplier: state.multiplier }),
    );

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
      score: scorePoints + coins,
      scorePoints,
      heldPowerUp,
      activePowerUp: power.activePowerUp,
      activePowerUpRemainingS: power.activePowerUpRemainingS,
      powerUpsUsed: power.powerUpsUsed,
      nextEntityId,
      lastCrateAtS,
      safetyNetUsed,
      usedSafetyNetOrRevive: state.usedSafetyNetOrRevive || safetyNetUsed,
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
