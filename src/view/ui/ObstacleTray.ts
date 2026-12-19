import Phaser from 'phaser';
import type { ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';
import { DEPTHS, PALETTE, trayIconKey, UI_KEYS } from '../keys';
import { HUD_LAYOUT, TRAY_ORDER } from './hudLayout';
import { TYPE, textStyle } from './theme';

interface TraySlot {
  type: ObstacleType;
  baseY: number;
  parts: Phaser.GameObjects.Container;
  tile: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Image;
  cooldown: Phaser.GameObjects.Rectangle;
  lock: Phaser.GameObjects.Image;
  pill: Phaser.GameObjects.Rectangle;
  cost: Phaser.GameObjects.Text;
  // Last drawn state, so objects are only touched when something changes.
  shownSelected: boolean | null;
  shownLocked: boolean | null;
  shownAffordable: boolean | null;
  shownCooldown: number;
}

/** GDD §10.2 tray: six 80 px slots, the selected one raised 10 px. Batch D icons. */
export class ObstacleTray {
  private readonly scene: Phaser.Scene;
  private readonly slots: TraySlot[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const { x0, step, y, size } = HUD_LAYOUT.TRAY;
    TRAY_ORDER.forEach((type, i) => {
      this.slots.push(this.createSlot(type, x0 + step * i + size / 2, y + size / 2));
    });
  }

  update(state: SimState, selected: ObstacleType): void {
    const { selectedRise, size } = HUD_LAYOUT.TRAY;
    for (const slot of this.slots) {
      const spec = OBSTACLES[slot.type];
      const locked = !state.unlockedObstacles.includes(slot.type);
      const isSelected = !locked && slot.type === selected;
      const affordable = state.chaos >= spec.chaosCost;
      // Cooldown overlay covers the tile from the top and drains as it recharges.
      const cooldown = locked
        ? 0
        : Math.round((state.cooldowns[slot.type] / spec.cooldownS) * 20) / 20;

      if (isSelected !== slot.shownSelected) {
        slot.shownSelected = isSelected;
        slot.parts.setY(isSelected ? slot.baseY - selectedRise : slot.baseY);
        slot.tile.setStrokeStyle(6, isSelected ? PALETTE.UI_TEXT : PALETTE.UI_PANEL);
      }
      if (locked !== slot.shownLocked) {
        slot.shownLocked = locked;
        slot.tile.setAlpha(locked ? 0.72 : 1);
        slot.icon.setVisible(!locked);
        slot.lock.setVisible(locked);
        slot.pill.setVisible(!locked);
        slot.cost.setVisible(!locked);
      }
      if (affordable !== slot.shownAffordable) {
        slot.shownAffordable = affordable;
        slot.pill.setFillStyle(affordable ? PALETTE.CHAOS : PALETTE.WARNING);
        slot.icon.setAlpha(affordable ? 1 : 0.45);
      }
      if (cooldown !== slot.shownCooldown) {
        slot.shownCooldown = cooldown;
        slot.cooldown.setVisible(cooldown > 0).setSize(size - 12, (size - 12) * cooldown);
      }
    }
  }

  shakeReject(type: ObstacleType): void {
    const slot = this.slots.find((s) => s.type === type);
    if (!slot) return;
    this.scene.tweens.killTweensOf(slot.parts);
    slot.parts.setAngle(0);
    // t_shake: 250 ms, 3 cycles, 7 degrees.
    this.scene.tweens.add({
      targets: slot.parts,
      angle: { from: -7, to: 7 },
      duration: 250 / 6,
      yoyo: true,
      repeat: 2,
      onComplete: () => slot.parts.setAngle(0),
    });
  }

  private createSlot(type: ObstacleType, cx: number, cy: number): TraySlot {
    const { size } = HUD_LAYOUT.TRAY;
    const { w: pillW, h: pillH } = HUD_LAYOUT.COST_PILL;
    const tile = this.scene.add
      .rectangle(0, 0, size, size, PALETTE.ROAD)
      .setStrokeStyle(6, PALETTE.UI_PANEL);
    // Batch D icon, 64 px art shown at 56 px so the cost pill stays clear.
    const icon = this.scene.add.image(0, -8, trayIconKey(type)).setDisplaySize(56, 56);
    const cooldown = this.scene.add
      .rectangle(0, -size / 2 + 6, size - 12, 0, PALETTE.UI_PANEL, 0.6)
      .setOrigin(0.5, 0)
      .setVisible(false);
    const lock = this.scene.add.image(0, 0, UI_KEYS.LOCK).setDisplaySize(52, 52);
    const pillY = size / 2 - pillH / 2 + 4;
    const pill = this.scene.add
      .rectangle(0, pillY, pillW, pillH, PALETTE.CHAOS)
      .setStrokeStyle(3, PALETTE.UI_PANEL);
    const cost = this.scene.add
      .text(0, pillY, `${OBSTACLES[type].chaosCost}`, textStyle(TYPE.COST))
      .setOrigin(0.5);
    const parts = this.scene.add
      .container(cx, cy, [tile, icon, cooldown, lock, pill, cost])
      .setDepth(DEPTHS.HUD);
    return {
      type,
      baseY: cy,
      parts,
      tile,
      icon,
      cooldown,
      lock,
      pill,
      cost,
      shownSelected: null,
      shownLocked: null,
      shownAffordable: null,
      shownCooldown: -1,
    };
  }
}
