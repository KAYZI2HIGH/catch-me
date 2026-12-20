import { describe, expect, it } from 'vitest';
import { applyRunResult, ensureMissions } from '../../src/core/meta/applyRun';
import { buyItem, buyUpgrade, payKeyRevive, upgradeCost } from '../../src/core/meta/economy';
import {
  createMissionSet,
  isSetComplete,
  missionTarget,
  progressMissions,
} from '../../src/core/meta/missions';
import { nextRankBusts, rankFor, unlockedObstaclesFor } from '../../src/core/meta/rank';
import { prepareRun } from '../../src/core/meta/runSetup';
import { createDefaultSave, migrateSave, type SaveData } from '../../src/core/meta/save';
import { powerUpDurationS } from '../../src/core/powerups';
import { step } from '../../src/core/sim';
import { createInitialState, type RunSummary, type SimState } from '../../src/core/state';
import { POWER_UPS, TUNING } from '../../src/core/tuning';

function summary(overrides: Partial<RunSummary> = {}): RunSummary {
  return {
    seed: 1,
    durationS: 90,
    distanceM: 700,
    busts: 0,
    heatMax: 0,
    score: 1000,
    coins: 40,
    trapStumbles: 0,
    stumblesByType: { barrier: 0, oil: 0, van: 0, dog: 0, scooter: 0, barrel: 0 },
    powerUpsUsed: 0,
    usedSafetyNetOrRevive: false,
    ...overrides,
  };
}

function save(overrides: Partial<SaveData> = {}): SaveData {
  return { ...createDefaultSave(), tutorialComplete: true, ...overrides };
}

describe('Rank and unlocks (GDD §9.3)', () => {
  it('maps lifetime busts to ranks 1–6 and unlocks obstacles in order', () => {
    expect([0, 4, 5, 15, 34, 35, 70, 119, 120, 999].map(rankFor)).toEqual([
      1, 1, 2, 3, 3, 4, 5, 5, 6, 6,
    ]);
    expect(unlockedObstaclesFor(1)).toEqual(['barrier']);
    expect(unlockedObstaclesFor(3)).toEqual(['barrier', 'oil', 'van']);
    expect(unlockedObstaclesFor(6)).toHaveLength(6);
    expect(nextRankBusts(7)).toBe(15);
    expect(nextRankBusts(500)).toBeNull();
  });
});

describe('Economy (GDD §9.4, §9.5, §7.12)', () => {
  it('prices upgrades at round(100 × 1.6^L)', () => {
    expect([0, 1, 2, 3, 4].map(upgradeCost)).toEqual([100, 160, 256, 410, 655]);
  });

  it('buys an upgrade, refuses when short of coins or maxed', () => {
    const bought = buyUpgrade(save({ coins: 300 }), 'chaosRegen');
    expect(bought).toMatchObject({ ok: true });
    if (bought.ok) {
      expect(bought.save.coins).toBe(200);
      expect(bought.save.upgrades.chaosRegen).toBe(1);
    }
    expect(buyUpgrade(save({ coins: 99 }), 'chaosCap')).toEqual({ ok: false, reason: 'coins' });
    const maxed = save({ coins: 9999 });
    maxed.upgrades = { ...maxed.upgrades, safetyNet: TUNING.SAFETY_NET_MAX_LEVEL };
    expect(buyUpgrade(maxed, 'safetyNet')).toEqual({ ok: false, reason: 'maxed' });
    const pu = buyUpgrade(save({ coins: 100 }), 'powerUp:sprint');
    expect(pu.ok && pu.save.upgrades.powerUpDuration.sprint).toBe(1);
  });

  it('sells pre-run items into the inventory', () => {
    const r = buyItem(save({ coins: 250 }), 'scoreBooster');
    expect(r.ok && r.save.coins).toBe(130);
    expect(r.ok && r.save.inventory.scoreBoosters).toBe(1);
    expect(buyItem(save({ coins: 99 }), 'safetyNet')).toEqual({ ok: false, reason: 'coins' });
  });

  it('charges 1, 2, 4, then 8 keys per key revive', () => {
    const costs = [0, 1, 2, 3, 4].map((used) => {
      const r = payKeyRevive(save({ keys: 20 }), used);
      return r.ok ? 20 - r.save.keys : -1;
    });
    expect(costs).toEqual([1, 2, 4, 8, 8]);
    expect(payKeyRevive(save({ keys: 1 }), 1)).toEqual({ ok: false, reason: 'keys' });
  });
});

describe('Missions (GDD §9.2)', () => {
  it('builds set 0 from the basics, with targets scaling by set', () => {
    const set0 = createMissionSet(0, ['barrier']);
    expect(set0.map((m) => m.id)).toEqual(['busts_in_run', 'distance_in_run', 'coins_in_run']);
    expect(set0.map((m) => m.target)).toEqual([2, 500, 150]);
    expect(missionTarget('distance_in_run', 4)).toBe(1000);
    expect(createMissionSet(1, ['barrier', 'oil'])[2]?.id).toBe('stumbles_by_type:oil');
    expect(createMissionSet(2, ['barrier'])[0]).toMatchObject({ id: 'trap_stumbles', target: 2 });
  });

  it('keeps the best single run for "in one run" and adds up the others', () => {
    let missions = createMissionSet(1, ['barrier']);
    missions = progressMissions(missions, summary({ powerUpsUsed: 1, heatMax: 2 }));
    missions = progressMissions(
      missions,
      summary({
        heatMax: 1,
        stumblesByType: { barrier: 5, oil: 0, van: 0, dog: 0, scooter: 0, barrel: 0 },
      }),
    );
    missions = progressMissions(
      missions,
      summary({ stumblesByType: { barrier: 4, oil: 0, van: 0, dog: 0, scooter: 0, barrel: 0 } }),
    );
    expect(missions.map((m) => [m.id, m.progress, m.completed])).toEqual([
      ['powerups_in_run', 1, true],
      ['heat_reach', 2, false],
      ['stumbles_by_type:barrier', 9, false],
    ]);
  });

  it('does not count a run that used a Safety Net or revive for the clean-run mission', () => {
    const clean = [{ id: 'clean_run_busts', progress: 0, target: 4, completed: false }];
    expect(
      progressMissions(clean, summary({ busts: 5, usedSafetyNetOrRevive: true }))[0]?.progress,
    ).toBe(0);
    expect(progressMissions(clean, summary({ busts: 5 }))[0]?.completed).toBe(true);
  });
});

describe('Applying a run (GDD §9)', () => {
  it('leaves the hidden-assist streak alone for a run left through Pause (GDD §7.13)', () => {
    const start = save({ consecutiveShortRuns: 1 });
    const streak = (durationS: number, abandoned: boolean) =>
      applyRunResult(start, summary({ durationS }), { abandoned }).save.consecutiveShortRuns;
    expect(streak(20, false)).toBe(2);
    expect(streak(20, true)).toBe(1);
    expect(streak(200, true)).toBe(1);
  });

  it('banks coins (doubled by the ad), busts and bests, and ends the tutorial', () => {
    const r = applyRunResult(save({ tutorialComplete: false, coins: 10 }), summary({ busts: 3 }), {
      doubleCoins: true,
    });
    expect(r.coinsEarned).toBe(80);
    expect(r.save.coins).toBe(90);
    expect(r.save.lifetimeBusts).toBe(3);
    expect(r.save.bestScore).toBe(1000);
    expect(r.save.bestDistance).toBe(700);
    expect(r.save.tutorialComplete).toBe(true);
    expect(r.newBestScore).toBe(true);
  });

  it('completes a set: +1 multiplier, +1 key, next set', () => {
    const start = ensureMissions(save());
    const r = applyRunResult(start, summary({ busts: 2, distanceM: 600, coins: 160 }));
    expect(r.completedMissionSets).toBe(1);
    expect(r.save.multiplier).toBe(2);
    expect(r.save.keys).toBe(1);
    expect(r.save.missionSetIndex).toBe(1);
    expect(isSetComplete(r.save.missions)).toBe(false);
    expect(r.save.missions.map((m) => m.progress)).toEqual([0, 0, 0]);
  });

  it('caps the multiplier at 30 and pays a coin bundle instead', () => {
    const start = ensureMissions(save({ multiplier: 30 }));
    const r = applyRunResult(start, summary({ busts: 2, distanceM: 600, coins: 160 }));
    expect(r.save.multiplier).toBe(30);
    expect(r.save.coins).toBe(160 + TUNING.MISSION_SET_MAXED_COINS);
    expect(r.save.keys).toBe(1);
  });

  it('reports a rank-up and the obstacles it unlocks', () => {
    const r = applyRunResult(save({ lifetimeBusts: 13 }), summary({ busts: 3 }));
    expect([r.rankBefore, r.rankAfter]).toEqual([2, 3]);
    expect(r.newlyUnlocked).toEqual(['van']);
  });
});

describe('Run setup from the save', () => {
  it('applies upgrades and uses up equipped items', () => {
    const s = save({ multiplier: 4, lifetimeBusts: 20 });
    s.inventory = { scoreBoosters: 1, safetyNets: 0 };
    s.upgrades = { ...s.upgrades, chaosCap: 2, chaosRegen: 3, safetyNet: 1 };
    const { options, save: after } = prepareRun(s, { scoreBooster: true, safetyNet: true });
    expect(options.multiplier).toBe(9);
    expect(options.chaosMax).toBe(120);
    expect(options.chaosRegenLevel).toBe(3);
    expect(options.safetyNetLevel).toBe(0); // none owned, so not equipped
    expect(options.unlockedObstacles).toEqual(['barrier', 'oil', 'van']);
    expect(after.inventory).toEqual({ scoreBoosters: 0, safetyNets: 0 });
  });

  it('keeps the tutorial run to the barrier', () => {
    expect(
      prepareRun(createDefaultSave(), { scoreBooster: false, safetyNet: false }).options
        .unlockedObstacles,
    ).toEqual(['barrier']);
  });
});

describe('Upgrades and Safety Net in the run', () => {
  function running(extra: Partial<SimState>): SimState {
    return {
      ...createInitialState(5),
      status: 'running',
      clockS: 0,
      countdownRemainingS: 0,
      ...extra,
    };
  }

  it('absorbs one escape: gap back to the strength gap, thief slowed, then the next escape ends the run', () => {
    let state = running({ gapM: TUNING.ESCAPE_GAP_M - 0.001, safetyNetLevel: 2 });
    const caught = step(state, [], TUNING.SIM_DT);
    expect(caught.events).toContainEqual({ kind: 'safetyNetUsed' });
    expect(caught.state.status).toBe('running');
    expect(caught.state.gapM).toBe(16);
    expect(caught.state.runner.safetyNetSlowRemainingS).toBeGreaterThan(0);
    expect(caught.state.usedSafetyNetOrRevive).toBe(true);
    // Once the slow-down is over, the next escape is not absorbed.
    state = {
      ...caught.state,
      gapM: TUNING.ESCAPE_GAP_M - 0.001,
      runner: { ...caught.state.runner, safetyNetSlowRemainingS: 0 },
    };
    expect(step(state, [], TUNING.SIM_DT).state.status).toBe('escaped');
  });

  it('extends power-ups by 10% per level and speeds chaos regen', () => {
    expect(powerUpDurationS('sprint', 2)).toBeCloseTo(POWER_UPS.sprint.durationS * 1.2);
    const upgraded = createInitialState(1, { chaosRegenLevel: 5 });
    expect(upgraded.chaosRegenFactor).toBeCloseTo(1.5);
  });
});

describe('Save migration', () => {
  it('loads an old save, clamps fields and drops unknown obstacle names', () => {
    const migrated = migrateSave({
      version: 1,
      coins: 12.7,
      multiplier: 99,
      upgrades: { safetyNet: 3 },
      seenObstacles: ['barrier', 'hovercraft', 'oil'],
    });
    expect(migrated.coins).toBe(12);
    expect(migrated.multiplier).toBe(30);
    expect(migrated.upgrades.safetyNet).toBe(TUNING.SAFETY_NET_MAX_LEVEL);
    expect(migrated.seenObstacles).toEqual(['barrier', 'oil']);
  });
});
