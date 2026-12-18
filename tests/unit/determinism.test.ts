import { describe, expect, it } from 'vitest';
import { createInitialState, type Command, type ObstacleType } from '../../src/core/state';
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
    schedule.set(tick, [{ kind: 'place', type, lane }]);
  }
  return schedule;
}

function runSimulation(seed: number, totalTicks: number): string {
  let state = createInitialState(seed, { unlockedObstacles: TYPES });
  const schedule = buildCommandSchedule(seed);

  for (let tick = 0; tick < totalTicks; tick++) {
    const commands = schedule.get(tick) ?? [];
    const result = step(state, commands, TUNING.SIM_DT);
    state = result.state;
  }

  return hashSimState(state);
}

describe('Core simulation determinism', () => {
  it('produces identical final state hashes for same seed and commands across 100 runs', () => {
    for (let run = 0; run < 100; run++) {
      const seed = 1000 + run * 7919;
      const hashA = runSimulation(seed, 900);
      const hashB = runSimulation(seed, 900);
      expect(hashA).toBe(hashB);
    }
  });

  it('produces distinct state hashes for different seeds', () => {
    const hash1 = runSimulation(101, 900);
    const hash2 = runSimulation(202, 900);
    expect(hash1).not.toBe(hash2);
  });
});
