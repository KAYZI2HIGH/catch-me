import Phaser from 'phaser';
import type { RunnerState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ANIM_KEYS, ASSET_KEYS, DEPTHS } from '../keys';
import {
  THIEF_RUN_BASE_FPS,
  thiefJumpScale,
  thiefPose,
  thiefRunFps,
  thiefX,
  type ThiefPose,
} from '../thiefPose';

const POSE_TEXTURES: Record<Exclude<ThiefPose, 'run'>, string> = {
  jump: ASSET_KEYS.THIEF_JUMP,
  switch: ASSET_KEYS.THIEF_SWITCH,
  stumble: ASSET_KEYS.THIEF_STUMBLE,
};

/** Pip (batch A). Renders the runner snapshot; never feeds back into the simulation. */
export class ThiefView {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private pose: ThiefPose | null = null;

  constructor(scene: Phaser.Scene) {
    if (!scene.anims.exists(ANIM_KEYS.THIEF_RUN)) {
      scene.anims.create({
        key: ANIM_KEYS.THIEF_RUN,
        frames: [
          { key: ASSET_KEYS.THIEF_RUN_01 },
          { key: ASSET_KEYS.THIEF_RUN_02 },
          { key: ASSET_KEYS.THIEF_RUN_03 },
          { key: ASSET_KEYS.THIEF_RUN_04 },
        ],
        frameRate: THIEF_RUN_BASE_FPS,
        repeat: -1,
      });
    }
    this.sprite = scene.add
      .sprite(scene.scale.width / 2, TUNING.RUNNER_SCREEN_Y, ASSET_KEYS.THIEF_RUN_01)
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTHS.THIEF);
  }

  update(runner: RunnerState): void {
    const pose = thiefPose(runner);
    if (pose !== this.pose) {
      this.pose = pose;
      if (pose === 'run') {
        this.sprite.setFlipX(false).play(ANIM_KEYS.THIEF_RUN);
      } else {
        this.sprite.stop();
        this.sprite.setTexture(POSE_TEXTURES[pose]);
      }
    }
    if (pose === 'run') {
      this.sprite.anims.timeScale = thiefRunFps(runner.speedMps) / THIEF_RUN_BASE_FPS;
    } else if (pose === 'switch' && runner.switchTargetLane !== null) {
      // The lean art faces right; mirror it for leftward switches.
      this.sprite.setFlipX(runner.switchTargetLane < runner.lane);
    }
    this.sprite.setX(thiefX(runner)).setScale(thiefJumpScale(runner));
  }
}
