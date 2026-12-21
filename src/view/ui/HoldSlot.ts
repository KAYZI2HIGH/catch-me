import Phaser from 'phaser';
import type { PowerUpType, SimState } from '../../core/state';
import { powerUpDurationS } from '../../core/powerups';
import { DEPTHS, PALETTE, powerUpIconKey } from '../keys';
import { POWER_UP_LOOK } from '../placeholders';
import type { Parts } from '../stage';
import type { HudLayout } from './hudLayout';
import { displayStyle, TYPE, textStyle } from './theme';

const RING_STEPS = 40;
const ICON_PX = 60;
const DASHES = 16;

/**
 * GDD §7.11 hold slot. Shows the held power-up, or the running one with a draining ring and its
 * seconds. The tap itself is routed by `resolveTap`. Batch D icons.
 */
export class HoldSlot {
  private readonly icon: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly timer: Phaser.GameObjects.Rectangle;
  private readonly seconds: Phaser.GameObjects.Text;
  private readonly toast: Phaser.GameObjects.Text;
  private shownHeld: PowerUpType | null | undefined = undefined;
  private shownActive: PowerUpType | null | undefined = undefined;
  private shownRingStep = -1;
  private shownSeconds = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: HudLayout,
    parts: Parts,
  ) {
    const { cx, cy, circleD } = layout.HOLD_SLOT;
    const { add } = scene;
    parts.add(add.circle(cx, cy, circleD / 2, PALETTE.UI_PANEL, 0.72).setDepth(DEPTHS.HUD));
    this.icon = parts.add(
      add
        .image(cx, cy, powerUpIconKey('radar'))
        .setDisplaySize(ICON_PX, ICON_PX)
        .setDepth(DEPTHS.HUD + 1)
        .setVisible(false),
    );
    this.ring = parts.add(add.graphics().setDepth(DEPTHS.HUD + 2));
    this.timer = parts.add(
      add
        .rectangle(cx, cy + 55, 72, 30, PALETTE.RUNNER_TEAL)
        .setRounded(12)
        .setStrokeStyle(5, PALETTE.UI_PANEL)
        .setDepth(DEPTHS.HUD + 3)
        .setVisible(false),
    );
    this.seconds = parts.add(
      add
        .text(cx, cy + 55, '', displayStyle(20, PALETTE.UI_PANEL_HEX))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 4)
        .setVisible(false),
    );
    const wide = layout.frame.mode === 'wide';
    this.toast = parts.add(
      add
        .text(
          wide ? cx : cx + 50,
          cy - 68,
          '',
          textStyle(TYPE.SMALL, PALETTE.UI_TEXT_HEX, {
            backgroundColor: PALETTE.UI_PANEL_HEX,
            padding: { x: 8, y: 4 },
          }),
        )
        .setOrigin(wide ? 0.5 : 1, 0.5)
        .setDepth(DEPTHS.HUD + 3)
        .setVisible(false),
    );
  }

  update(state: SimState): void {
    const held = state.heldPowerUp;
    const active = state.activePowerUp;
    if (held !== this.shownHeld || active !== this.shownActive) {
      this.shownHeld = held;
      this.shownActive = active;
      const shown = held ?? active;
      this.icon.setVisible(shown !== null);
      if (shown !== null) {
        this.icon.setTexture(powerUpIconKey(shown)).setDisplaySize(ICON_PX, ICON_PX);
      }
      this.timer.setVisible(active !== null);
      this.seconds.setVisible(active !== null);
      if (active !== null) this.timer.setFillStyle(POWER_UP_LOOK[active].color);
      this.shownRingStep = -1;
    }

    if (active !== null) {
      const seconds = `${state.activePowerUpRemainingS.toFixed(1)} s`;
      if (seconds !== this.shownSeconds) {
        this.shownSeconds = seconds;
        this.seconds.setText(seconds);
      }
    }
    const total = active === null ? 1 : powerUpDurationS(active, state.powerUpLevels[active]);
    const ringStep =
      active === null ? 0 : Math.ceil((state.activePowerUpRemainingS / total) * RING_STEPS);
    if (ringStep !== this.shownRingStep) {
      this.shownRingStep = ringStep;
      this.drawRing(active, ringStep / RING_STEPS, held !== null);
    }
  }

  /** Short label above the slot, e.g. when a crate pays out. */
  showToast(text: string): void {
    this.scene.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: this.toast,
      alpha: 0,
      delay: 900,
      duration: 300,
      onComplete: () => this.toast.setVisible(false),
    });
  }

  private drawRing(active: PowerUpType | null, fraction: number, held: boolean): void {
    const { cx, cy, circleD } = this.layout.HOLD_SLOT;
    const radius = circleD / 2 - 2;
    const top = -Math.PI / 2;
    const arc = (from: number, to: number): void => {
      this.ring.beginPath();
      this.ring.arc(cx, cy, radius, from, to, false);
      this.ring.strokePath();
    };
    this.ring.clear();
    if (active !== null && fraction > 0) {
      this.ring.lineStyle(8, PALETTE.ROAD, 1);
      arc(0, Phaser.Math.TAU);
      this.ring.lineStyle(8, POWER_UP_LOOK[active].color, 1);
      arc(top, top + fraction * Phaser.Math.TAU);
    } else if (held) {
      this.ring.lineStyle(5, PALETTE.UI_TEXT, 1);
      arc(0, Phaser.Math.TAU);
    } else {
      // Empty: a dashed outline.
      this.ring.lineStyle(4, PALETTE.UI_TEXT, 0.8);
      const step = Phaser.Math.TAU / DASHES;
      for (let i = 0; i < DASHES; i++) arc(i * step, (i + 0.6) * step);
    }
  }
}
