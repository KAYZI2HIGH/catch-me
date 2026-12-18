import { OBSTACLE_BEHAVIOURS } from '../obstacles';
import { nextRandom } from '../rng';
import type { Lane, ObstacleEntity, RunnerState } from '../state';
import { OBSTACLES, TUNING, type AiTierSpec } from '../tuning';

interface LaneThreat {
  timeToHitS: number;
  isLow: boolean;
  /** Stun of the first obstacle he would hit; oil counts its slip time. */
  stunS: number;
  isScooter: boolean;
}

/** One thing he could do this tick: hold or switch into `lane`, optionally braking. */
interface Option extends LaneThreat {
  lane: Lane;
  brake: boolean;
  score: number;
}

/** `intentLane` is the lane he is aiming for; Radar shows it (GDD §7.11). */
export type AiDecision =
  | { kind: 'stay'; rngState: number; intentLane: Lane }
  | { kind: 'switch'; targetLane: Lane; rngState: number; intentLane: Lane }
  | { kind: 'jump'; rngState: number; intentLane: Lane }
  | { kind: 'brake'; rngState: number; intentLane: Lane };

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

/**
 * Seconds until he closes `gapM` on an obstacle moving at `forwardMps`, or Infinity.
 * With `brake`, the first SCOOTER_BRAKE_DURATION_S run at ×SCOOTER_BRAKE_FACTOR.
 */
function timeToCover(gapM: number, speedMps: number, forwardMps: number, brake: boolean): number {
  if (gapM <= 0) return 0;
  const closing = speedMps - forwardMps;
  if (!brake) return closing > 0 ? gapM / closing : Infinity;
  const brakeS = TUNING.SCOOTER_BRAKE_DURATION_S;
  const brakedClosing = speedMps * TUNING.SCOOTER_BRAKE_FACTOR - forwardMps;
  const brakedM = brakedClosing * brakeS;
  if (brakedClosing > 0 && gapM <= brakedM) return gapM / brakedClosing;
  return closing > 0 ? brakeS + (gapM - brakedM) / closing : Infinity;
}

function getLaneThreat(
  obstacles: readonly ObstacleEntity[],
  lane: Lane,
  runnerDistanceM: number,
  runnerSpeedMps: number,
  clockS: number,
  tier: AiTierSpec,
  brake: boolean,
): LaneThreat {
  const threat: LaneThreat = { timeToHitS: Infinity, isLow: false, stunS: 0, isScooter: false };
  const safeSpeed = Math.max(0.1, runnerSpeedMps);

  for (const obs of obstacles) {
    if (!obs.landed || obs.firstSeenAtS === null) continue;
    if (clockS - obs.firstSeenAtS < tier.reactionS) continue;
    const spec = OBSTACLES[obs.type];
    const aheadM = obs.distanceM - runnerDistanceM;
    if (aheadM < -spec.hitHalfM || aheadM > tier.lookaheadM) continue;

    // Closing speed covers obstacles that move along the road (van away, barrel toward).
    const behaviour = OBSTACLE_BEHAVIOURS[obs.type];
    const hitS = timeToCover(aheadM - spec.hitHalfM, safeSpeed, behaviour.forwardSpeedMps, brake);
    if (hitS < threat.timeToHitS && behaviour.lanesAt(obs, hitS).includes(lane)) {
      threat.timeToHitS = hitS;
      threat.isLow = spec.height === 'low';
      threat.stunS = spec.stunDurationS;
      threat.isScooter = obs.type === 'scooter';
    }
  }
  return threat;
}

function countIn(lanes: readonly Lane[], lane: Lane): number {
  let n = 0;
  for (const l of lanes) if (l === lane) n += 1;
  return n;
}

/**
 * GDD §7.9 rule 3 order: latest threat first; braking loses ties (it costs speed);
 * then the centre lane, then staying put.
 */
function compareOptions(a: Option, b: Option, currentLane: Lane): number {
  if (a.score !== b.score) return b.score - a.score;
  if (a.brake !== b.brake) return a.brake ? 1 : -1;
  const centerDiff = Math.abs(a.lane - 1) - Math.abs(b.lane - 1);
  if (centerDiff !== 0) return centerDiff;
  if (a.lane === currentLane) return -1;
  if (b.lane === currentLane) return 1;
  return a.lane - b.lane;
}

/** Rule 4: when every option gets hit, take the shortest stun, then the latest hit. */
function compareHits(a: Option, b: Option): number {
  if (a.stunS !== b.stunS) return a.stunS - b.stunS;
  return b.timeToHitS - a.timeToHitS;
}

export function decideRunnerAction(
  obstacles: readonly ObstacleEntity[],
  runner: RunnerState,
  runnerDistanceM: number,
  clockS: number,
  tier: AiTierSpec,
  rngState: number,
  recentPlacementLanes: readonly Lane[] = [],
): AiDecision {
  if (
    runner.stunRemainingS > 0 ||
    runner.switchRemainingS > 0 ||
    runner.jumpRemainingS > 0 ||
    // GDD §7.9: cannot act while slipping or spooked.
    runner.slipRemainingS > 0 ||
    runner.spookRemainingS > 0
  ) {
    return { kind: 'stay', rngState, intentLane: runner.switchTargetLane ?? runner.lane };
  }

  const speed = runner.speedMps;
  const look = (lane: Lane, brake: boolean): LaneThreat =>
    getLaneThreat(obstacles, lane, runnerDistanceM, speed, clockS, tier, brake);

  const current = look(runner.lane, false);
  if (current.timeToHitS === Infinity) {
    return { kind: 'stay', rngState, intentLane: runner.lane };
  }

  // Tier 5 treats lanes the player keeps tapping as less safe than they look.
  const horizonS = tier.lookaheadM / Math.max(0.1, speed);
  const makeOption = (lane: Lane, brake: boolean, threat: LaneThreat): Option => {
    const score = tier.patternMemory
      ? Math.min(threat.timeToHitS, horizonS) -
        countIn(recentPlacementLanes, lane) * TUNING.AI_PATTERN_PENALTY_S
      : threat.timeToHitS;
    return { ...threat, lane, brake, score };
  };

  const options: Option[] = [makeOption(runner.lane, false, current)];
  if (runner.switchCooldownS <= 0 && current.timeToHitS >= TUNING.AI_SWITCH_DURATION_S) {
    for (const lane of [runner.lane - 1, runner.lane + 1]) {
      if (lane < 0 || lane > 2) continue;
      const threat = look(lane as Lane, false);
      // Rule 3: only lanes he can finish switching into before their own threat.
      if (threat.timeToHitS > TUNING.AI_SWITCH_DURATION_S) {
        options.push(makeOption(lane as Lane, false, threat));
      }
    }
  }
  if (current.isScooter && runner.brakeRemainingS <= 0) {
    options.push(makeOption(runner.lane, true, look(runner.lane, true)));
  }

  options.sort((a, b) => compareOptions(a, b, runner.lane));
  let nextRng = rngState;

  const allThreatened = options.every((o) => o.timeToHitS < Infinity);
  if (allThreatened) {
    if (current.isLow && runner.jumpCooldownS <= 0) {
      const jumpRoll = nextRandom(nextRng);
      nextRng = jumpRoll.nextState;
      if (jumpRoll.value < tier.jumpRate) {
        return { kind: 'jump', rngState: nextRng, intentLane: runner.lane };
      }
    }
    options.sort(compareHits);
  }

  let chosen = options[0];
  const secondBest = options[1];
  if (secondBest) {
    const mistakeRoll = nextRandom(nextRng);
    nextRng = mistakeRoll.nextState;
    if (mistakeRoll.value < tier.mistakeRate) {
      chosen = secondBest;
    }
  }

  if (!chosen) return { kind: 'stay', rngState: nextRng, intentLane: runner.lane };
  if (chosen.brake) return { kind: 'brake', rngState: nextRng, intentLane: runner.lane };
  if (chosen.lane !== runner.lane) {
    return { kind: 'switch', targetLane: chosen.lane, rngState: nextRng, intentLane: chosen.lane };
  }
  return { kind: 'stay', rngState: nextRng, intentLane: runner.lane };
}
