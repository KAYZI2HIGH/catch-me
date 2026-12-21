import Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ANIM_KEYS, ASSET_KEYS, DEPTHS } from '../keys';
import { thiefX } from '../thiefPose';
import { worldY } from '../worldLayout';

/** Handoff board 21: Bruno's run loop plays at 10 fps. */
const CHASER_RUN_FPS = 10;
/** Close enough to reach for him: switch to the grab pose (cosmetic). */
const GRAB_POSE_GAP_M = 1.5;
/** A tall window shows street below the play area: Bruno runs in from under it, not out of thin air. */
const ENTER_MS = 250;
const HALF_H = 86;

/**
 * Chef Bruno (batch C). Shown only when the gap is 8 m or less (GDD §7.1); hidden during the
 * bust hold, where the thief's busted sprite already shows Bruno holding him.
 */
export class ChaserView {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private grabbing: boolean | null = null;
  private enteredAtMs = 0;

  constructor(scene: Phaser.Scene) {
    if (!scene.anims.exists(ANIM_KEYS.CHASER_RUN)) {
      scene.anims.create({
        key: ANIM_KEYS.CHASER_RUN,
        frames: [
          { key: ASSET_KEYS.CHASER_RUN_01 },
          { key: ASSET_KEYS.CHASER_RUN_02 },
          { key: ASSET_KEYS.CHASER_RUN_03 },
          { key: ASSET_KEYS.CHASER_RUN_04 },
        ],
        frameRate: CHASER_RUN_FPS,
        repeat: -1,
      });
    }
    this.sprite = scene.add
      .sprite(0, 0, ASSET_KEYS.CHASER_RUN_01)
      .setDepth(DEPTHS.CHASER)
      .setVisible(false);
  }

  update(state: SimState, timeMs: number, bottom: number): void {
    const visible = state.status === 'running' && state.gapM <= TUNING.CHASER_VISIBLE_GAP_M;
    if (visible && !this.sprite.visible) this.enteredAtMs = timeMs;
    this.sprite.setVisible(visible);
    if (!visible) return;
    const grabbing = state.gapM <= GRAB_POSE_GAP_M;
    if (grabbing !== this.grabbing) {
      this.grabbing = grabbing;
      if (grabbing) this.sprite.stop().setTexture(ASSET_KEYS.CHASER_GRAB);
      else this.sprite.play(ANIM_KEYS.CHASER_RUN);
    }
    const y = worldY(-state.gapM);
    const away = 1 - Math.min(1, (timeMs - this.enteredAtMs) / ENTER_MS);
    const below = bottom > TUNING.LOGICAL_HEIGHT_PX ? Math.max(0, bottom + HALF_H - y) : 0;
    this.sprite.setPosition(thiefX(state.runner), y + below * away);
  }
}
