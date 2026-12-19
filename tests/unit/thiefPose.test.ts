import { describe, expect, it } from 'vitest';
import { createInitialState, type RunnerState } from '../../src/core/state';
import { TUNING } from '../../src/core/tuning';
import {
  thiefJumpScale,
  thiefPose,
  thiefRunFps,
  thiefSkin,
  thiefSlipAngle,
  thiefX,
} from '../../src/view/thiefPose';

function runner(overrides: Partial<RunnerState> = {}): RunnerState {
  return { ...createInitialState(1).runner, ...overrides };
}

describe('thief view helpers (GDD §13.0.1)', () => {
  it('runs at 8 fps at base speed, scaling to 12 fps at the 12 m/s cap', () => {
    expect(thiefRunFps(TUNING.RUNNER_BASE_SPEED_MPS)).toBe(8);
    expect(thiefRunFps(10)).toBe(10);
    expect(thiefRunFps(TUNING.RUNNER_SPEED_CAP_MPS)).toBe(12);
    expect(thiefRunFps(14)).toBe(12); // anti-marathon speeds stay capped
    expect(thiefRunFps(8 * 0.3)).toBe(8); // stumble slowdown never drops below base
  });

  it('picks busted, stumble, slip, spooked, jump, switch, then run', () => {
    expect(thiefPose(runner())).toBe('run');
    expect(thiefPose(runner({ switchTargetLane: 2, switchRemainingS: 0.1 }))).toBe('switch');
    expect(
      thiefPose(runner({ jumpRemainingS: 0.3, switchTargetLane: 2, switchRemainingS: 0.1 })),
    ).toBe('jump');
    expect(thiefPose(runner({ stunRemainingS: 0.5, jumpRemainingS: 0.3 }))).toBe('stumble');
    expect(thiefPose(runner({ slipRemainingS: 0.5 }))).toBe('slip');
    expect(
      thiefPose(runner({ spookRemainingS: 0.2, switchTargetLane: 0, switchRemainingS: 0.1 })),
    ).toBe('spooked');
    expect(thiefPose(runner({ stunRemainingS: 0.5 }), true)).toBe('busted');
  });

  it('spins the slip two full turns and rotates skins with each new thief', () => {
    expect(thiefSlipAngle(runner())).toBe(0);
    expect(thiefSlipAngle(runner({ slipRemainingS: TUNING.OIL_DURATION_S / 2 }))).toBeCloseTo(360);
    expect([0, 1, 2, 3, 4].map(thiefSkin)).toEqual(['classic', 'cone', 'owl', 'crown', 'classic']);
  });

  it('slides across a lane switch and peaks at 1.15 scale mid-jump', () => {
    const half = TUNING.AI_SWITCH_DURATION_S / 2;
    expect(thiefX(runner({ lane: 1 }))).toBe(270);
    expect(thiefX(runner({ lane: 1, switchTargetLane: 2, switchRemainingS: half }))).toBe(360);
    expect(thiefJumpScale(runner())).toBe(1);
    expect(thiefJumpScale(runner({ jumpRemainingS: TUNING.AI_JUMP_AIRTIME_S / 2 }))).toBeCloseTo(
      1.15,
    );
  });
});
