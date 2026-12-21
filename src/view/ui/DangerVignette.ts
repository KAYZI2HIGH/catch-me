import type Phaser from 'phaser';
import { DEPTHS, PALETTE } from '../keys';
import type { Parts } from '../stage';
import type { ViewFrame } from '../viewport';

const BAND_PX = 12;
/** Board 16: three bands, outside in, pulsing between 45% and 100% of these every 900 ms. */
const BAND_ALPHA = [0.72, 0.4, 0.16] as const;
const PULSE_MS = 900;
/** On a wide screen the warning frames the road and the HUD beside it, not the far edges. */
const MAX_W = 1000;

/** Red screen-edge glow while the thief is close to escaping (GDD §7.1, gap ≥ 20 m). */
export class DangerVignette {
  private readonly bands: readonly Phaser.GameObjects.Rectangle[];

  constructor(scene: Phaser.Scene, frame: ViewFrame, parts: Parts) {
    const width = Math.min(frame.width, MAX_W);
    const { height } = frame;
    const cy = frame.top + height / 2;
    this.bands = BAND_ALPHA.map((_, i) => {
      const inset = BAND_PX * (2 * i + 1);
      const band = scene.add
        .rectangle(270, cy, width - inset, height - inset)
        .setStrokeStyle(BAND_PX, PALETTE.WARNING)
        .setDepth(DEPTHS.VIGNETTE)
        .setVisible(false);
      return parts.add(band);
    });
  }

  update(active: boolean, timeMs: number): void {
    const wave = 0.5 - 0.5 * Math.cos((timeMs / PULSE_MS) * Math.PI * 2);
    for (let i = 0; i < this.bands.length; i++) {
      this.bands[i]?.setVisible(active).setAlpha((BAND_ALPHA[i] ?? 0) * (0.45 + 0.55 * wave));
    }
  }
}
