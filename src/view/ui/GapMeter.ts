import type Phaser from 'phaser';
import { TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import type { Parts } from '../stage';
import { gapMeterY, type HudLayout } from './hudLayout';
import { displayStyle } from './theme';

const HEAD_PX = 62;
const TICK_M = 4;

/** Distance between Bruno (bottom) and escape (top): green while he is in sight, red in danger. */
export class GapMeter {
  private readonly pointer: Phaser.GameObjects.Triangle;
  private readonly chip: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private shownM = -1;

  constructor(scene: Phaser.Scene, layout: HudLayout, parts: Parts) {
    const { x, y, w, h } = layout.GAP_METER;
    const { add } = scene;
    const cx = x + w / 2;
    const at = (gapM: number): number => gapMeterY(gapM, TUNING.ESCAPE_GAP_M);
    parts.add(
      add
        .rectangle(cx, y + h / 2, w + 4, h, PALETTE.UI_PANEL)
        .setRounded(8)
        .setDepth(DEPTHS.HUD),
    );
    const zones: readonly [number, number, number][] = [
      [0, TUNING.CHASER_VISIBLE_GAP_M, PALETTE.GO],
      [TUNING.CHASER_VISIBLE_GAP_M, TUNING.DANGER_VIGNETTE_GAP_M, PALETTE.VAN_YELLOW],
      [TUNING.DANGER_VIGNETTE_GAP_M, TUNING.ESCAPE_GAP_M, PALETTE.WARNING],
    ];
    for (const [from, to, color] of zones) {
      const top = at(to) + 2;
      parts.add(
        add
          .rectangle(cx, (top + at(from)) / 2, w - 6, at(from) - top, color)
          .setDepth(DEPTHS.HUD + 1),
      );
    }
    for (let m = TICK_M; m < TUNING.ESCAPE_GAP_M; m += TICK_M) {
      if (m === TUNING.CHASER_VISIBLE_GAP_M || m === TUNING.DANGER_VIGNETTE_GAP_M) continue;
      parts.add(add.rectangle(x + 8, at(m), 12, 3, PALETTE.UI_PANEL).setDepth(DEPTHS.HUD + 1));
    }
    const head = (key: string, headY: number): Phaser.GameObjects.Image =>
      parts.add(
        add
          .image(cx, headY, key)
          .setDisplaySize(HEAD_PX, HEAD_PX)
          .setDepth(DEPTHS.HUD + 2),
      );
    head(UI_KEYS.THIEF_HEAD, y - 4);
    head(UI_KEYS.CHASER_HEAD, y + h - 2);

    this.pointer = parts.add(
      add
        .triangle(x + 32, 0, 14, 0, 0, 9, 14, 18, PALETTE.UI_TEXT)
        .setStrokeStyle(4, PALETTE.UI_PANEL)
        .setDepth(DEPTHS.HUD + 3),
    );
    this.chip = parts.add(
      add
        .rectangle(x + 70, 0, 62, 36, PALETTE.UI_PANEL)
        .setRounded(12)
        .setDepth(DEPTHS.HUD + 2),
    );
    this.label = parts.add(
      add
        .text(x + 70, 0, '', displayStyle(20))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 4),
    );
  }

  update(gapM: number): void {
    const y = gapMeterY(gapM, TUNING.ESCAPE_GAP_M);
    this.pointer.setY(y);
    this.chip.setY(y);
    this.label.setY(y);
    const metres = Math.round(gapM);
    if (metres === this.shownM) return;
    this.shownM = metres;
    this.label.setText(`${metres} m`);
  }
}
