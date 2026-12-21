import type Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import type { Parts } from '../stage';
import { CHAOS_BAR } from './hudLayout';
import { TYPE, textStyle } from './theme';

const EDGE = 6;

/** The placement budget, under the tray in every window. */
export class ChaosBar {
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private shown = -1;

  constructor(scene: Phaser.Scene, parts: Parts) {
    const { x, y, w, h } = CHAOS_BAR;
    const cy = y + h / 2;
    const box = (boxW: number, boxH: number, color: number): Phaser.GameObjects.Rectangle =>
      parts.add(scene.add.rectangle(x + w / 2, cy, boxW, boxH, color).setRounded(boxH / 2));
    box(w, h, PALETTE.UI_PANEL).setDepth(DEPTHS.HUD);
    box(w - EDGE * 2, h - EDGE * 2, PALETTE.ROAD).setDepth(DEPTHS.HUD);
    this.fill = box(w - EDGE * 2, h - EDGE * 2, PALETTE.CHAOS).setDepth(DEPTHS.HUD);
    parts.add(scene.add.image(x + 23, cy, UI_KEYS.BOLT).setDepth(DEPTHS.HUD + 1));
    this.label = parts.add(
      scene.add
        .text(x + w / 2, cy, '', {
          ...textStyle(TYPE.SMALL),
          stroke: PALETTE.UI_PANEL_HEX,
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 2),
    );
  }

  update(state: SimState): void {
    const chaos = Math.floor(state.chaos);
    if (chaos === this.shown) return;
    this.shown = chaos;
    const { x, w, h } = CHAOS_BAR;
    const inner = h - EDGE * 2;
    const full = w - EDGE * 2;
    // Never narrower than its own round ends.
    const fillW = Math.max(inner, full * Math.min(1, state.chaos / state.chaosMax));
    this.fill.setSize(fillW, inner).setX(x + EDGE + fillW / 2);
    this.label.setText(`${chaos} / ${state.chaosMax}`);
  }
}
