import type Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ASSET_KEYS, DEPTHS, UI_KEYS } from '../keys';
import { lanePosX, worldY } from '../worldLayout';
import { ObjectPool } from './ObjectPool';

const LOOT_POOL = 48;
const SPARKLE_POOL = 5;
const COIN_PX = 28;
const CRATE_PX = 44;
/** Board 16: a sparkle grows and shrinks over 500 ms. */
const SPARKLE_MS = 500;
const FADE_IN_PX = 40;

const hide = (image: Phaser.GameObjects.Image): void => {
  image.setVisible(false);
};

/** Coins and crates waiting on the road, with a twinkle on up to five of them. */
export class LootLayer {
  private readonly loot: ObjectPool<Phaser.GameObjects.Image>;
  private readonly sparkles: ObjectPool<Phaser.GameObjects.Image>;

  constructor(scene: Phaser.Scene) {
    this.loot = new ObjectPool(
      LOOT_POOL,
      () => scene.add.image(0, 0, UI_KEYS.COIN).setDepth(DEPTHS.LOOT),
      hide,
    );
    this.sparkles = new ObjectPool(
      SPARKLE_POOL,
      () => scene.add.image(0, 0, ASSET_KEYS.FX_SPARKLE).setDepth(DEPTHS.LOOT + 1),
      hide,
    );
  }

  /** `hideAbove`: a tall window shows street above the play area, but nothing on it early. */
  update(state: SimState, timeMs: number, hideAbove: boolean): void {
    this.loot.releaseAll(hide);
    this.sparkles.releaseAll(hide);
    for (const item of state.loot) {
      const y = worldY(item.distanceM - state.distanceM);
      if (y < (hideAbove ? 0 : -CRATE_PX) || y > TUNING.LOGICAL_HEIGHT_PX + 2 * CRATE_PX) continue;
      const alpha = hideAbove ? Math.min(1, y / FADE_IN_PX) : 1;
      const piece = this.loot.acquire();
      if (!piece) break;
      const x = lanePosX(item.lane);
      const size = item.crate ? CRATE_PX : COIN_PX;
      piece
        .setTexture(item.crate ? UI_KEYS.CRATE : UI_KEYS.COIN)
        .setDisplaySize(size, size)
        .setPosition(x, y)
        .setAlpha(alpha)
        .setVisible(true);
      // Each piece twinkles at its own moment.
      const beat = (timeMs / SPARKLE_MS + item.id * 0.37) % 1;
      this.sparkles
        .acquire()
        ?.setPosition(x + 14, y - 14)
        .setScale(0.7 * Math.sin(beat * Math.PI))
        .setAngle(beat * 45)
        .setVisible(true);
    }
  }
}
