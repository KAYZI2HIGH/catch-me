import { describe, expect, it } from 'vitest';
import { createDefaultSave, migrateSave, SAVE_VERSION } from '../../src/core/meta/save';

describe('SaveData and migrations', () => {
  it('creates a valid default v1 save', () => {
    const save = createDefaultSave();
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.coins).toBe(0);
    expect(save.keys).toBe(0);
    expect(save.multiplier).toBe(1);
    expect(save.lifetimeBusts).toBe(0);
    expect(save.soundEnabled).toBe(true);
    expect(save.tutorialComplete).toBe(false);
  });

  it('migrates null, corrupt, or v0 legacy payloads cleanly', () => {
    expect(migrateSave(null)).toEqual(createDefaultSave());
    expect(migrateSave('corrupt')).toEqual(createDefaultSave());

    const legacyV0 = {
      version: 0,
      coins: 250,
      keys: 3,
      multiplier: 4,
      lifetimeBusts: 12,
      bestScore: 5400,
      bestDistance: 610,
      soundEnabled: false,
      tutorialComplete: true,
    };

    const migrated = migrateSave(legacyV0);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.coins).toBe(250);
    expect(migrated.keys).toBe(3);
    expect(migrated.multiplier).toBe(4);
    expect(migrated.lifetimeBusts).toBe(12);
    expect(migrated.bestScore).toBe(5400);
    expect(migrated.bestDistance).toBe(610);
    expect(migrated.soundEnabled).toBe(false);
    expect(migrated.tutorialComplete).toBe(true);
    expect(migrated.upgrades.chaosRegen).toBe(0);
  });

  it('deals a new mission set when a saved one could never be finished', () => {
    const mission = (id: string) => ({ id, progress: 1, target: 5, completed: false });
    const good = ['busts_in_run', 'stumbles_by_type:oil', 'trap_stumbles'].map(mission);
    expect(migrateSave({ missions: good }).missions).toEqual(good);
    expect(migrateSave({ missions: good.slice(0, 2) }).missions).toEqual([]);
    const unknown = [...good.slice(0, 2), mission('removed_mission')];
    expect(migrateSave({ missions: unknown }).missions).toEqual([]);
  });

  it('clamps multiplier and negative numbers during migration', () => {
    const dirty = {
      version: 1,
      coins: -50,
      keys: -2,
      multiplier: 99,
      lifetimeBusts: -1,
    };
    const migrated = migrateSave(dirty);
    expect(migrated.coins).toBe(0);
    expect(migrated.keys).toBe(0);
    expect(migrated.multiplier).toBe(30);
    expect(migrated.lifetimeBusts).toBe(0);
  });
});
