import { describe, expect, it } from 'vitest';
import { closestMission } from '../../src/core/meta/missions';
import type { MissionItemSave } from '../../src/core/meta/save';

const m = (id: string, progress: number, target: number, completed = false): MissionItemSave => ({
  id,
  progress,
  target,
  completed,
});

describe('closestMission', () => {
  it('picks the unfinished mission with the largest share done', () => {
    const missions = [
      m('busts_in_run', 1, 2),
      m('distance_in_run', 447, 500),
      m('coins_in_run', 20, 150),
    ];
    expect(closestMission(missions)?.id).toBe('distance_in_run');
  });

  it('skips finished missions and keeps the first on a tie', () => {
    const missions = [
      m('busts_in_run', 2, 2, true),
      m('coins_in_run', 0, 150),
      m('heat_reach', 0, 3),
    ];
    expect(closestMission(missions)?.id).toBe('coins_in_run');
  });

  it('returns null when every mission is done', () => {
    expect(closestMission([m('busts_in_run', 2, 2, true)])).toBeNull();
    expect(closestMission([])).toBeNull();
  });
});
