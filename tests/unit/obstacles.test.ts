import { describe, expect, it } from 'vitest';
import { decideRunnerAction } from '../../src/core/ai/runnerAi';
import { findCollision } from '../../src/core/collision';
import { barrel } from '../../src/core/obstacles/barrel';
import { chooseSpookLane, dog } from '../../src/core/obstacles/dog';
import { chooseScooterSide, scooter, scooterLaneAt } from '../../src/core/obstacles/scooter';
import { chooseVanSecondLane, van } from '../../src/core/obstacles/van';
import { computeEffectiveRunnerSpeed } from '../../src/core/runner';
import { step } from '../../src/core/sim';
import {
  createInitialState,
  type ObstacleEntity,
  type ObstacleType,
  type SimEvent,
  type SimState,
} from '../../src/core/state';
import { AI_TIERS, OBSTACLES, TUNING } from '../../src/core/tuning';
import { makeObstacle } from './helpers/obstacle';

const DT = TUNING.SIM_DT;
const ALL: ObstacleType[] = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'];

function runningState(obstacles: ObstacleEntity[] = [], seed = 7): SimState {
  const base = createInitialState(seed, { unlockedObstacles: ALL });
  return {
    ...base,
    status: 'running',
    clockS: 0,
    countdownRemainingS: 0,
    gapM: 20,
    obstacles,
  };
}

function runSteps(state: SimState, n: number): { state: SimState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  let s = state;
  for (let i = 0; i < n; i++) {
    const r = step(s, [], DT);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

/** Unseen obstacle right in front of him: inside the reaction time, so he cannot dodge. */
function ambush(type: ObstacleType, extra: Partial<ObstacleEntity> = {}): ObstacleEntity {
  return makeObstacle({ type, lane: 1, distanceM: 1.5, firstSeenAtS: null, ...extra });
}

describe('Oil slick', () => {
  it('slips without stun, counts as a stumble, drops coins and dries', () => {
    const { state, events } = runSteps(runningState([ambush('oil')]), 20);
    expect(state.runner.stunRemainingS).toBe(0);
    expect(state.runner.slipRemainingS).toBeGreaterThan(0);
    expect(state.stumblesByType.oil).toBe(1);
    expect(state.obstacles.some((o) => o.type === 'oil')).toBe(false);
    expect(events).toContainEqual({ kind: 'stumble', type: 'oil', trap: false });
    expect(events.some((e) => e.kind === 'lootDropped')).toBe(true);
  });

  it('slows him to ×0.6 and locks every action while slipping', () => {
    const runner = { ...createInitialState(1).runner, slipRemainingS: 0.5, speedMps: 8 };
    expect(computeEffectiveRunnerSpeed(10, runner)).toBeCloseTo(10 * TUNING.OIL_SPEED_FACTOR);
    const tier = AI_TIERS[4];
    if (!tier) throw new Error('Tier 5 missing');
    const threat = makeObstacle({ type: 'barrier', lane: 1, distanceM: 5 });
    expect(decideRunnerAction([threat], runner, 0, 2, tier, 3).kind).toBe('stay');
  });
});

describe('Oil chain protection (DECISIONS 2026-12-18)', () => {
  it('a slip ends with the post-stumble immunity', () => {
    const { state } = runSteps(runningState([ambush('oil')]), 20);
    expect(state.runner.slipRemainingS).toBeGreaterThan(0);
    const after = runSteps(state, Math.ceil(TUNING.OIL_DURATION_S / DT)).state;
    expect(after.runner.slipRemainingS).toBe(0);
    expect(after.runner.immunityRemainingS).toBeGreaterThan(0);
  });

  it('more oil during a slip does not extend it', () => {
    const slipping = { ...createInitialState(1).runner, slipRemainingS: 0.5 };
    const oilSlick = makeObstacle({ type: 'oil', lane: 1, distanceM: 0.1 });
    expect(findCollision([oilSlick], slipping, 0, 0.13, DT, 1, 8)).toBeNull();
    const barrierHit = makeObstacle({ type: 'barrier', lane: 1, distanceM: 0.1 });
    expect(findCollision([barrierHit], slipping, 0, 0.13, DT, 1, 8)).not.toBeNull();
  });
});

describe('Jump rules', () => {
  const airborne = { ...createInitialState(1).runner, jumpRemainingS: 0.3 };
  it.each([
    ['barrier', false],
    ['oil', false],
    ['barrel', true],
    ['van', true],
  ] as const)('jumping over %s collides: %s', (type, collides) => {
    const obs = makeObstacle({ type, lane: 1, lane2: type === 'van' ? 2 : null, distanceM: 0.1 });
    expect(findCollision([obs], airborne, 0, 0.13, DT, 1, 8) !== null).toBe(collides);
  });
});

describe('Delivery van', () => {
  it('covers the tapped lane plus the neighbour toward the Runner', () => {
    expect(chooseVanSecondLane(0, 2, 5)).toEqual({ lane2: 1, rngState: 5 });
    expect(chooseVanSecondLane(2, 0, 5)).toEqual({ lane2: 1, rngState: 5 });
    expect(chooseVanSecondLane(1, 0, 5)).toEqual({ lane2: 0, rngState: 5 });
    expect(chooseVanSecondLane(1, 2, 5)).toEqual({ lane2: 2, rngState: 5 });
    expect(chooseVanSecondLane(0, 0, 5)).toEqual({ lane2: 1, rngState: 5 });
  });

  it('uses the seeded RNG when tapped on the Runner in the centre lane', () => {
    const sides = new Set<number>();
    for (let seed = 1; seed < 40; seed++) {
      const pick = chooseVanSecondLane(1, 1, seed);
      expect(pick.rngState).not.toBe(seed);
      expect(chooseVanSecondLane(1, 1, seed)).toEqual(pick);
      sides.add(pick.lane2);
    }
    expect([...sides].sort()).toEqual([0, 2]);
  });

  it('drives forward at 4 m/s and blocks both lanes', () => {
    const obs = makeObstacle({ type: 'van', lane: 0, lane2: 1, distanceM: 10 });
    expect(van.advance(obs, 0.5, 1)?.distanceM).toBeCloseTo(12);
    expect(van.lanesAt(obs, 0)).toEqual([0, 1]);
  });

  it('is placed with its second lane through a place command', () => {
    const r = step(runningState(), [{ kind: 'place', type: 'van', lane: 2 }], DT);
    const placed = r.state.obstacles[0];
    expect(placed?.lane2).toBe(1);
    expect(placed?.distanceM).toBeCloseTo(TUNING.OBSTACLE_DEPLOY_DISTANCE_M);
  });

  it('stuns for 1.5 s when he runs into it', () => {
    const { state } = runSteps(runningState([ambush('van', { lane2: 2, distanceM: 2.2 })]), 30);
    expect(state.stumblesByType.van).toBe(1);
    expect(state.runner.stunRemainingS).toBeGreaterThan(1);
  });
});

describe('Rolling barrel', () => {
  it('rolls toward the Runner at 5 m/s', () => {
    const obs = makeObstacle({ type: 'barrel', distanceM: 10 });
    expect(barrel.advance(obs, 1, 1)?.distanceM).toBeCloseTo(5);
  });

  it('is treated as a threat by closing speed: he dodges an oncoming barrel', () => {
    const tier = AI_TIERS[0];
    if (!tier) throw new Error('Tier 1 missing');
    const runner = { ...createInitialState(1).runner, speedMps: 8 };
    const rolling = makeObstacle({ type: 'barrel', distanceM: 5 });
    expect(decideRunnerAction([rolling], runner, 0, 2, tier, 0).kind).toBe('switch');
  });
});

describe('Closing speed', () => {
  it('ignores a van pulling away from a slowed Runner', () => {
    const tier = AI_TIERS[0];
    if (!tier) throw new Error('Tier 1 missing');
    const slowed = { ...createInitialState(1).runner, speedMps: 3.5 };
    const vanAhead = makeObstacle({ type: 'van', lane: 1, lane2: 2, distanceM: 5 });
    expect(decideRunnerAction([vanAhead], slowed, 0, 2, tier, 0).kind).toBe('stay');
  });
});

describe('Stray dog', () => {
  it('moves sideways toward the Runner lane at 10 m/s and stays at its road spot', () => {
    const obs = makeObstacle({ type: 'dog', lane: 0, lanePos: 0, distanceM: 10 });
    const moved = dog.advance(obs, 0.1, 2);
    expect(moved?.lanePos).toBeCloseTo((10 * 0.1) / TUNING.LANE_WIDTH_M);
    expect(moved?.distanceM).toBe(10);
    const arrived = dog.advance({ ...obs, lanePos: 1.99 }, 0.1, 2);
    expect(arrived?.lanePos).toBe(2);
    expect(dog.lanesAt(obs, 0)).toEqual([]);
  });

  it('spooks within 2 m: forced shift away, 0.3 s no control, no stumble', () => {
    const dogObs = makeObstacle({ type: 'dog', lane: 0, lanePos: 1, distanceM: 2.5 });
    const { state, events } = runSteps(runningState([dogObs]), 10);
    expect(events).toContainEqual({ kind: 'spooked' });
    expect(state.stumblesByType.dog).toBe(0);
    expect(state.runner.stunRemainingS).toBe(0);
    expect(state.runner.switchTargetLane ?? state.runner.lane).toBe(2);
    expect(state.obstacles).toHaveLength(0);
  });

  it('prefers the away side, falls back to the other free side, and rolls when centred', () => {
    const runner = { ...createInitialState(1).runner, lane: 1 as const };
    const fromLeft = makeObstacle({ type: 'dog', lane: 0 });
    expect(chooseSpookLane(fromLeft, runner, () => true, 9).lane).toBe(2);
    expect(chooseSpookLane(fromLeft, runner, (l) => l !== 2, 9).lane).toBe(0);
    const centred = makeObstacle({ type: 'dog', lane: 1 });
    const roll = chooseSpookLane(centred, runner, () => true, 9);
    expect([0, 2]).toContain(roll.lane);
    expect(roll.rngState).not.toBe(9);
  });

  it('cannot push him off the road', () => {
    const runner = { ...createInitialState(1).runner, lane: 2 as const };
    const fromCentre = makeObstacle({ type: 'dog', lane: 1 });
    expect(chooseSpookLane(fromCentre, runner, () => true, 9).lane).toBe(1);
  });
});

describe('Scooter', () => {
  it('enters from the edge nearest the tapped lane; the centre lane rolls', () => {
    expect(chooseScooterSide(0, 3).side).toBe(-1);
    expect(chooseScooterSide(2, 3).side).toBe(1);
    const sides = new Set<number>();
    for (let seed = 1; seed < 40; seed++) sides.add(chooseScooterSide(1, seed).side);
    expect([...sides].sort()).toEqual([-1, 1]);
  });

  it('crosses lane by lane over 1.2 s and then leaves', () => {
    expect(scooterLaneAt(-1, 0)).toBe(0);
    expect(scooterLaneAt(-1, 0.5)).toBe(1);
    expect(scooterLaneAt(-1, 0.9)).toBe(2);
    expect(scooterLaneAt(1, 0)).toBe(2);
    expect(scooterLaneAt(1, 1)).toBeNull();
    const obs = makeObstacle({ type: 'scooter', side: -1, progress: 0 });
    expect(scooter.lanesAt(obs, 0.6)).toEqual([1]);
    expect(scooter.advance(obs, TUNING.SCOOTER_CROSS_S, 1)).toBeNull();
  });

  it('telegraphs for 0.6 s at the drop point before crossing', () => {
    const r = step(runningState(), [{ kind: 'place', type: 'scooter', lane: 0 }], DT);
    expect(r.events).toContainEqual({ kind: 'telegraph', type: 'scooter', side: -1 });
    const placed = r.state.obstacles[0];
    expect(placed?.landed).toBe(false);
    expect(placed?.dropRemainingS).toBeCloseTo(TUNING.SCOOTER_TELEGRAPH_S);
    const later = runSteps(r.state, Math.ceil(TUNING.SCOOTER_TELEGRAPH_S / DT));
    expect(later.state.obstacles[0]?.landed).toBe(true);
    expect(later.state.obstacles[0]?.distanceM).toBe(placed?.distanceM);
  });

  it('stuns for 1.5 s when it crosses his lane on top of him', () => {
    const obs = ambush('scooter', { side: -1, progress: 0.4, distanceM: 1 });
    const { state } = runSteps(runningState([obs]), 10);
    expect(state.stumblesByType.scooter).toBe(1);
    expect(state.runner.stunRemainingS).toBeCloseTo(OBSTACLES.scooter.stunDurationS - 4 * DT, 1);
  });
});
