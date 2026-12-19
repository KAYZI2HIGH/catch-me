import Phaser from 'phaser';
import type { ObstacleEntity, ObstacleType, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ASSET_KEYS, DEPTHS, PALETTE } from '../keys';
import { TYPE, textStyle } from '../ui/theme';
import { isDogBarking, obstacleX, scooterWarnX, worldY } from '../worldLayout';
import { ObjectPool } from './ObjectPool';

const OBSTACLE_POOL = 32;
const WARN_POOL = 4;
const BARK_POOL = 4;
const BREAK_POOL = 6;
const LOOT_POOL = 48;
const COIN_PX = 22;
const CRATE_PX = 44;
/** Handoff board 21: dog run loop 8 fps; scooter warning blinks 3 times in 0.6 s. */
const DOG_RUN_FPS = 8;
const WARN_BLINK_HZ = 5;
/** Handoff: broken states fade out over 0.6 s. */
const BREAK_FADE_MS = 600;

const IDLE_TEXTURE: Record<ObstacleType, string> = {
  barrier: ASSET_KEYS.OBS_BARRIER,
  oil: ASSET_KEYS.OBS_OIL,
  van: ASSET_KEYS.OBS_VAN,
  dog: ASSET_KEYS.DOG_RUN_01,
  scooter: ASSET_KEYS.OBS_SCOOTER,
  barrel: ASSET_KEYS.OBS_BARREL,
};

/** Broken states in the manifest (batch C); other obstacles simply disappear when hit. */
const BROKEN_TEXTURE: Partial<Record<ObstacleType, string>> = {
  barrier: ASSET_KEYS.OBS_BARRIER_BREAK,
  oil: ASSET_KEYS.OBS_OIL_DRY,
};

/** Last frame's on-screen obstacles, kept in fixed arrays so tracking allocates nothing. */
const TRACK_MAX = 64;

/**
 * Renders the road from the sim snapshot: obstacles (batch C art), the scooter telegraph, the
 * dog's 3 m bark tell, broken pieces after a hit, coins and crates. Everything is pooled;
 * nothing feeds back into the sim.
 */
export class ObstacleLayer {
  private readonly scene: Phaser.Scene;
  private readonly obstacles: ObjectPool<Phaser.GameObjects.Image>;
  private readonly warns: ObjectPool<Phaser.GameObjects.Container>;
  private readonly barks: ObjectPool<Phaser.GameObjects.Text>;
  private readonly breaks: ObjectPool<Phaser.GameObjects.Image>;
  private readonly loot: ObjectPool<Phaser.GameObjects.Rectangle>;
  /** The 3 m → 2 m bark window lasts ~0.1 s at run speed, so the bubble lingers after a spook. */
  private readonly lingeringBark: Phaser.GameObjects.Text;
  private lastBarkX = 0;
  private lastBarkY = 0;
  /** Id of the last dog that barked, so each dog's bark sound plays once. */
  private lastBarkDogId = -1;
  private barkStarted = false;
  private readonly prevId = new Int32Array(TRACK_MAX);
  private readonly prevType: (ObstacleType | null)[] = new Array<ObstacleType | null>(
    TRACK_MAX,
  ).fill(null);
  private readonly prevX = new Float32Array(TRACK_MAX);
  private readonly prevY = new Float32Array(TRACK_MAX);
  private prevCount = 0;
  private readonly currId = new Int32Array(TRACK_MAX);
  private readonly currType: (ObstacleType | null)[] = new Array<ObstacleType | null>(
    TRACK_MAX,
  ).fill(null);
  private readonly currX = new Float32Array(TRACK_MAX);
  private readonly currY = new Float32Array(TRACK_MAX);
  private currCount = 0;
  /** Set by the `stumble` event: the next update breaks the vanished obstacle of this type. */
  private pendingBreak: ObstacleType | null = null;
  private readonly hide = (o: { setVisible(v: boolean): unknown }): void => {
    o.setVisible(false);
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.lingeringBark = this.createBark(scene);
    this.obstacles = new ObjectPool(
      OBSTACLE_POOL,
      () => scene.add.image(0, 0, ASSET_KEYS.OBS_BARRIER),
      this.hide,
    );
    this.warns = new ObjectPool(WARN_POOL, () => this.createWarn(scene), this.hide);
    this.barks = new ObjectPool(BARK_POOL, () => this.createBark(scene), this.hide);
    // Broken pieces fade on their own tween, so they are not released every frame.
    this.breaks = new ObjectPool(
      BREAK_POOL,
      () => scene.add.image(0, 0, ASSET_KEYS.OBS_BARRIER_BREAK).setDepth(DEPTHS.OBSTACLES),
      this.hide,
    );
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

  /** Call on a `stumble` event (Game). */
  noteStumble(type: ObstacleType): void {
    this.pendingBreak = type;
  }

  /** Returns true when a dog starts its bark tell this frame (Game plays the sound). */
  update(state: SimState, timeMs: number): boolean {
    this.barkStarted = false;
    this.obstacles.releaseAll(this.hide);
    this.warns.releaseAll(this.hide);
    this.barks.releaseAll(this.hide);
    this.loot.releaseAll(this.hide);

    this.currCount = 0;
    for (const obs of state.obstacles) this.drawObstacle(obs, state, timeMs);
    if (this.pendingBreak !== null) this.spawnBreak(this.pendingBreak);
    this.swapTracking();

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

  private drawObstacle(obs: ObstacleEntity, state: SimState, timeMs: number): void {
    const y = worldY(obs.distanceM - state.distanceM);

    if (obs.type === 'scooter' && !obs.landed) {
      // Telegraph: arrow and horn at the entry edge, blinking until it crosses (GDD §7.8).
      const warn = this.warns.acquire();
      if (!warn) return;
      const blinkOn = Math.floor((timeMs / 1000) * WARN_BLINK_HZ * 2) % 2 === 0;
      warn
        .setPosition(scooterWarnX(obs.side), y)
        .setScale(obs.side < 0 ? 1 : -1, 1)
        .setAlpha(blinkOn ? 1 : 0.35)
        .setVisible(true);
      return;
    }

    // Drop-in: grows from 15% to full size over the 0.30 s drop (GDD §7.5).
    const drop = obs.landed ? 1 : 1 - obs.dropRemainingS / TUNING.DROP_ANIMATION_S;
    const scale = Math.max(0.15, Math.min(1, drop));
    const x = obstacleX(obs);
    const sprite = this.obstacles.acquire();
    if (!sprite) return;

    let texture = IDLE_TEXTURE[obs.type];
    const barking = obs.type === 'dog' && isDogBarking(obs, state.runner, state.distanceM);
    if (obs.type === 'dog') {
      texture = barking
        ? ASSET_KEYS.DOG_BARK
        : Math.floor((timeMs / 1000) * DOG_RUN_FPS) % 2 === 0
          ? ASSET_KEYS.DOG_RUN_01
          : ASSET_KEYS.DOG_RUN_02;
    }
    sprite
      .setTexture(texture)
      .setPosition(x, y)
      .setScale(scale)
      // The scooter art faces right; mirror it when it crosses leftward (from the right edge).
      .setFlipX(obs.type === 'scooter' && obs.side > 0)
      .setAlpha(obs.landed ? 1 : 0.55 + 0.45 * scale)
      .setDepth(obs.type === 'oil' ? DEPTHS.OIL : DEPTHS.OBSTACLES)
      .setVisible(true);
    if (barking) this.noteBark(obs.id, x, y - sprite.displayHeight / 2 - 4);
    this.track(obs, x, y);
  }

  private noteBark(dogId: number, x: number, y: number): void {
    if (dogId !== this.lastBarkDogId) {
      this.lastBarkDogId = dogId;
      this.barkStarted = true;
    }
    this.lastBarkX = x;
    this.lastBarkY = y;
    this.barks.acquire()?.setPosition(x, y).setVisible(true);
  }

  private track(obs: ObstacleEntity, x: number, y: number): void {
    if (this.currCount >= TRACK_MAX) return;
    const i = this.currCount++;
    this.currId[i] = obs.id;
    this.currType[i] = obs.type;
    this.currX[i] = x;
    this.currY[i] = y;
  }

  /** The obstacle of `type` that was on screen last frame and is gone now breaks where it stood. */
  private spawnBreak(type: ObstacleType): void {
    this.pendingBreak = null;
    const texture = BROKEN_TEXTURE[type];
    if (!texture) return;
    for (let i = 0; i < this.prevCount; i++) {
      if (this.prevType[i] !== type || this.isCurrent(this.prevId[i] ?? -1)) continue;
      const piece = this.breaks.acquire() ?? this.recycleBreaks();
      if (!piece) return;
      this.scene.tweens.killTweensOf(piece);
      piece
        .setTexture(texture)
        .setPosition(this.prevX[i] ?? 0, this.prevY[i] ?? 0)
        .setDepth(type === 'oil' ? DEPTHS.OIL : DEPTHS.OBSTACLES)
        .setAlpha(1)
        .setVisible(true);
      this.scene.tweens.add({
        targets: piece,
        alpha: 0,
        duration: BREAK_FADE_MS,
        onComplete: () => piece.setVisible(false),
      });
      return;
    }
  }

  private recycleBreaks(): Phaser.GameObjects.Image | null {
    this.breaks.releaseAll(this.hide);
    return this.breaks.acquire();
  }

  private isCurrent(id: number): boolean {
    for (let i = 0; i < this.currCount; i++) if (this.currId[i] === id) return true;
    return false;
  }

  private swapTracking(): void {
    for (let i = 0; i < this.currCount; i++) {
      this.prevId[i] = this.currId[i] ?? -1;
      this.prevType[i] = this.currType[i] ?? null;
      this.prevX[i] = this.currX[i] ?? 0;
      this.prevY[i] = this.currY[i] ?? 0;
    }
    this.prevCount = this.currCount;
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

  private createWarn(scene: Phaser.Scene): Phaser.GameObjects.Container {
    // The arrow points right (into the road from the left edge); the container is mirrored for
    // a scooter coming from the right edge. The horn sits just inside the arrow's tail.
    const arrow = scene.add.image(0, 0, ASSET_KEYS.OBS_SCOOTER_WARN);
    const horn = scene.add.image(-10, -52, ASSET_KEYS.OBS_SCOOTER_HORN);
    return scene.add.container(0, 0, [arrow, horn]).setDepth(DEPTHS.FX);
  }
}
