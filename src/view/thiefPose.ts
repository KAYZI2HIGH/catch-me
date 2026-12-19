import type { Lane, RunnerState } from '../core/state';
import { TUNING } from '../core/tuning';
import { THIEF_SKINS, type ThiefSkin } from './keys';

/** Visual state only; the simulation timers stay authoritative (GDD §13.0.1). */
export type ThiefPose = 'run' | 'jump' | 'switch' | 'stumble' | 'slip' | 'spooked' | 'busted';

/** Each new thief wears the next skin in turn (GDD §7.9); behaviour depends only on heat. */
export function thiefSkin(busts: number): ThiefSkin {
  return THIEF_SKINS[Math.max(0, busts) % THIEF_SKINS.length] ?? 'classic';
}

/** The slip pose spins two full turns over the slip (design board 3, DECISIONS 2026-12-18 #7). */
export function thiefSlipAngle(runner: RunnerState): number {
  if (runner.slipRemainingS <= 0) return 0;
  const t = 1 - runner.slipRemainingS / TUNING.OIL_DURATION_S;
  return 720 * Math.min(Math.max(t, 0), 1);
}

export const THIEF_RUN_BASE_FPS = 8;
export const THIEF_RUN_MAX_FPS = 12;
/** Jump pose scales up to this at the top of the arc (design board "Pip states"). */
export const THIEF_JUMP_PEAK_SCALE = 1.15;

/** 8 fps at base speed, linear in Runner speed, 12 fps at the 12 m/s cap and above. */
export function thiefRunFps(speedMps: number): number {
  const base = TUNING.RUNNER_BASE_SPEED_MPS;
  const span = TUNING.RUNNER_SPEED_CAP_MPS - base;
  const t = Math.min(Math.max((speedMps - base) / span, 0), 1);
  return THIEF_RUN_BASE_FPS + t * (THIEF_RUN_MAX_FPS - THIEF_RUN_BASE_FPS);
}

/** `busted` is the bust hold (Bruno has him); a forced dog shift shows `spooked`, not `switch`. */
export function thiefPose(runner: RunnerState, busted = false): ThiefPose {
  if (busted) return 'busted';
  if (runner.stunRemainingS > 0) return 'stumble';
  if (runner.slipRemainingS > 0) return 'slip';
  if (runner.spookRemainingS > 0) return 'spooked';
  if (runner.jumpRemainingS > 0) return 'jump';
  if (runner.switchTargetLane !== null && runner.switchRemainingS > 0) return 'switch';
  return 'run';
}

export function laneCenterX(lane: Lane): number {
  return TUNING.LANE_WIDTH_PX * lane + TUNING.LANE_WIDTH_PX / 2;
}

/** The sim changes lane at the end of a switch; the view slides across it. */
export function thiefX(runner: RunnerState): number {
  const from = laneCenterX(runner.lane);
  if (runner.switchTargetLane === null || runner.switchRemainingS <= 0) return from;
  const progress = 1 - runner.switchRemainingS / TUNING.AI_SWITCH_DURATION_S;
  const t = Math.min(Math.max(progress, 0), 1);
  return from + (laneCenterX(runner.switchTargetLane) - from) * t;
}

export function thiefJumpScale(runner: RunnerState): number {
  if (runner.jumpRemainingS <= 0) return 1;
  const t = 1 - runner.jumpRemainingS / TUNING.AI_JUMP_AIRTIME_S;
  return 1 + (THIEF_JUMP_PEAK_SCALE - 1) * Math.sin(Math.PI * Math.min(Math.max(t, 0), 1));
}
