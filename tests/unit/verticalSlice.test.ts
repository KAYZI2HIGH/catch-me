import { describe, expect, it } from 'vitest';
import { getReviveKeyCost } from '../../src/core/revive';
import { step } from '../../src/core/sim';
import { createInitialState } from '../../src/core/state';
import { OBSTACLES, TUNING } from '../../src/core/tuning';

function advanceTicks(
  startState: ReturnType<typeof createInitialState>,
  ticks: number,
): { state: ReturnType<typeof createInitialState>; events: ReturnType<typeof step>['events'] } {
  let state = startState;
  const allEvents: ReturnType<typeof step>['events'] = [];
  for (let i = 0; i < ticks; i++) {
    const res = step(state, [], TUNING.SIM_DT);
    state = res.state;
    allEvents.push(...res.events);
  }
  return { state, events: allEvents };
}

describe('Phase 3 vertical slice core mechanics', () => {
  it('ends NullBot run at 36 s +/- 1 s', () => {
    let state = createInitialState(1);
    const maxTicks = 60 * 45;
    for (let i = 0; i < maxTicks && state.status !== 'escaped'; i++) {
      state = step(state, [], TUNING.SIM_DT).state;
    }
    expect(state.status).toBe('escaped');
    expect(state.clockS).toBeGreaterThanOrEqual(35);
    expect(state.clockS).toBeLessThanOrEqual(37);
  });

  it('rejects placement below the full cost (DECISIONS 2026-12-18)', () => {
    let { state } = advanceTicks(createInitialState(41), 65);
    state = { ...state, chaos: 5 };
    const result = step(state, [{ kind: 'place', type: 'barrier', lane: 1 }], TUNING.SIM_DT);
    expect(result.events).toContainEqual({ kind: 'placeRejected', reason: 'chaos' });
    expect(result.state.obstacles).toHaveLength(0);
  });

  it('charges the full cost and deploys at the fixed distance', () => {
    let { state } = advanceTicks(createInitialState(42), 65);
    expect(state.status).toBe('running');
    state = { ...state, chaos: 20 };
    const placementDistanceM = state.distanceM;

    const placed = step(state, [{ kind: 'place', type: 'barrier', lane: 1 }], TUNING.SIM_DT);
    state = placed.state;
    expect(state.chaos).toBeCloseTo(TUNING.CHAOS_REGEN_PER_S * TUNING.SIM_DT);
    expect(state.obstacles).toHaveLength(1);
    expect(state.obstacles[0]?.landed).toBe(false);
    expect(state.obstacles[0]?.distanceM).toBeCloseTo(
      placementDistanceM + TUNING.OBSTACLE_DEPLOY_DISTANCE_M,
    );
    expect(placed.events.some((event) => event.kind === 'placeRejected')).toBe(false);
  });

  it('rejects placement when chaos is empty', () => {
    let { state } = advanceTicks(createInitialState(43), 65);
    state = { ...state, chaos: 0 };

    const result = step(state, [{ kind: 'place', type: 'barrier', lane: 1 }], TUNING.SIM_DT);
    expect(result.events).toContainEqual({ kind: 'placeRejected', reason: 'chaos' });
    expect(result.state.obstacles).toHaveLength(0);
    expect(result.state.chaos).toBeGreaterThan(0);
  });

  it('applies stumble effects when a placed barrier hits the runner', () => {
    let { state } = advanceTicks(createInitialState(44), 65);
    state = {
      ...state,
      chaos: 20,
      runner: {
        ...state.runner,
        switchCooldownS: 5,
        jumpCooldownS: 5,
      },
    };

    const placed = step(state, [{ kind: 'place', type: 'barrier', lane: 1 }], TUNING.SIM_DT);
    state = placed.state;
    expect(state.chaos).toBeLessThan(1);
    const events = [...placed.events];
    for (let i = 0; i < 180 && state.stumblesByType.barrier === 0; i++) {
      const result = step(state, [], TUNING.SIM_DT);
      state = result.state;
      events.push(...result.events);
    }

    expect(events.some((event) => event.kind === 'stumble')).toBe(true);
    expect(events.some((event) => event.kind === 'lootDropped')).toBe(true);
    expect(state.runner.stunRemainingS).toBeGreaterThan(0);
    expect(state.stumblesByType.barrier).toBe(1);

    const slowed = step(state, [], TUNING.SIM_DT).state;
    expect(slowed.runner.speedMps).toBeLessThan(8);
    expect(slowed.gapM).toBeLessThan(state.gapM);

    const postStun = advanceTicks(
      state,
      Math.ceil(OBSTACLES.barrier.stunDurationS / TUNING.SIM_DT) + 2,
    );
    expect(postStun.state.runner.stunRemainingS).toBe(0);
    expect(postStun.state.runner.immunityRemainingS).toBeGreaterThan(0);
  });

  it('triggers 0.8 s bust hold when gap <= 0, increments heat, clears road, and resets gap to the post-bust gap', () => {
    let state = createInitialState(7);
    state = {
      ...state,
      status: 'running',
      clockS: 10,
      countdownRemainingS: 0,
      gapM: 0.01,
      chaos: 20,
      runner: { ...state.runner, stunRemainingS: 0.5 },
    };

    // Advance a few ticks so Runner at 0.30 * 8 = 2.4 m/s loses gap to Chaser at 7.5 m/s.
    const toBust = advanceTicks(state, 5);
    state = toBust.state;
    expect(state.status).toBe('bust_hold');
    expect(state.gapM).toBe(0);

    // Advance through the 0.8 s bust hold (48 ticks).
    const afterBust = advanceTicks(state, 50);
    state = afterBust.state;
    expect(afterBust.events.some((e) => e.kind === 'busted' && e.heat === 1)).toBe(true);
    expect(state.status).toBe('running');
    expect(state.heat).toBe(1);
    expect(state.busts).toBe(1);
    expect(state.gapM).toBeCloseTo(TUNING.POST_BUST_GAP_M, 0);
    expect(state.chaos).toBeGreaterThanOrEqual(70);
    expect(state.coins).toBeGreaterThanOrEqual(TUNING.LOOT_BUST_BASE);
  });

  it('keeps the thief in the first run until the first bust or 90 s', () => {
    const start = createInitialState(99, { tutorialActive: true });
    const after85s = advanceTicks(start, 60 * 85);
    expect(after85s.state.status).toBe('running');
    expect(after85s.state.gapM).toBeLessThanOrEqual(TUNING.TUTORIAL_GAP_CLAMP_M);

    const after95s = advanceTicks(after85s.state, 60 * 10);
    expect(after95s.state.status).toBe('escaped');
  });

  it('lets the first-run thief escape once the player has a bust', () => {
    const start = { ...createInitialState(99, { tutorialActive: true }), busts: 1 };
    const after50s = advanceTicks(start, 60 * 50);
    expect(after50s.state.status).toBe('escaped');
  });

  it('supports ad revive (once) and key revive with 1/2/4/8 escalating costs', () => {
    expect(getReviveKeyCost(0)).toBe(1);
    expect(getReviveKeyCost(1)).toBe(2);
    expect(getReviveKeyCost(2)).toBe(4);
    expect(getReviveKeyCost(3)).toBe(8);
    expect(getReviveKeyCost(5)).toBe(8);

    let state = createInitialState(12);
    state = { ...state, status: 'escaped', gapM: 30, chaos: 10, heat: 3 };

    const revivedAd = step(state, [{ kind: 'revive', source: 'ad' }], TUNING.SIM_DT).state;
    expect(revivedAd.status).toBe('running');
    expect(revivedAd.gapM).toBe(TUNING.REVIVE_GAP_M);
    expect(revivedAd.chaos).toBe(revivedAd.chaosMax);
    expect(revivedAd.heat).toBe(3);
    expect(revivedAd.adReviveUsed).toBe(true);
    expect(revivedAd.usedSafetyNetOrRevive).toBe(true);
    expect(revivedAd.runner.speedMps).toBeLessThan(8);

    // Second ad revive in same run is rejected (status remains escaped).
    const escapedAgain = { ...revivedAd, status: 'escaped' as const, gapM: 30 };
    const secondAdAttempt = step(
      escapedAgain,
      [{ kind: 'revive', source: 'ad' }],
      TUNING.SIM_DT,
    ).state;
    expect(secondAdAttempt.status).toBe('escaped');

    const keyRevive = step(escapedAgain, [{ kind: 'revive', source: 'key' }], TUNING.SIM_DT).state;
    expect(keyRevive.status).toBe('running');
    expect(keyRevive.keyRevivesUsed).toBe(1);
  });

  it('dodges a barrier placed at the fixed distance when a lane is available', () => {
    let { state } = advanceTicks(createInitialState(5), 65);
    state = step(state, [{ kind: 'place', type: 'barrier', lane: 1 }], TUNING.SIM_DT).state;
    const afterDodge = advanceTicks(state, 95);
    expect(afterDodge.events.some((e) => e.kind === 'stumble')).toBe(false);
    expect(afterDodge.state.runner.lane).not.toBe(1);
  });
});
