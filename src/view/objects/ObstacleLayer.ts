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
/** Handoff board 21: dog run loop 8 fps; scooter warning blinks 3 times in 0.6 s. */
const DOG_RUN_FPS = 8;
const WARN_BLINK_HZ = 5;
/** Handoff: broken states fade out over 0.6 s. */
const BREAK_FADE_MS = 600;
/** Board 7: an obstacle falls from 180 px above its landing spot. */
const DROP_HEIGHT_PX = 180;
const DROP_POOL = 8;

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
 * dog's 3 m bark tell, landing markers and broken pieces after a hit. Everything is pooled;
 * nothing feeds back into the sim.
 */
export class ObstacleLayer {
  private readonly scene: Phaser.Scene;
  private readonly obstacles: ObjectPool<Phaser.GameObjects.Image>;
  private readonly warns: ObjectPool<Phaser.GameObjects.Container>;
  private readonly barks: ObjectPool<Phaser.GameObjects.Text>;
  private readonly breaks: ObjectPool<Phaser.GameObjects.Image>;
  private readonly spots: ObjectPool<Phaser.GameObjects.Ellipse>;
  private readonly rings: ObjectPool<Phaser.GameObjects.Image>;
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
    this.spots = new ObjectPool(
      DROP_POOL,
      () => scene.add.ellipse(0, 0, 140, 48, PALETTE.UI_PANEL, 0.4).setDepth(DEPTHS.DROP_ZONE),
      this.hide,
    );
    this.rings = new ObjectPool(
      DROP_POOL,
      () => scene.add.image(0, 0, ASSET_KEYS.FX_DROP_SHADOW).setDepth(DEPTHS.LOOT),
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
    this.spots.releaseAll(this.hide);
    this.rings.releaseAll(this.hide);

    this.currCount = 0;
    for (const obs of state.obstacles) this.drawObstacle(obs, state, timeMs);
    if (this.pendingBreak !== null) this.spawnBreak(this.pendingBreak);
    this.swapTracking();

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

    // Drop-in over 0.30 s (GDD §7.5, board 7): falls 180 px while a spot grows on the target.
    // Oil has no body to fall, so it splats out from 60%.
    const drop = obs.landed ? 1 : 1 - obs.dropRemainingS / TUNING.DROP_ANIMATION_S;
    const isOil = obs.type === 'oil';
    const scale = isOil ? 0.6 + 0.4 * drop : 1.25 - 0.25 * drop;
    const fallY = isOil ? 0 : DROP_HEIGHT_PX * (1 - drop * drop);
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
      .setPosition(x, y - fallY)
      .setScale(scale)
      // The scooter art faces right; mirror it when it crosses leftward (from the right edge).
      .setFlipX(obs.type === 'scooter' && obs.side > 0)
      .setAlpha(1)
      .setDepth(obs.type === 'oil' ? DEPTHS.OIL : DEPTHS.OBSTACLES)
      .setVisible(true);
    if (barking) this.noteBark(obs.id, x, y - sprite.displayHeight / 2 - 4);
    this.track(obs, x, y);
    if (obs.landed || isOil) return;
    this.spots
      .acquire()
      ?.setPosition(x, y)
      .setScale(0.4 + 0.6 * drop)
      .setVisible(true);
    this.rings.acquire()?.setPosition(x, y).setVisible(true);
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
