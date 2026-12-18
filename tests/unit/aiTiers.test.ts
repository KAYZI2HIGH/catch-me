import { describe, expect, it } from 'vitest';
import { decideRunnerAction } from '../../src/core/ai/runnerAi';
import { getAiTier } from '../../src/core/heat';
import { computeEffectiveRunnerSpeed } from '../../src/core/runner';
import { step } from '../../src/core/sim';
import { createInitialState, type Lane, type RunnerState } from '../../src/core/state';
import { AI_TIERS, TUNING, type AiTierSpec } from '../../src/core/tuning';
import { makeObstacle } from './helpers/obstacle';

/** Tier spec with mistakes switched off, so each test checks the intended choice. */
function exact(tier: 1 | 2 | 3 | 4 | 5): AiTierSpec {
  const spec = AI_TIERS[tier - 1];
  if (!spec) throw new Error(`Tier ${tier} missing`);
  return { ...spec, mistakeRate: 0 };
}

function runnerAt(lane: Lane, extra: Partial<RunnerState> = {}): RunnerState {
  return { ...createInitialState(1).runner, lane, speedMps: 8, ...extra };
}

describe('AI tiers (GDD §7.4, §7.9)', () => {
  it('maps heat to tiers 1-5 on the §16 band edges and never goes below 0.20 s reaction', () => {
    expect([0, 2, 3, 5, 6, 9, 10, 14, 15, 40].map((h) => getAiTier(h).tier)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
    expect(getAiTier(20, 2).tier).toBe(2);
    for (const tier of AI_TIERS) expect(tier.reactionS).toBeGreaterThanOrEqual(0.2);
    expect(AI_TIERS.map((t) => t.patternMemory)).toEqual([false, false, false, false, true]);
  });

  it('lets a run reach tier 5 by default', () => {
    expect(createInitialState(1).aiTierCap).toBe(5);
  });
});

describe('Scooter brake', () => {
  // Scooter from the left, a quarter across: at full speed it reaches him in lane 1,
  // braking lets it clear into lane 2 first. Switch cooldown rules out dodging sideways.
  const crossing = makeObstacle({ type: 'scooter', side: -1, progress: 0.25, distanceM: 3 });

  it('brakes when that lets the scooter pass', () => {
    const runner = runnerAt(1, { switchCooldownS: 0.4 });
    expect(decideRunnerAction([crossing], runner, 0, 2, exact(4), 0).kind).toBe('brake');
  });

  it('does not brake again while already braking', () => {
    const runner = runnerAt(1, { switchCooldownS: 0.4, brakeRemainingS: 0.2 });
    expect(decideRunnerAction([crossing], runner, 0, 2, exact(4), 0).kind).not.toBe('brake');
  });

  it('only brakes for scooters', () => {
    const wall = makeObstacle({ type: 'barrel', distanceM: 3 });
    const runner = runnerAt(1, { switchCooldownS: 0.4 });
    expect(decideRunnerAction([wall], runner, 0, 2, exact(4), 0).kind).toBe('stay');
  });

  it('halves his speed for 0.5 s', () => {
    const braking = runnerAt(1, { brakeRemainingS: TUNING.SCOOTER_BRAKE_DURATION_S });
    expect(computeEffectiveRunnerSpeed(10, braking)).toBeCloseTo(10 * TUNING.SCOOTER_BRAKE_FACTOR);
  });
});

describe('Every lane threatened (rule 4)', () => {
  it('takes the lowest-stun hit rather than the latest one', () => {
    const obstacles = [
      makeObstacle({ id: 1, type: 'barrel', lane: 1, distanceM: 5 }),
      makeObstacle({ id: 2, type: 'van', lane: 0, lane2: 1, distanceM: 5 }),
      makeObstacle({ id: 3, type: 'oil', lane: 2, distanceM: 5 }),
    ];
    // Latest threat would be the slow van in lane 0; the oil slip is the cheapest hit.
    const decision = decideRunnerAction(obstacles, runnerAt(1), 0, 2, exact(4), 0);
    expect(decision).toMatchObject({ kind: 'switch', targetLane: 2 });
  });
});

describe('Tier 5 pattern memory (rule 6)', () => {
  const barrier = makeObstacle({ type: 'barrier', lane: 1, distanceM: 5 });

  it('avoids the lane the player keeps trapping', () => {
    const plain = decideRunnerAction([barrier], runnerAt(1), 0, 2, exact(5), 0, []);
    expect(plain).toMatchObject({ kind: 'switch', targetLane: 0 });
    const remembered = decideRunnerAction([barrier], runnerAt(1), 0, 2, exact(5), 0, [0, 0, 2]);
    expect(remembered).toMatchObject({ kind: 'switch', targetLane: 2 });
  });

  it('is ignored below tier 5', () => {
    const tier4 = decideRunnerAction([barrier], runnerAt(1), 0, 2, exact(4), 0, [0, 0, 0]);
    expect(tier4).toMatchObject({ kind: 'switch', targetLane: 0 });
  });

  it('remembers only the last three tapped lanes', () => {
    let state = createInitialState(3, { unlockedObstacles: ['oil'] });
    state = { ...state, status: 'running', clockS: 0, countdownRemainingS: 0 };
    for (const lane of [2, 0, 1, 1] as const) {
      state = step(state, [{ kind: 'place', type: 'oil', lane }], TUNING.SIM_DT).state;
      state = { ...state, cooldowns: { ...state.cooldowns, oil: 0 }, chaos: state.chaosMax };
    }
    expect(state.recentPlacementLanes).toEqual([0, 1, 1]);
  });
});
