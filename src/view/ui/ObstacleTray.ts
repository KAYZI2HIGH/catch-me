import Phaser from 'phaser';
import type { ObstacleType, SimState } from '../../core/state';
import { OBSTACLES } from '../../core/tuning';
import { DEPTHS, PALETTE, trayIconKey, UI_KEYS } from '../keys';
import type { Parts } from '../stage';
import { TRAY, TRAY_ORDER } from './hudLayout';
import { keyCap, type KeyCap } from './keyCap';
import { bump } from './motion';
import { displayStyle } from './theme';

/** Outlines are drawn centred on an edge, so shapes are smaller than their outer size. */
const EDGE = 6;
const PILL = { w: 48, h: 30, dy: 27 } as const;
const COVER_PX = TRAY.size - EDGE * 2;

/** One piece of a slot, placed relative to the slot's centre. */
interface TrayPart {
  object:
    | Phaser.GameObjects.Rectangle
    | Phaser.GameObjects.Image
    | Phaser.GameObjects.Text
    | Phaser.GameObjects.Container;
  dx: number;
  dy: number;
}

interface TraySlot {
  type: ObstacleType;
  baseY: number;
  parts: readonly TrayPart[];
  cx: number;
  /** Current centre (raised when selected) and shake angle. */
  y: number;
  pose: { angle: number };
  tile: Phaser.GameObjects.Rectangle;
  /** Cream outline around the selected slot. */
  halo: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Image;
  /** Resting scale of the icon, for the ready hop. */
  iconScale: number;
  cooldown: Phaser.GameObjects.Rectangle;
  /** Cream line at the lower edge of the draining cover. */
  coverEdge: TrayPart;
  lock: Phaser.GameObjects.Image;
  /** Number key that selects the slot, on computers. */
  cap: KeyCap | null;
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

  constructor(
    scene: Phaser.Scene,
    private readonly owned: Parts,
    private readonly showKeys: boolean,
  ) {
    this.scene = scene;
    const { x0, step, y, size } = TRAY;
    TRAY_ORDER.forEach((type, i) => {
      this.slots.push(this.createSlot(type, i + 1, x0 + step * i + size / 2, y + size / 2));
    });
  }

  update(state: SimState, selected: ObstacleType): void {
    const { selectedRise } = TRAY;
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
        slot.y = isSelected ? slot.baseY - selectedRise : slot.baseY;
        slot.halo.setVisible(isSelected);
        this.placeParts(slot);
        this.paintTile(slot, isSelected, locked, affordable);
      }
      if (locked !== slot.shownLocked) {
        slot.shownLocked = locked;
        slot.icon.setVisible(!locked);
        slot.lock.setVisible(locked);
        slot.pill.setVisible(!locked);
        slot.cost.setVisible(!locked);
        slot.cap?.setLook(locked ? 'disabled' : 'normal');
        this.paintTile(slot, isSelected, locked, affordable);
      }
      if (affordable !== slot.shownAffordable) {
        slot.shownAffordable = affordable;
        slot.pill.setFillStyle(affordable ? PALETTE.CHAOS : PALETTE.WARNING);
        slot.icon.setAlpha(affordable ? 1 : 0.45);
        this.paintTile(slot, isSelected, locked, affordable);
      }
      if (cooldown !== slot.shownCooldown) {
        // Charged again: the icon gives a little hop.
        if (cooldown === 0 && slot.shownCooldown > 0) {
          bump(this.scene, slot.icon, 0.25, slot.iconScale);
        }
        slot.shownCooldown = cooldown;
        const h = COVER_PX * cooldown;
        slot.cooldown.setVisible(cooldown > 0).setSize(COVER_PX, h);
        slot.coverEdge.dy = -COVER_PX / 2 + h;
        slot.coverEdge.object.setVisible(cooldown > 0);
        this.placeParts(slot);
      }
    }
  }

  /** Before the pieces are destroyed: a shake still running would move them. */
  stopShaking(): void {
    for (const slot of this.slots) this.scene.tweens.killTweensOf([slot.pose, slot.icon]);
  }

  shakeReject(type: ObstacleType): void {
    const slot = this.slots.find((s) => s.type === type);
    if (!slot) return;
    this.scene.tweens.killTweensOf(slot.pose);
    // t_shake: 250 ms, 3 cycles, 7 degrees.
    this.scene.tweens.add({
      targets: slot.pose,
      angle: { from: -7, to: 7 },
      duration: 250 / 6,
      yoyo: true,
      repeat: 2,
      onUpdate: () => this.placeParts(slot),
      onComplete: () => {
        slot.pose.angle = 0;
        this.placeParts(slot);
      },
    });
  }

  /** Yellow when selected, cream when ready, road blue when too dear, ink when locked. */
  private paintTile(slot: TraySlot, selected: boolean, locked: boolean, affordable: boolean): void {
    const ready = affordable ? PALETTE.UI_TEXT : PALETTE.ROAD;
    const open = selected && affordable ? PALETTE.VAN_YELLOW : ready;
    slot.tile.setFillStyle(locked ? PALETTE.UI_PANEL : open);
  }

  /** Positions every piece around the slot's centre, turned by the shake angle. */
  private placeParts(slot: TraySlot): void {
    const { angle } = slot.pose;
    const turn = Phaser.Math.DegToRad(angle);
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    for (const { object, dx, dy } of slot.parts) {
      object
        .setPosition(slot.cx + dx * cos - dy * sin, slot.y + dx * sin + dy * cos)
        .setAngle(angle);
    }
  }

  private createSlot(type: ObstacleType, number: number, cx: number, cy: number): TraySlot {
    const { add } = this.scene;
    const { size } = TRAY;
    const halo = add.rectangle(0, 0, size + 4, size + 4).setRounded(22);
    halo.setStrokeStyle(4, PALETTE.UI_TEXT).setVisible(false);
    const tile = add
      .rectangle(0, 0, size - EDGE, size - EDGE, PALETTE.UI_TEXT)
      .setRounded(17)
      .setStrokeStyle(EDGE, PALETTE.UI_PANEL);
    const icon = add.image(0, -7, trayIconKey(type)).setDisplaySize(54, 54);
    const cooldown = add
      .rectangle(0, -COVER_PX / 2, COVER_PX, 0, PALETTE.UI_PANEL, 0.72)
      .setOrigin(0.5, 0)
      .setVisible(false);
    const edge = add.rectangle(0, 0, COVER_PX, 4, PALETTE.UI_TEXT).setVisible(false);
    const lock = add.image(0, 0, UI_KEYS.LOCK).setDisplaySize(38, 38);
    const pill = add
      .rectangle(0, PILL.dy, PILL.w - 4, PILL.h - 4, PALETTE.CHAOS)
      .setRounded(13)
      .setStrokeStyle(4, PALETTE.UI_PANEL);
    const cost = add
      .text(0, PILL.dy, `${OBSTACLES[type].chaosCost}`, displayStyle(20, PALETTE.UI_PANEL_HEX))
      .setOrigin(0.5);
    // Layered by kind across all slots (shapes, icons, shapes, text) so the GPU batches them.
    halo.setDepth(DEPTHS.HUD);
    tile.setDepth(DEPTHS.HUD);
    icon.setDepth(DEPTHS.HUD + 1);
    lock.setDepth(DEPTHS.HUD + 1);
    cooldown.setDepth(DEPTHS.HUD + 2);
    edge.setDepth(DEPTHS.HUD + 2);
    pill.setDepth(DEPTHS.HUD + 3);
    cost.setDepth(DEPTHS.HUD + 4);
    const parts: TrayPart[] = [halo, tile, icon, lock, cooldown, edge, pill, cost].map(
      (object) => ({
        object: this.owned.add(object),
        dx: object.x,
        dy: object.y,
      }),
    );
    let cap: KeyCap | null = null;
    if (this.showKeys) {
      cap = keyCap(this.scene, -39, 26, `${number}`, 'normal', { w: 26, h: 32 });
      cap.root.setDepth(DEPTHS.HUD + 5);
      parts.push({ object: this.owned.add(cap.root), dx: cap.root.x, dy: cap.root.y });
    }
    const coverEdge = parts[5];
    if (!coverEdge) throw new Error('Tray slot parts changed order');
    return {
      type,
      baseY: cy,
      cx,
      y: cy,
      pose: { angle: 0 },
      parts,
      halo,
      tile,
      icon,
      cooldown,
      coverEdge,
      lock,
      cap,
      pill,
      cost,
      shownSelected: null,
      shownLocked: null,
      shownAffordable: null,
      shownCooldown: -1,
      iconScale: icon.scaleX,
    };
  }
}
