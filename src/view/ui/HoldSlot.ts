import Phaser from 'phaser';
import type { PowerUpType, SimState } from '../../core/state';
import { powerUpDurationS } from '../../core/powerups';
import { DEPTHS, PALETTE, powerUpIconKey } from '../keys';
import { POWER_UP_LOOK } from '../placeholders';
import { HUD_LAYOUT } from './hudLayout';
import { TYPE, textStyle } from './theme';

const RING_STEPS = 40;

/**
 * GDD §7.11 hold slot (right edge). Shows the held power-up, or the running one with a
 * draining ring. The tap itself is routed by `resolveTap`. Batch D icons.
 */
export class HoldSlot {
  private readonly icon: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly toast: Phaser.GameObjects.Text;
  private shownHeld: PowerUpType | null | undefined = undefined;
  private shownActive: PowerUpType | null | undefined = undefined;
  private shownRingStep = -1;

  constructor(private readonly scene: Phaser.Scene) {
    const S = HUD_LAYOUT.HOLD_SLOT;
    scene.add
      .circle(S.cx, S.cy, S.circleD / 2, PALETTE.UI_PANEL, 0.72)
      .setStrokeStyle(6, PALETTE.UI_TEXT, 0.4)
      .setDepth(DEPTHS.HUD);
    this.icon = scene.add
      .image(S.cx, S.cy, powerUpIconKey('radar'))
      .setDisplaySize(S.circleD - 24, S.circleD - 24)
      .setDepth(DEPTHS.HUD + 1)
      .setVisible(false);
    this.ring = scene.add.graphics().setDepth(DEPTHS.HUD + 2);
    this.toast = scene.add
      .text(
        // Below the slot, on the strip above the tray, clear of the thief's sprite.
        S.x + S.w,
        S.y + S.h + 14,
        '',
        textStyle(TYPE.SMALL, PALETTE.UI_TEXT_HEX, {
          backgroundColor: PALETTE.UI_PANEL_HEX,
          padding: { x: 8, y: 4 },
        }),
      )
      .setOrigin(1, 0.5)
      .setDepth(DEPTHS.HUD + 3)
      .setVisible(false);
  }

  update(state: SimState): void {
    const held = state.heldPowerUp;
    const active = state.activePowerUp;
    if (held !== this.shownHeld || active !== this.shownActive) {
      this.shownHeld = held;
      this.shownActive = active;
      // A held power-up shows full strength; a running one shows dimmed under its ring.
      const shown = held ?? active;
      this.icon.setVisible(shown !== null);
      if (shown !== null) {
        this.icon
          .setTexture(powerUpIconKey(shown))
          .setDisplaySize(HUD_LAYOUT.HOLD_SLOT.circleD - 24, HUD_LAYOUT.HOLD_SLOT.circleD - 24)
          .setAlpha(held !== null ? 1 : 0.5);
      }
      this.shownRingStep = -1;
    }

    const ringStep =
      active === null
        ? 0
        : Math.ceil(
            (state.activePowerUpRemainingS /
              powerUpDurationS(active, state.powerUpLevels[active])) *
              RING_STEPS,
          );
    if (ringStep !== this.shownRingStep) {
      this.shownRingStep = ringStep;
      this.drawRing(active, ringStep / RING_STEPS);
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

  private drawRing(active: PowerUpType | null, fraction: number): void {
    this.ring.clear();
    if (active === null || fraction <= 0) return;
    const S = HUD_LAYOUT.HOLD_SLOT;
    const start = -Math.PI / 2;
    this.ring.lineStyle(8, POWER_UP_LOOK[active].color, 1);
    this.ring.beginPath();
    this.ring.arc(S.cx, S.cy, S.circleD / 2 - 4, start, start + fraction * Math.PI * 2, false);
    this.ring.strokePath();
  }
}
