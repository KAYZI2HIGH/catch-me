import { OBSTACLE_BEHAVIOURS } from '../obstacles';
import { nextRandom } from '../rng';
import type { Lane, ObstacleEntity, RunnerState } from '../state';
import { OBSTACLES, TUNING, type AiTierSpec } from '../tuning';

interface LaneThreat {
  lane: Lane;
  timeToHitS: number;
  isLow: boolean;
}

export type AiDecision =
  | { kind: 'stay'; rngState: number }
  | { kind: 'switch'; targetLane: Lane; rngState: number }
  | { kind: 'jump'; rngState: number };

export function updatePerception(
  obstacles: readonly ObstacleEntity[],
  runnerDistanceM: number,
  lookaheadM: number,
  clockS: number,
): ObstacleEntity[] {
  return obstacles.map((obs) => {
    if (
      obs.landed &&
      obs.firstSeenAtS === null &&
      obs.distanceM >= runnerDistanceM - OBSTACLES[obs.type].hitHalfM &&
      obs.distanceM <= runnerDistanceM + lookaheadM
    ) {
      return { ...obs, firstSeenAtS: clockS };
    }
    return obs;
  });
}

function getLaneThreat(
  obstacles: readonly ObstacleEntity[],
  lane: Lane,
  runnerDistanceM: number,
  runnerSpeedMps: number,
  clockS: number,
  tier: AiTierSpec,
): LaneThreat {
  let timeToHitS = Infinity;
  let isLow = false;
  const safeSpeed = Math.max(0.1, runnerSpeedMps);

  for (const obs of obstacles) {
    if (!obs.landed || obs.firstSeenAtS === null) {
      continue;
    }
    if (clockS - obs.firstSeenAtS < tier.reactionS) {
      continue;
    }
    const spec = OBSTACLES[obs.type];
    const aheadM = obs.distanceM - runnerDistanceM;
    if (aheadM < -spec.hitHalfM || aheadM > tier.lookaheadM) {
      continue;
    }
    // Closing speed covers obstacles that move along the road (van away, barrel toward).
    const behaviour = OBSTACLE_BEHAVIOURS[obs.type];
    const closingMps = safeSpeed - behaviour.forwardSpeedMps;
    const gapM = Math.max(0, aheadM - spec.hitHalfM);
    if (gapM > 0 && closingMps <= 0) {
      continue;
    }
    const hitS = gapM === 0 ? 0 : gapM / closingMps;
    if (hitS < timeToHitS && behaviour.lanesAt(obs, hitS).includes(lane)) {
      timeToHitS = hitS;
      isLow = spec.height === 'low';
    }
  }

  return { lane, timeToHitS, isLow };
}

function compareThreats(a: LaneThreat, b: LaneThreat, currentLane: Lane): number {
  if (a.timeToHitS !== b.timeToHitS) {
    return b.timeToHitS - a.timeToHitS;
  }
  const centerDiff = Math.abs(a.lane - 1) - Math.abs(b.lane - 1);
  if (centerDiff !== 0) {
    return centerDiff;
  }
  if (a.lane === currentLane) return -1;
  if (b.lane === currentLane) return 1;
  return a.lane - b.lane;
}

export function decideRunnerAction(
  obstacles: readonly ObstacleEntity[],
  runner: RunnerState,
  runnerDistanceM: number,
  clockS: number,
  tier: AiTierSpec,
  rngState: number,
): AiDecision {
  if (
    runner.stunRemainingS > 0 ||
    runner.switchRemainingS > 0 ||
    runner.jumpRemainingS > 0 ||
    // GDD §7.9: cannot act while slipping or spooked.
    runner.slipRemainingS > 0 ||
    runner.spookRemainingS > 0
  ) {
    return { kind: 'stay', rngState };
  }

  const currentThreat = getLaneThreat(
    obstacles,
    runner.lane,
    runnerDistanceM,
    runner.speedMps,
    clockS,
    tier,
  );
  if (currentThreat.timeToHitS === Infinity) {
    return { kind: 'stay', rngState };
  }

  const candidateLanes: Lane[] = [runner.lane];
  const canFinishLaneSwitch = currentThreat.timeToHitS >= TUNING.AI_SWITCH_DURATION_S;
  if (runner.switchCooldownS <= 0 && canFinishLaneSwitch) {
    if (runner.lane > 0) candidateLanes.push((runner.lane - 1) as Lane);
    if (runner.lane < 2) candidateLanes.push((runner.lane + 1) as Lane);
  }

  const ranked = candidateLanes
    .map((lane) => getLaneThreat(obstacles, lane, runnerDistanceM, runner.speedMps, clockS, tier))
    .filter(
      (threat) => threat.lane === runner.lane || threat.timeToHitS > TUNING.AI_SWITCH_DURATION_S,
    )
    .sort((a, b) => compareThreats(a, b, runner.lane));

  const best = ranked[0];
  if (!best) {
    return { kind: 'stay', rngState };
  }

  let nextRng = rngState;

  // If every reachable lane is threatened, try jumping over a low threat if ready.
  if (best.timeToHitS < Infinity && currentThreat.isLow && runner.jumpCooldownS <= 0) {
    const jumpRoll = nextRandom(nextRng);
    nextRng = jumpRoll.nextState;
    if (jumpRoll.value < tier.jumpRate) {
      return { kind: 'jump', rngState: nextRng };
    }
  }

  let chosen = best;
  const secondBest = ranked[1];
  if (secondBest) {
    const mistakeRoll = nextRandom(nextRng);
    nextRng = mistakeRoll.nextState;
    if (mistakeRoll.value < tier.mistakeRate) {
      chosen = secondBest;
    }
  }

  if (chosen.lane !== runner.lane && runner.switchCooldownS <= 0) {
    return { kind: 'switch', targetLane: chosen.lane, rngState: nextRng };
  }

  return { kind: 'stay', rngState: nextRng };
}
