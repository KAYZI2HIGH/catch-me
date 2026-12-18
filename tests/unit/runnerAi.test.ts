import { describe, expect, it } from 'vitest';
import { decideRunnerAction } from '../../src/core/ai/runnerAi';
import { createInitialState } from '../../src/core/state';
import { AI_TIERS } from '../../src/core/tuning';
import { makeObstacle } from './helpers/obstacle';

describe('Runner AI lane-switch reachability', () => {
  it('jumps over a low obstacle when reaction leaves too little time to switch lanes', () => {
    const tier = AI_TIERS[0];
    if (!tier) {
      throw new Error('Tier 1 tuning is missing');
    }

    const obstacle = makeObstacle({ type: 'barrier', lane: 1, distanceM: 1.6 });
    const runner = { ...createInitialState(1).runner, speedMps: 8 };

    expect(decideRunnerAction([obstacle], runner, 0, 0.6, tier, 0).kind).toBe('jump');
    expect(decideRunnerAction([obstacle], runner, 0, 0.6, tier, 1).kind).toBe('stay');
  });
});
