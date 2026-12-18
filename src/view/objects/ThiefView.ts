import Phaser from 'phaser';
import type { RunnerState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ANIM_KEYS, ASSET_KEYS, DEPTHS, PALETTE } from '../keys';
import {
  THIEF_RUN_BASE_FPS,
  thiefJumpScale,
  thiefPose,
  thiefRunFps,
  laneCenterX,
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
  /** Radar (GDD §7.11): marks the lane he intends to take. Placeholder until batch D. */
  private readonly radarArrow: Phaser.GameObjects.Triangle;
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
    // Points down at the lane, ahead of him on the road.
    this.radarArrow = scene.add
      .triangle(0, TUNING.RUNNER_SCREEN_Y - 120, -26, -20, 26, -20, 0, 22, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(5, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.FX)
      .setVisible(false);
  }

  update(runner: RunnerState, radarOn: boolean): void {
    this.radarArrow.setVisible(radarOn);
    if (radarOn) this.radarArrow.setX(laneCenterX(runner.intentLane));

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
