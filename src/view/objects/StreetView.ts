import type Phaser from 'phaser';
import { TUNING } from '../../core/tuning';
import { sideTexture, STRIP_PX, stripTexture, type RoadSide } from '../biomes';
import { DEPTHS } from '../keys';
import { SIDE_STRIP_W, whenSideArtReady } from '../sideArt';
import { Parts } from '../stage';
import type { ViewFrame } from '../viewport';

/** Road tiles carry this much kerb planting on each side of the road. */
const ROAD_OVERHANG_PX = 30;

interface Strip {
  image: Phaser.GameObjects.Image;
  /** Row above the strip at the play area's lower edge. */
  row: number;
  side: RoadSide | null;
}

/** The street and the neighbourhood beside it: strips reused as the Runner advances. */
export class StreetView {
  private readonly parts = new Parts();
  private readonly strips: Strip[] = [];
  private readonly rows: number[] = [];
  private bottomIndex = Number.NaN;
  private distanceM = 0;
  private gone = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly frame: ViewFrame,
    /** Menu screens put the street behind everything they draw. */
    private readonly depth: number = DEPTHS.ROAD,
  ) {
    const last = Math.ceil((STRIP_PX - 1 - frame.top) / STRIP_PX);
    for (let row = frame.bottom > STRIP_PX ? -1 : 0; row <= last; row++) this.rows.push(row);
    for (const row of this.rows) this.addStrip(row, null, -ROAD_OVERHANG_PX, false);
    this.update(0);
    if (frame.side > 0) {
      whenSideArtReady(scene, () => {
        if (!this.gone) this.addSides();
      });
    }
  }

  update(distanceM: number): void {
    this.distanceM = distanceM;
    // Whole pixels, so no seam shows between two strips.
    const scrolled = Math.round(distanceM * TUNING.PIXELS_PER_METER);
    const bottom = Math.floor(scrolled / STRIP_PX);
    const offset = scrolled - bottom * STRIP_PX;
    for (const { image, row, side } of this.strips) {
      if (bottom !== this.bottomIndex) {
        const road = stripTexture(Math.max(0, bottom + row));
        image.setTexture(side === null ? road : sideTexture(road, side));
      }
      image.setY(offset - row * STRIP_PX);
    }
    this.bottomIndex = bottom;
  }

  destroy(): void {
    this.gone = true;
    this.parts.destroy();
  }

  private addSides(): void {
    // One strip covers an ultrawide monitor; anything wider continues with mirrored copies.
    const columns = Math.ceil(this.frame.side / SIDE_STRIP_W);
    for (const row of this.rows) {
      for (let c = 0; c < columns; c++) {
        const mirrored = c % 2 === 1;
        this.addStrip(row, 'left', -(c + 1) * SIDE_STRIP_W, !mirrored);
        this.addStrip(row, 'right', TUNING.LOGICAL_WIDTH_PX + c * SIDE_STRIP_W, mirrored);
      }
    }
    this.bottomIndex = Number.NaN;
    this.update(this.distanceM);
  }

  private addStrip(row: number, side: RoadSide | null, x: number, flip: boolean): void {
    const road = stripTexture(0);
    const image = this.scene.add
      .image(x, 0, side === null ? road : sideTexture(road, side))
      .setOrigin(0, 0)
      .setFlipX(flip)
      // Under the road, whose kerb planting hangs over the pavement.
      .setDepth(side === null ? this.depth : this.depth - 1);
    this.strips.push({ image: this.parts.add(image), row, side });
  }
}
