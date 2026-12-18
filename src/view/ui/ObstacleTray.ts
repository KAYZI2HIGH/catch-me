import Phaser from 'phaser';
import type { ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';
import { DEPTHS, PALETTE } from '../keys';
import { HUD_LAYOUT } from './hudLayout';
import { TYPE, textStyle } from './theme';

/** GDD §7.8 rank order. Placeholder art until batch D. */
const TRAY_ORDER: readonly ObstacleType[] = ['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'];

type SlotLook = 'selected' | 'poor' | 'locked';

interface TraySlot {
  type: ObstacleType;
  baseY: number;
  parts: Phaser.GameObjects.Container;
  tile: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Rectangle;
  lock: Phaser.GameObjects.Container;
  pill: Phaser.GameObjects.Rectangle;
  cost: Phaser.GameObjects.Text;
  look: SlotLook | null;
}

export class ObstacleTray {
  private readonly scene: Phaser.Scene;
  private readonly slots: TraySlot[] = [];
  /** Only the barrier exists in the current build; selection arrives with the other obstacles. */
  private readonly selected: ObstacleType = 'barrier';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const { x0, step, y, size, slots } = HUD_LAYOUT.TRAY;
    for (let i = 0; i < slots; i += 1) {
      const type = TRAY_ORDER[i];
      if (!type) continue;
      const cx = x0 + step * i + size / 2;
      const cy = y + size / 2;
      this.slots.push(this.createSlot(type, cx, cy));
    }
  }

  update(state: SimState): void {
    for (const slot of this.slots) {
      let look: SlotLook;
      if (!state.unlockedObstacles.includes(slot.type)) {
        look = 'locked';
      } else {
        const canPlace = state.chaos > 0 && state.cooldowns[slot.type] <= 0;
        look = canPlace && slot.type === this.selected ? 'selected' : 'poor';
      }
      if (look !== slot.look) {
        this.applyLook(slot, look);
      }
    }
  }

  shakeReject(): void {
    const slot = this.slots.find((s) => s.type === this.selected);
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
    const icon = this.scene.add
      .rectangle(0, -8, 52, 20, PALETTE.VAN_YELLOW)
      .setStrokeStyle(4, PALETTE.UI_PANEL);
    const lock = this.scene.add.container(0, -4, [
      this.scene.add.circle(0, -8, 9).setStrokeStyle(4, PALETTE.UI_TEXT),
      this.scene.add.rectangle(0, 4, 26, 20, PALETTE.UI_TEXT).setStrokeStyle(3, PALETTE.UI_PANEL),
    ]);
    const pillY = size / 2 - pillH / 2 + 4;
    const pill = this.scene.add
      .rectangle(0, pillY, pillW, pillH, PALETTE.CHAOS)
      .setStrokeStyle(3, PALETTE.UI_PANEL);
    const cost = this.scene.add
      .text(0, pillY, `${OBSTACLES[type].chaosCost}`, textStyle(TYPE.COST))
      .setOrigin(0.5);
    const parts = this.scene.add
      .container(cx, cy, [tile, icon, lock, pill, cost])
      .setDepth(DEPTHS.HUD);
    return { type, baseY: cy, parts, tile, icon, lock, pill, cost, look: null };
  }

  private applyLook(slot: TraySlot, look: SlotLook): void {
    slot.look = look;
    const { selectedRise } = HUD_LAYOUT.TRAY;
    const locked = look === 'locked';
    slot.parts.setY(look === 'selected' ? slot.baseY - selectedRise : slot.baseY);
    slot.tile.setStrokeStyle(6, look === 'selected' ? PALETTE.UI_TEXT : PALETTE.UI_PANEL);
    slot.tile.setAlpha(locked ? 0.72 : 1);
    slot.icon.setVisible(!locked && slot.type === 'barrier').setAlpha(look === 'poor' ? 0.4 : 1);
    slot.lock.setVisible(locked);
    slot.pill.setVisible(!locked).setFillStyle(look === 'poor' ? PALETTE.WARNING : PALETTE.CHAOS);
    slot.cost.setVisible(!locked);
  }
}
