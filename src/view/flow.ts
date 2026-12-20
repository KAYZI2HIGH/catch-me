import type Phaser from 'phaser';
import {
  applyRunResult,
  ensureMissions,
  type RunEndOptions,
  type RunResult,
} from '../core/meta/applyRun';
import { rankFor, unlockedObstaclesFor } from '../core/meta/rank';
import type { SaveData } from '../core/meta/save';
import type { ObstacleType, RunSummary } from '../core/state';
import { SCENE_KEYS } from './keys';
import type { AppServices } from './services';

/** Next unlocked obstacle whose intro card has not been shown yet. */
export function nextIntro(save: SaveData): ObstacleType | null {
  if (!save.tutorialComplete) return null;
  const unlocked = unlockedObstaclesFor(rankFor(save.lifetimeBusts));
  return unlocked.find((type) => !save.seenObstacles.includes(type)) ?? null;
}

export function ownsItems(save: SaveData): boolean {
  return save.inventory.scoreBoosters > 0 || save.inventory.safetyNets > 0;
}

/** Every way into a run: intro cards first, then the pre-run strip if the player owns an item. */
export function startRun(scene: Phaser.Scene, services: AppServices): void {
  const save = services.getSave();
  const intro = nextIntro(save);
  if (intro) {
    scene.scene.start(SCENE_KEYS.CELEBRATE, {
      services,
      celebrate: { kind: 'unlock', type: intro },
    });
  } else {
    scene.scene.start(ownsItems(save) ? SCENE_KEYS.PRE_RUN : SCENE_KEYS.GAME, { services });
  }
}

/** Applies a finished run to the save. Call exactly once per run. */
export function bankRun(
  services: AppServices,
  run: RunSummary,
  options: RunEndOptions = {},
): RunResult {
  services.recordRunCompleted();
  const result = applyRunResult(ensureMissions(services.getSave()), run, options);
  void services.updateSave(result.save);
  return result;
}

export function toggleSound(services: AppServices): boolean {
  const muted = !services.isAudioMuted();
  services.setAudioMuted(muted);
  void services.updateSave({ ...services.getSave(), soundEnabled: !muted });
  return muted;
}
