import type Phaser from 'phaser';
import { DEPTHS, PALETTE } from '../keys';

const BAND_PX = 12;
/** Board 16: three bands, outside in, pulsing between 45% and 100% of these every 900 ms. */
const BAND_ALPHA = [0.72, 0.4, 0.16] as const;
const PULSE_MS = 900;

/** Red screen-edge glow while the thief is close to escaping (GDD §7.1, gap ≥ 20 m). */
export class DangerVignette {
  private readonly bands: readonly Phaser.GameObjects.Rectangle[];

  constructor(scene: Phaser.Scene) {
    const { width, height } = scene.scale;
    this.bands = BAND_ALPHA.map((_, i) => {
      const inset = BAND_PX * (2 * i + 1);
      return scene.add
        .rectangle(width / 2, height / 2, width - inset, height - inset)
        .setStrokeStyle(BAND_PX, PALETTE.WARNING)
        .setDepth(DEPTHS.VIGNETTE)
        .setVisible(false);
    });
  }

  update(active: boolean, timeMs: number): void {
    const wave = 0.5 - 0.5 * Math.cos((timeMs / PULSE_MS) * Math.PI * 2);
    for (let i = 0; i < this.bands.length; i++) {
      this.bands[i]?.setVisible(active).setAlpha((BAND_ALPHA[i] ?? 0) * (0.45 + 0.55 * wave));
    }
  }
}
