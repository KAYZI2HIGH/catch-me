import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  type Command,
  type ObstacleType,
  type SimState,
} from '../../src/core/state';
import { hashSimState, step } from '../../src/core/sim';
import { TUNING } from '../../src/core/tuning';

const TYPES: ObstacleType[] = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'];

/** Cycles every obstacle type, so van side and scooter side rolls are covered. */
function buildCommandSchedule(seed: number): Map<number, Command[]> {
  const schedule = new Map<number, Command[]>();
  const lanes = [0, 1, 2] as const;
  for (let i = 0; i < 24; i++) {
    const tick = 70 + i * 35;
    const lane = lanes[(seed + i) % 3] ?? 1;
    const type = TYPES[i % TYPES.length] ?? 'barrier';
    const commands: Command[] = [{ kind: 'place', type, lane }];
    // Tap the hold slot regularly so crate power-ups get activated too.
    if (i % 4 === 3) commands.push({ kind: 'usePowerUp' });
    schedule.set(tick, commands);
  }
  return schedule;
}

function runSimulation(seed: number, totalTicks: number): string {
  return hashSimState(runToEnd(seed, totalTicks));
}

function runToEnd(seed: number, totalTicks: number): SimState {
  let state = createInitialState(seed, { unlockedObstacles: TYPES });
  const schedule = buildCommandSchedule(seed);

  for (let tick = 0; tick < totalTicks; tick++) {
    const commands = schedule.get(tick) ?? [];
    const result = step(state, commands, TUNING.SIM_DT);
    state = result.state;
  }

  return state;
}

describe('Core simulation determinism', () => {
  it('produces identical final state hashes for same seed and commands across 100 runs', () => {
    for (let run = 0; run < 100; run++) {
      const seed = 1000 + run * 7919;
      const hashA = runSimulation(seed, 900);
      const hashB = runSimulation(seed, 900);
      expect(hashA).toBe(hashB);
    }
  }, 30_000);

  it('holds with upgrades, a Safety Net and a revive', () => {
    const run = (seed: number): SimState => {
      let state = createInitialState(seed, {
        unlockedObstacles: TYPES,
        chaosRegenLevel: 5,
        safetyNetLevel: 1,
        powerUpLevels: { double_score: 5, chaos_surge: 5, sprint: 5, radar: 5 },
      });
      const schedule = buildCommandSchedule(seed);
      for (let tick = 0; tick < 9000; tick++) {
        const commands: Command[] =
          state.status === 'escaped'
            ? [{ kind: 'revive', source: 'ad' }]
            : (schedule.get(tick) ?? []);
        state = step(state, commands, TUNING.SIM_DT).state;
      }
      return state;
    };
    for (const seed of [11, 222, 3333]) {
      const end = run(seed);
      expect(end.safetyNetUsed).toBe(true);
      expect(end.adReviveUsed).toBe(true);
      expect(hashSimState(run(seed))).toBe(hashSimState(end));
    }
  }, 30_000);

  it('exercises stumbles, crates and power-ups across those seeds', () => {
    let stumbles = 0;
    let busts = 0;
    let powerUps = 0;
    let crateSeeds = 0;
    for (let run = 0; run < 100; run++) {
      const end = runToEnd(1000 + run * 7919, 900);
      stumbles += Object.values(end.stumblesByType).reduce((a, b) => a + b, 0);
      busts += end.busts;
      powerUps += end.powerUpsUsed;
      if (end.lastCrateAtS > -999) crateSeeds += 1;
    }
    expect(stumbles).toBeGreaterThan(0);
    expect(busts).toBeGreaterThan(0);
    expect(crateSeeds).toBeGreaterThan(0);
    expect(powerUps).toBeGreaterThan(0);
  }, 30_000);

  it('produces distinct state hashes for different seeds', () => {
    const hash1 = runSimulation(101, 900);
    const hash2 = runSimulation(202, 900);
    expect(hash1).not.toBe(hash2);
  });
});
