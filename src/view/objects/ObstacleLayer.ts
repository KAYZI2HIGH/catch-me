import Phaser from 'phaser';
import type { ObstacleEntity, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ASSET_KEYS, DEPTHS, PALETTE } from '../keys';
import { OBSTACLE_LOOK } from '../placeholders';
import { TYPE, textStyle } from '../ui/theme';
import { isDogBarking, OBSTACLE_FRAME_PX, obstacleX, scooterWarnX, worldY } from '../worldLayout';
import { ObjectPool } from './ObjectPool';

const BARRIER_POOL = 24;
const BOX_POOL = 24;
const WARN_POOL = 4;
const BARK_POOL = 4;
const LOOT_POOL = 48;
const COIN_PX = 22;
const CRATE_PX = 44;

type Box = Phaser.GameObjects.Container & {
  rect: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
};

/**
 * Renders the road from the sim snapshot: obstacles, the scooter telegraph, the dog's
 * 3 m bark tell, coins and crates. Everything is pooled; nothing feeds back into the sim.
 * Flat boxes stand in for batch C art; the barrier uses its batch A art.
 */
export class ObstacleLayer {
  private readonly barriers: ObjectPool<Phaser.GameObjects.Image>;
  private readonly boxes: ObjectPool<Box>;
  private readonly warns: ObjectPool<Phaser.GameObjects.Container>;
  private readonly barks: ObjectPool<Phaser.GameObjects.Text>;
  private readonly loot: ObjectPool<Phaser.GameObjects.Rectangle>;
  /** The 3 m → 2 m bark window lasts ~0.1 s at run speed, so the bubble lingers after a spook. */
  private readonly lingeringBark: Phaser.GameObjects.Text;
  private lastBarkX = 0;
  /** Id of the last dog that barked, so each dog's bark sound plays once. */
  private lastBarkDogId = -1;
  private barkStarted = false;
  private lastBarkY = 0;
  private readonly scene: Phaser.Scene;
  private readonly hide = (o: { setVisible(v: boolean): unknown }): void => {
    o.setVisible(false);
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.lingeringBark = this.createBark(scene);
    this.barriers = new ObjectPool(
      BARRIER_POOL,
      () => scene.add.image(0, 0, ASSET_KEYS.OBS_BARRIER).setDepth(DEPTHS.OBSTACLES),
      this.hide,
    );
    this.boxes = new ObjectPool(BOX_POOL, () => this.createBox(scene), this.hide);
    this.warns = new ObjectPool(WARN_POOL, () => this.createWarn(scene), this.hide);
    this.barks = new ObjectPool(BARK_POOL, () => this.createBark(scene), this.hide);
    this.loot = new ObjectPool(
      LOOT_POOL,
      () =>
        scene.add
          .rectangle(0, 0, COIN_PX, COIN_PX)
          .setStrokeStyle(3, PALETTE.UI_PANEL)
          .setDepth(DEPTHS.LOOT),
      this.hide,
    );
  }

  /** Returns true when a dog starts its bark tell this frame (Game plays the sound). */
  update(state: SimState): boolean {
    this.barkStarted = false;
    this.barriers.releaseAll(this.hide);
    this.boxes.releaseAll(this.hide);
    this.warns.releaseAll(this.hide);
    this.barks.releaseAll(this.hide);
    this.loot.releaseAll(this.hide);

    for (const obs of state.obstacles) this.drawObstacle(obs, state);
    for (const item of state.loot) {
      const y = worldY(item.distanceM - state.distanceM);
      if (y < -CRATE_PX || y > TUNING.LOGICAL_HEIGHT_PX + CRATE_PX) continue;
      const piece = this.loot.acquire();
      if (!piece) break;
      const x = TUNING.LANE_WIDTH_PX * item.lane + TUNING.LANE_WIDTH_PX / 2;
      if (item.crate) {
        piece.setSize(CRATE_PX, CRATE_PX).setFillStyle(PALETTE.CHAOS).setAngle(0);
      } else {
        // A coin pile reads as a yellow diamond until the batch D coin art.
        piece.setSize(COIN_PX, COIN_PX).setFillStyle(PALETTE.VAN_YELLOW).setAngle(45);
      }
      piece.setPosition(x, y).setVisible(true);
    }
    return this.barkStarted;
  }

  private drawObstacle(obs: ObstacleEntity, state: SimState): void {
    const y = worldY(obs.distanceM - state.distanceM);

    if (obs.type === 'scooter' && !obs.landed) {
      // Telegraph: horn arrow at the entry edge for 0.6 s before it crosses (GDD §7.8).
      const warn = this.warns.acquire();
      if (!warn) return;
      warn
        .setPosition(scooterWarnX(obs.side), y)
        .setScale(obs.side < 0 ? 1 : -1, 1)
        .setVisible(true);
      return;
    }

    // Drop-in: grows from 15% to full size over the 0.30 s drop (GDD §7.5).
    const drop = obs.landed ? 1 : 1 - obs.dropRemainingS / TUNING.DROP_ANIMATION_S;
    const scale = Math.max(0.15, Math.min(1, drop));
    const alpha = obs.landed ? 1 : 0.55 + 0.45 * scale;
    const x = obstacleX(obs);

    if (obs.type === 'barrier') {
      this.barriers.acquire()?.setPosition(x, y).setScale(scale).setAlpha(alpha).setVisible(true);
      return;
    }

    const box = this.boxes.acquire();
    if (!box) return;
    const frame = OBSTACLE_FRAME_PX[obs.type];
    const look = OBSTACLE_LOOK[obs.type];
    box.rect.setSize(frame.w, frame.h).setFillStyle(look.color);
    box.label.setText(look.label);
    box
      .setPosition(x, y)
      .setScale(scale)
      .setAlpha(alpha)
      .setDepth(obs.type === 'oil' ? DEPTHS.OIL : DEPTHS.OBSTACLES)
      .setVisible(true);

    if (isDogBarking(obs, state.runner, state.distanceM)) {
      if (obs.id !== this.lastBarkDogId) {
        this.lastBarkDogId = obs.id;
        this.barkStarted = true;
      }
      this.lastBarkX = x;
      this.lastBarkY = y - frame.h / 2 - 4;
      this.barks.acquire()?.setPosition(this.lastBarkX, this.lastBarkY).setVisible(true);
    }
  }

  /** Call on the `spooked` event: the dog is gone from the sim, the bubble fades out. */
  lingerBark(): void {
    this.scene.tweens.killTweensOf(this.lingeringBark);
    this.lingeringBark.setPosition(this.lastBarkX, this.lastBarkY).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: this.lingeringBark,
      alpha: 0,
      y: this.lastBarkY - 24,
      delay: 250,
      duration: 250,
      onComplete: () => this.lingeringBark.setVisible(false),
    });
  }

  private createBark(scene: Phaser.Scene): Phaser.GameObjects.Text {
    return scene.add
      .text(
        0,
        0,
        'WOOF!',
        textStyle(TYPE.LABEL, PALETTE.UI_PANEL_HEX, {
          backgroundColor: PALETTE.UI_TEXT_HEX,
          padding: { x: 6, y: 2 },
        }),
      )
      .setOrigin(0.5, 1)
      .setDepth(DEPTHS.FX)
      .setVisible(false);
  }

  private createBox(scene: Phaser.Scene): Box {
    const rect = scene.add
      .rectangle(0, 0, 10, 10, PALETTE.ROAD)
      .setStrokeStyle(5, PALETTE.UI_PANEL);
    const label = scene.add
      .text(
        0,
        0,
        '',
        textStyle(TYPE.LABEL, PALETTE.UI_TEXT_HEX, {
          stroke: PALETTE.UI_PANEL_HEX,
          strokeThickness: 5,
        }),
      )
      .setOrigin(0.5);
    const box = scene.add.container(0, 0, [rect, label]) as Box;
    box.rect = rect;
    box.label = label;
    return box;
  }

  private createWarn(scene: Phaser.Scene): Phaser.GameObjects.Container {
    // Points right; mirrored for a scooter coming from the right edge.
    const arrow = scene.add
      .triangle(0, 0, -40, -28, 40, 0, -40, 28, PALETTE.WARNING)
      .setStrokeStyle(5, PALETTE.UI_PANEL);
    const horn = scene.add
      .text(
        -14,
        0,
        '!',
        textStyle(TYPE.TITLE, PALETTE.UI_TEXT_HEX, {
          stroke: PALETTE.UI_PANEL_HEX,
          strokeThickness: 6,
        }),
      )
      .setOrigin(0.5);
    return scene.add.container(0, 0, [arrow, horn]).setDepth(DEPTHS.FX);
  }
}
