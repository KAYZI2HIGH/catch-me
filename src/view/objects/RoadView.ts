import type Phaser from 'phaser';
import { TUNING } from '../../core/tuning';
import { STRIP_PX, stripTexture } from '../biomes';
import { DEPTHS } from '../keys';

/** Scrolling road: two strips cover the screen and are reused as the Runner advances. */
export class RoadView {
  private readonly strips: readonly Phaser.GameObjects.Image[];
  private bottomIndex = -1;

  constructor(scene: Phaser.Scene) {
    this.strips = [0, 1].map((i) =>
      scene.add.image(0, 0, stripTexture(i)).setOrigin(0, 0).setDepth(DEPTHS.ROAD),
    );
  }

  update(distanceM: number): void {
    // Whole pixels, so no seam shows between the two strips.
    const scrolled = Math.round(distanceM * TUNING.PIXELS_PER_METER);
    const bottom = Math.floor(scrolled / STRIP_PX);
    const offset = scrolled - bottom * STRIP_PX;
    for (let i = 0; i < this.strips.length; i++) {
      const strip = this.strips[i];
      if (!strip) continue;
      if (bottom !== this.bottomIndex) strip.setTexture(stripTexture(bottom + i));
      strip.setY(offset - i * STRIP_PX);
    }
    this.bottomIndex = bottom;
  }
}
