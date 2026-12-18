import { describe, expect, it } from 'vitest';
import { BOT_NAMES } from '../../src/sim-cli/bots';
import { runOne } from '../../src/sim-cli/harness';
import { quantile, summarise } from '../../src/sim-cli/stats';

describe('Balance harness (GDD §16)', () => {
  it('NullBot run ends at 36 s with no heat', () => {
    const run = runOne('NullBot', 1);
    expect(run.durationS).toBeCloseTo(36, 0);
    expect(run.heatMax).toBe(0);
    expect(run.attempts).toEqual([{ heat: 0, durationS: run.durationS, escaped: true }]);
  });

  it.each(BOT_NAMES)('%s gives the same run for the same seed', (bot) => {
    expect(runOne(bot, 42)).toEqual(runOne(bot, 42));
  });

  it('TrapperBot actually traps: it stumbles the Runner and busts thieves', () => {
    const run = runOne('TrapperBot', 3);
    expect(run.stumbles).toBeGreaterThan(5);
    expect(run.busts).toBeGreaterThan(0);
    expect(run.stumblesByType.dog).toBe(0);
  });

  it('scores checks against the GDD targets', () => {
    const stats = summarise('NullBot', 1, [runOne('NullBot', 1), runOne('NullBot', 2)]);
    expect(stats.checks.every((c) => c.pass)).toBe(true);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
  });
});

describe('Tuning overrides (dev-only)', () => {
  it('rejects unknown paths and non-numbers without touching tuning', async () => {
    const { applyOverrides } = await import('../../src/sim-cli/overrides');
    expect(() => applyOverrides(['TUNING.NOPE=1'])).toThrow(/Unknown tuning path/);
    expect(() => applyOverrides(['TUNING.POST_BUST_GAP_M=abc'])).toThrow(/Bad override/);
    expect(() => applyOverrides(['AI_TIERS.0.patternMemory=1'])).toThrow(/not a number/);
  });
});
