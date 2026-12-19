import type { RunnerState } from './state';
import { TUNING } from './tuning';

/** Counts down every runner timer for one step and completes a lane switch when it ends. */
export function advanceRunnerTimers(runner: RunnerState, dt: number, clockS: number): RunnerState {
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

  // A slip ends with the same short immunity as a stumble, so oil cannot chain-lock him.
  const slipRemainingS = Math.max(0, runner.slipRemainingS - dt);
  if (runner.slipRemainingS > 0 && slipRemainingS === 0) {
    immunityRemainingS = TUNING.STUMBLE_IMMUNITY_S;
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
    slipRemainingS,
    spookRemainingS: Math.max(0, runner.spookRemainingS - dt),
    brakeRemainingS: Math.max(0, runner.brakeRemainingS - dt),
    jumpRemainingS: Math.max(0, runner.jumpRemainingS - dt),
    jumpCooldownS: Math.max(0, runner.jumpCooldownS - dt),
    switchTargetLane,
    switchRemainingS,
    switchCooldownS,
    lastLaneChangeAtS,
    reviveSlowRemainingS: Math.max(0, runner.reviveSlowRemainingS - dt),
    safetyNetSlowRemainingS: Math.max(0, runner.safetyNetSlowRemainingS - dt),
  };
}

export function computeEffectiveRunnerSpeed(baseSpeed: number, runner: RunnerState): number {
  let factor = 1.0;
  if (runner.stunRemainingS > 0) {
    factor *= TUNING.STUMBLE_SPEED_FACTOR;
  } else if (runner.rampRemainingS > 0) {
    const progress = 1 - runner.rampRemainingS / TUNING.STUMBLE_RAMP_BACK_S;
    factor *= TUNING.STUMBLE_SPEED_FACTOR + (1 - TUNING.STUMBLE_SPEED_FACTOR) * progress;
  }
  if (runner.brakeRemainingS > 0) {
    factor *= TUNING.SCOOTER_BRAKE_FACTOR;
  }
  if (runner.slipRemainingS > 0) {
    factor *= TUNING.OIL_SPEED_FACTOR;
  }
  if (runner.safetyNetSlowRemainingS > 0) {
    factor *= TUNING.SAFETY_NET_SLOW_FACTOR;
  }
  if (runner.reviveSlowRemainingS > 0) {
    factor *= TUNING.REVIVE_SLOW_FACTOR;
  }
  return baseSpeed * factor;
}
