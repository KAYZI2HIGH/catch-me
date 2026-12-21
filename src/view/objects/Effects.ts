import Phaser from 'phaser';
import { TUNING } from '../../core/tuning';
import { ASSET_KEYS, DEPTHS, UI_KEYS } from '../keys';
import type { HudLayout } from '../ui/hudLayout';

/** Pool sizes add up to 27 pieces, inside the 30-particle budget (AGENTS §8). */
const DUST_POOL = 6;
const STAR_POOL = 4;
const COIN_POOL = 16;
const BURST_COINS = 8;
const COIN_PX = 26;

/** Fixed set of images handed out in turn; a busy effect restarts its oldest piece. */
class Ring {
  private next = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly items: readonly Phaser.GameObjects.Image[],
  ) {}

  take(): Phaser.GameObjects.Image | undefined {
    const item = this.items[this.next];
    this.next = (this.next + 1) % this.items.length;
    if (item) this.scene.tweens.killTweensOf(item);
    return item;
  }
}

/** One-shot effects with the timings of canvas board 16. Cosmetic only. */
export class Effects {
  private readonly dustRing: Ring;
  private readonly starRing: Ring;
  private readonly coinRing: Ring;
  private readonly banner: Phaser.GameObjects.Image;
  /** Where collected coins fly to: the coin counter, which moves with the window's shape. */
  private coinHome = { x: 0, y: 0 };

  constructor(private readonly scene: Phaser.Scene) {
    const ring = (key: string, count: number, depth: number = DEPTHS.FX): Ring =>
      new Ring(
        scene,
        Array.from({ length: count }, () => this.image(key, depth)),
      );
    // Under the obstacles, so it billows out from their base and a van hides what is behind it.
    this.dustRing = ring(ASSET_KEYS.FX_DUST, DUST_POOL, DEPTHS.OBSTACLES - 0.5);
    this.starRing = ring(ASSET_KEYS.FX_HIT_STAR, STAR_POOL);
    this.coinRing = ring(UI_KEYS.COIN, COIN_POOL);
    this.banner = this.image(ASSET_KEYS.FX_BUST_BANNER, DEPTHS.HUD + 5);
  }

  setLayout({ COINS }: HudLayout): void {
    this.coinHome = { x: COINS.x + 20, y: COINS.y + COINS.h / 2 };
  }

  /** Puff that stays with the road: it drifts down at the Runner's speed. */
  dust(x: number, y: number, speedMps: number, size: number): void {
    const puff = this.dustRing.take();
    if (!puff) return;
    const ms = 350;
    puff
      .setPosition(x, y)
      .setScale(size * 0.5)
      .setAlpha(1)
      .setVisible(true);
    this.scene.tweens.add({
      targets: puff,
      scale: size * 1.2,
      duration: ms,
      ease: 'Quad.easeOut',
      onComplete: () => puff.setVisible(false),
    });
    this.scene.tweens.add({
      targets: puff,
      y: y + speedMps * TUNING.PIXELS_PER_METER * (ms / 1000),
      duration: ms,
    });
    this.scene.tweens.add({ targets: puff, alpha: 0, delay: ms - 120, duration: 120 });
  }

  hitStars(x: number, y: number): void {
    const stars = this.starRing.take();
    if (!stars) return;
    stars.setPosition(x, y).setScale(0).setAngle(-15).setAlpha(1).setVisible(true);
    this.scene.tweens.add({ targets: stars, scale: 1.15, duration: 240, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: stars, angle: 15, duration: 450 });
    this.scene.tweens.add({
      targets: stars,
      alpha: 0,
      delay: 300,
      duration: 150,
      onComplete: () => stars.setVisible(false),
    });
  }

  /** Coins pop out in a circle, hang, then fly to the coin counter. */
  coinBurst(x: number, y: number, amount: number): void {
    const count = Math.min(BURST_COINS, amount);
    const { x: homeX, y: homeY } = this.coinHome;
    for (let i = 0; i < count; i++) {
      const coin = this.coinRing.take();
      if (!coin) return;
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      const at = (radius: number): { x: number; y: number } => ({
        x: x + Math.cos(angle) * radius,
        y: y + Math.sin(angle) * radius,
      });
      const start = at(20);
      coin
        .setPosition(start.x, start.y)
        .setDisplaySize(COIN_PX, COIN_PX)
        .setAlpha(1)
        .setVisible(true);
      this.scene.tweens.add({
        targets: coin,
        ...at(count > 3 ? 90 : 50),
        duration: 250,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: coin,
            x: homeX,
            y: homeY,
            delay: 100 + i * 30,
            duration: 350,
            ease: 'Quad.easeIn',
            onComplete: () => coin.setVisible(false),
          });
        },
      });
    }
  }

  /** "BUSTED!" pops in, holds through the 0.8 s bust hold, then leaves upward. */
  bustBanner(): void {
    const { banner, scene } = this;
    scene.tweens.killTweensOf(banner);
    banner
      .setPosition(TUNING.LOGICAL_WIDTH_PX / 2, 330)
      .setScale(0)
      .setAlpha(1)
      .setVisible(true);
    scene.tweens.add({ targets: banner, scale: 1, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({
      targets: banner,
      y: -340,
      delay: 1000,
      duration: 200,
      ease: 'Quad.easeIn',
      onComplete: () => banner.setVisible(false),
    });
  }

  private image(key: string, depth: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, key).setDepth(depth).setVisible(false);
  }
}
