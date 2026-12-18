import { describe, expect, it } from 'vitest';
import { isHiddenAssistDue, nextShortRunStreak } from '../../src/core/assist';
import { rollCrate } from '../../src/core/loot';
import { rollPowerUp } from '../../src/core/powerups';
import { step } from '../../src/core/sim';
import {
  createInitialState,
  type Command,
  type PowerUpType,
  type SimEvent,
  type SimState,
} from '../../src/core/state';
import { POWER_UPS, TUNING } from '../../src/core/tuning';

const DT = TUNING.SIM_DT;

function running(extra: Partial<SimState> = {}): SimState {
  const base = createInitialState(11);
  return {
    ...base,
    status: 'running',
    clockS: 0,
    countdownRemainingS: 0,
    gapM: 20,
    distanceM: 100,
    ...extra,
  };
}

function run(
  state: SimState,
  seconds: number,
  commandsAt: (tick: number) => Command[] = () => [],
): { state: SimState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  let s = state;
  const ticks = Math.round(seconds / DT);
  for (let i = 0; i < ticks; i++) {
    const r = step(s, commandsAt(i), DT);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

describe('Crates (GDD §7.10)', () => {
  it('rolls 12% per stumble and never within 20 s of the last crate', () => {
    let drops = 0;
    let rng = 1;
    for (let i = 0; i < 20000; i++) {
      const r = rollCrate(100, 0, rng);
      rng = r.rngState;
      if (r.drop) drops += 1;
    }
    expect(drops / 20000).toBeCloseTo(TUNING.CRATE_DROP_CHANCE, 2);
    expect(rollCrate(19.9, 0, 5)).toEqual({ drop: false, rngState: 5 });
  });

  it('gives a power-up into an empty hold slot when the Chaser picks it up', () => {
    const crate = { id: 90, lane: 1 as const, distanceM: 80.05, coins: 0, crate: true };
    const { state, events } = run(running({ loot: [crate] }), 0.1);
    const got = events.find((e) => e.kind === 'crateCollected');
    expect(got).toMatchObject({ kind: 'crateCollected', coins: 0 });
    expect(state.heldPowerUp).not.toBeNull();
    expect(state.loot).toHaveLength(0);
  });

  it('converts to 25 coins when the slot is full', () => {
    const crate = { id: 90, lane: 1 as const, distanceM: 80.05, coins: 0, crate: true };
    const { state, events } = run(running({ loot: [crate], heldPowerUp: 'radar' }), 0.1);
    expect(events).toContainEqual({ kind: 'crateCollected', powerUp: null, coins: 25 });
    expect(state.heldPowerUp).toBe('radar');
    expect(state.coins).toBe(25);
  });
});

describe('Power-up roll', () => {
  it('follows the 20/30/30/20 weights', () => {
    const counts: Record<PowerUpType, number> = {
      double_score: 0,
      chaos_surge: 0,
      sprint: 0,
      radar: 0,
    };
    let rng = 3;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const r = rollPowerUp(rng);
      rng = r.rngState;
      counts[r.type] += 1;
    }
    for (const type of Object.keys(counts) as PowerUpType[]) {
      expect(counts[type] / n).toBeCloseTo(POWER_UPS[type].weight / 100, 1);
    }
  });
});

describe('Hold slot and power-ups (GDD §7.11)', () => {
  const use: Command[] = [{ kind: 'usePowerUp' }];

  it('activates the held power-up for its duration, then ends', () => {
    const start = running({ heldPowerUp: 'radar' });
    const first = step(start, use, DT);
    expect(first.events).toContainEqual({ kind: 'powerUpActivated', type: 'radar' });
    expect(first.state.heldPowerUp).toBeNull();
    expect(first.state.activePowerUp).toBe('radar');
    expect(first.state.powerUpsUsed).toBe(1);
    const later = run(first.state, POWER_UPS.radar.durationS);
    expect(later.events).toContainEqual({ kind: 'powerUpEnded', type: 'radar' });
    expect(later.state.activePowerUp).toBeNull();
  });

  it('ignores a tap while another power-up runs, keeping the held one', () => {
    const busy = running({
      heldPowerUp: 'sprint',
      activePowerUp: 'radar',
      activePowerUpRemainingS: 5,
    });
    const r = step(busy, use, DT);
    expect(r.state.heldPowerUp).toBe('sprint');
    expect(r.state.activePowerUp).toBe('radar');
  });

  it('ignores a tap during the countdown', () => {
    const counting = { ...createInitialState(2), heldPowerUp: 'radar' as const };
    expect(step(counting, use, DT).state.heldPowerUp).toBe('radar');
  });

  it('Chaos Surge refills chaos and doubles regeneration', () => {
    const r = step(running({ heldPowerUp: 'chaos_surge', chaos: 10 }), use, DT);
    expect(r.state.chaos).toBe(r.state.chaosMax);
    const drained = { ...r.state, chaos: 0 };
    expect(run(drained, 1).state.chaos).toBeCloseTo(TUNING.CHAOS_REGEN_PER_S * 2, 0);
  });

  it('Sprint makes the Chaser 1.4× faster', () => {
    const plain = run(running(), 1).state.gapM;
    const sprint = run(running({ heldPowerUp: 'sprint' }), 1, (t) => (t === 0 ? use : [])).state
      .gapM;
    const extraClosedM = TUNING.CHASER_SPEED_MPS * (TUNING.SPRINT_CHASER_FACTOR - 1);
    expect(plain - sprint).toBeCloseTo(extraClosedM, 1);
  });

  it('Double Score doubles M only for points earned while it runs', () => {
    const base = running({ distanceM: 0, gapM: 25 });
    const plain = run(base, 2).state;
    const doubled = run({ ...base, heldPowerUp: 'double_score' }, 2, (t) =>
      t === 0 ? use : [],
    ).state;
    expect(doubled.scorePoints).toBe(plain.scorePoints * 2);
    // Activated halfway: the first second stays single, only the second doubles.
    const half = run(base, 1).state;
    const late = run({ ...half, heldPowerUp: 'double_score' }, 1, (t) =>
      t === 0 ? use : [],
    ).state;
    expect(late.scorePoints).toBe(half.scorePoints + 2 * (plain.scorePoints - half.scorePoints));
  });

  it('matches the GDD §8 formula when no power-up runs', () => {
    const { state } = run(running({ distanceM: 0, gapM: 25 }), 3);
    expect(state.score).toBe(Math.floor(state.distanceM) * state.multiplier + state.coins);
  });
});

describe('Radar intent', () => {
  it('exposes the lane he decides to move to', () => {
    const blocker = {
      id: 5,
      type: 'barrier' as const,
      lane: 1 as const,
      lane2: null,
      lanePos: 1,
      side: 0 as const,
      progress: 0,
      distanceM: 105,
      dropRemainingS: 0,
      landed: true,
      firstSeenAtS: -5,
    };
    const { state } = run(running({ obstacles: [blocker] }), 0.2);
    expect(state.runner.intentLane).not.toBe(1);
  });
});

describe('Hidden assist (GDD §7.13)', () => {
  it('starts after two short runs in a row and resets after a normal run', () => {
    expect(nextShortRunStreak(0, 30)).toBe(1);
    expect(nextShortRunStreak(1, 59.9)).toBe(2);
    expect(nextShortRunStreak(2, 60)).toBe(0);
    expect(isHiddenAssistDue(1)).toBe(false);
    expect(isHiddenAssistDue(2)).toBe(true);
  });

  it('adds 25% chaos regeneration during the first 90 s only', () => {
    const early = running({ chaos: 0, hiddenAssist: true, clockS: 10 });
    expect(run(early, 1).state.chaos).toBeCloseTo(TUNING.CHAOS_REGEN_PER_S * 1.25, 0);
    const late = running({ chaos: 0, hiddenAssist: true, clockS: 95 });
    expect(run(late, 1).state.chaos).toBeCloseTo(TUNING.CHAOS_REGEN_PER_S, 0);
  });
});
