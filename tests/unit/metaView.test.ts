import { describe, expect, it } from 'vitest';
import { createMissionSet } from '../../src/core/meta/missions';
import { rankProgress } from '../../src/core/meta/rank';
import { createDefaultSave } from '../../src/core/meta/save';
import { createInitialState, type ObstacleType } from '../../src/core/state';
import { toRunSummary } from '../../src/core/sim';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { missionText, OBSTACLE_INTRO } from '../../src/view/copy';
import { bankRun, nextIntro, ownsItems, toggleSound } from '../../src/view/flow';
import { createAppServices } from '../../src/view/services';

const ALL: ObstacleType[] = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'];

describe('mission copy', () => {
  it('has text for every mission in the rotation and never asks for dog stumbles', () => {
    for (let set = 0; set < 60; set++) {
      for (const mission of createMissionSet(set, ALL)) {
        expect(missionText(mission)).not.toBe('Mission');
        expect(mission.id).not.toBe('stumbles_by_type:dog');
      }
    }
  });

  it('uses three words on every intro card (GDD §9.3)', () => {
    for (const type of ALL) expect(OBSTACLE_INTRO[type].split(' ')).toHaveLength(3);
  });
});

describe('run flow', () => {
  it('shows each unlocked obstacle once, and none before the tutorial is done', () => {
    const save = { ...createDefaultSave(), lifetimeBusts: 15 };
    expect(nextIntro(save)).toBeNull();
    const ready = { ...save, tutorialComplete: true };
    expect(nextIntro(ready)).toBe('oil');
    expect(nextIntro({ ...ready, seenObstacles: ['barrier', 'oil'] })).toBe('van');
    expect(nextIntro({ ...ready, seenObstacles: ['barrier', 'oil', 'van'] })).toBeNull();
  });

  it('offers the pre-run strip only to a player who owns an item', () => {
    const save = createDefaultSave();
    expect(ownsItems(save)).toBe(false);
    expect(ownsItems({ ...save, inventory: { scoreBoosters: 0, safetyNets: 1 } })).toBe(true);
  });

  it('banks a run into the save, doubled by the ad', async () => {
    const services = await createAppServices(new MockPlatformAdapter());
    const run = { ...toRunSummary(createInitialState(1)), coins: 40, busts: 6, durationS: 90 };
    const result = bankRun(services, run, { doubleCoins: true });
    expect(result.newlyUnlocked).toEqual(['oil']);
    expect(services.getSave()).toMatchObject({ coins: 80, lifetimeBusts: 6 });
    expect(services.getSessionRunCount()).toBe(1);
  });

  it('saves the sound setting', async () => {
    const services = await createAppServices(new MockPlatformAdapter());
    const muted = toggleSound(services);
    expect(services.getSave().soundEnabled).toBe(!muted);
  });
});

describe('rank progress', () => {
  it('runs 0 to 1 between thresholds and stays full at the top', () => {
    expect([0, 10, 15, 500].map(rankProgress)).toEqual([0, 0.5, 0, 1]);
  });
});
