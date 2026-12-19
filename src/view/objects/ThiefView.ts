import Phaser from 'phaser';
import type { RunnerState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import {
  ANIM_KEYS,
  DEPTHS,
  PALETTE,
  THIEF_SKINS,
  thiefTextureKey,
  type ThiefPoseSuffix,
  type ThiefSkin,
} from '../keys';
import {
  laneCenterX,
  THIEF_RUN_BASE_FPS,
  thiefJumpScale,
  thiefPose,
  thiefRunFps,
  thiefSlipAngle,
  thiefX,
  type ThiefPose,
} from '../thiefPose';

const POSE_TEXTURE: Record<Exclude<ThiefPose, 'run'>, ThiefPoseSuffix> = {
  jump: 'jump',
  switch: 'switch',
  stumble: 'stumble',
  slip: 'slip',
  spooked: 'spooked',
  busted: 'busted',
};

function runAnimKey(skin: ThiefSkin): string {
  return `${ANIM_KEYS.THIEF_RUN_PREFIX}${skin}`;
}

/** Pip (batches A and C). Renders the runner snapshot; never feeds back into the simulation. */
export class ThiefView {
  private readonly sprite: Phaser.GameObjects.Sprite;
  /** Radar (GDD §7.11): marks the lane he intends to take. Placeholder until batch D. */
  private readonly radarArrow: Phaser.GameObjects.Triangle;
  private pose: ThiefPose | null = null;
  private skin: ThiefSkin = 'classic';

  constructor(scene: Phaser.Scene) {
    for (const skin of THIEF_SKINS) {
      if (scene.anims.exists(runAnimKey(skin))) continue;
      scene.anims.create({
        key: runAnimKey(skin),
        frames: (['run_01', 'run_02', 'run_03', 'run_04'] as const).map((pose) => ({
          key: thiefTextureKey(skin, pose),
        })),
        frameRate: THIEF_RUN_BASE_FPS,
        repeat: -1,
      });
    }
    this.sprite = scene.add
      .sprite(scene.scale.width / 2, TUNING.RUNNER_SCREEN_Y, thiefTextureKey('classic', 'run_01'))
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTHS.THIEF);
    // Points down at the lane, ahead of him on the road.
    this.radarArrow = scene.add
      .triangle(0, TUNING.RUNNER_SCREEN_Y - 120, -26, -20, 26, -20, 0, 22, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(5, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.FX)
      .setVisible(false);
  }

  update(runner: RunnerState, radarOn: boolean, skin: ThiefSkin, busted: boolean): void {
    this.radarArrow.setVisible(radarOn);
    if (radarOn) this.radarArrow.setX(laneCenterX(runner.intentLane));

    const pose = thiefPose(runner, busted);
    if (pose !== this.pose || skin !== this.skin) {
      this.pose = pose;
      this.skin = skin;
      this.sprite.setFlipX(false).setAngle(0);
      if (pose === 'run') {
        this.sprite.play(runAnimKey(skin));
      } else {
        this.sprite.stop();
        this.sprite.setTexture(thiefTextureKey(skin, POSE_TEXTURE[pose]));
      }
    }
    if (pose === 'run') {
      this.sprite.anims.timeScale = thiefRunFps(runner.speedMps) / THIEF_RUN_BASE_FPS;
    } else if (pose === 'switch' && runner.switchTargetLane !== null) {
      // The lean art faces right; mirror it for leftward switches.
      this.sprite.setFlipX(runner.switchTargetLane < runner.lane);
    } else if (pose === 'slip') {
      this.sprite.setAngle(thiefSlipAngle(runner));
    }
    this.sprite.setX(thiefX(runner)).setScale(thiefJumpScale(runner));
  }
}
