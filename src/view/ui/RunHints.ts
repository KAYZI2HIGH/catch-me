import type Phaser from 'phaser';
import type { Lane, ObstacleType, SimEvent, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ASSET_KEYS, DEPTHS, PALETTE } from '../keys';
import type { Parts } from '../stage';
import { CHAOS_BAR, TRAY, TRAY_ORDER, type HudLayout } from './hudLayout';
import { keyCap, type KeyCap } from './keyCap';

const LANE_LETTERS = ['A', 'S', 'D'] as const;
const LANE_KEY_Y = 90;
const LAND_Y = 120;
const BAND_H = 360;
const BAND_ALPHA = 0.16;
const PRESSED_MS = 120;
const REFUSED_MS = 200;
const PULSE_MS = 100;

/** How the lane keys look: strong in the tutorial, quiet after it, gone once learnt. */
export type LaneKeyLook = 'normal' | 'quiet' | 'hidden';

export type RejectEvent = Extract<SimEvent, { kind: 'placeRejected' }>;

/**
 * What a computer player sees beyond the touch HUD (GDD §10.6): the lane under the mouse and the
 * key hints. Also shows every player why a drop was refused. Nothing here is a button.
 */
export class RunHints {
  private readonly band: Phaser.GameObjects.Rectangle;
  private readonly ring: Phaser.GameObjects.Image;
  private readonly laneKeys: KeyCap[] = [];
  private readonly space: KeyCap | null = null;
  private readonly reason: Phaser.GameObjects.Rectangle;
  private readonly price: Phaser.GameObjects.Rectangle;
  private hover: Lane | null = null;
  private flash: { lane: Lane; refused: boolean; untilMs: number } | null = null;
  private laneLook: LaneKeyLook = 'quiet';

  constructor(
    private readonly scene: Phaser.Scene,
    layout: HudLayout,
    parts: Parts,
    computer: boolean,
  ) {
    const { add } = scene;
    const outline = (): Phaser.GameObjects.Rectangle =>
      parts.add(
        add
          .rectangle(0, 0, 10, 10)
          .setStrokeStyle(4, PALETTE.LANE_MARK)
          .setDepth(DEPTHS.HUD + 6)
          .setAlpha(0),
      );
    this.reason = outline();
    this.price = outline();
    this.band = parts.add(
      add
        .rectangle(0, LAND_Y + BAND_H / 2, TUNING.LANE_WIDTH_PX - 8, BAND_H, PALETTE.LANE_MARK)
        .setRounded(12)
        .setDepth(DEPTHS.DROP_ZONE)
        .setVisible(false),
    );
    this.ring = parts.add(
      add
        .image(0, LAND_Y, ASSET_KEYS.FX_DROP_SHADOW)
        .setDepth(DEPTHS.DROP_ZONE + 1)
        .setVisible(false),
    );
    if (!computer) return;
    LANE_LETTERS.forEach((letter, lane) => {
      const cap = keyCap(scene, this.laneX(lane as Lane), LANE_KEY_Y, letter, 'quiet');
      // In the street, so a landed van covers its key and not the other way round.
      parts.add(cap.root.setDepth(DEPTHS.DROP_ZONE + 1));
      this.laneKeys.push(cap);
    });
    const { PAUSE, HOLD_SLOT } = layout;
    const wide = layout.frame.mode === 'wide';
    // Outside the pause button; inside it when a narrow window leaves no pavement there.
    const pauseX = wide ? PAUSE.x - 28 : PAUSE.x + 92;
    parts.add(keyCap(scene, pauseX, PAUSE.y + 40, 'P').root.setDepth(DEPTHS.HUD + 2));
    const spaceY = HOLD_SLOT.cy + (wide ? 76 : -72);
    const size = { w: 84, h: 40 };
    this.space = keyCap(scene, HOLD_SLOT.cx, spaceY, 'Space', 'normal', size);
    parts.add(this.space.root.setDepth(DEPTHS.HUD + 3));
  }

  setHover(lane: Lane | null): void {
    this.hover = lane;
  }

  setLaneKeys(look: LaneKeyLook): void {
    this.laneLook = look;
  }

  /** A lane key was pressed; the sim has said whether the drop was taken. */
  laneKey(lane: Lane, refused: boolean): void {
    const untilMs = this.scene.time.now + (refused ? REFUSED_MS : PRESSED_MS);
    this.flash = { lane, refused, untilMs };
  }

  /** Points at what is missing: the chaos bar and the price, or the recharging slot. */
  explain(event: RejectEvent, type: ObstacleType): void {
    const x = TRAY.x0 + TRAY.step * TRAY_ORDER.indexOf(type) + TRAY.size / 2;
    const y = TRAY.y - TRAY.selectedRise + TRAY.size / 2;
    if (event.reason === 'chaos') {
      const bar = CHAOS_BAR;
      this.pulse(this.reason, bar.x + bar.w / 2, bar.y + bar.h / 2, bar.w + 6, bar.h + 6, 20);
      this.pulse(this.price, x, y + 27, 56, 38, 19);
    } else if (event.reason === 'cooldown') {
      this.pulse(this.reason, x, y, TRAY.size + 12, TRAY.size + 12, 26);
    }
  }

  update(state: SimState): void {
    const playing = state.status === 'running';
    const now = this.scene.time.now;
    if (this.flash && (now >= this.flash.untilMs || !playing)) this.flash = null;
    const { flash } = this;
    const lane = flash?.lane ?? (playing ? this.hover : null);
    this.band.setVisible(lane !== null);
    this.ring.setVisible(flash === null && lane !== null);
    if (lane !== null) {
      const color = flash?.refused ? PALETTE.UI_TEXT : PALETTE.LANE_MARK;
      this.band.setX(this.laneX(lane)).setFillStyle(color, BAND_ALPHA);
      this.ring.setX(this.laneX(lane));
    }
    const rest = this.laneLook === 'normal' ? 'normal' : 'quiet';
    for (let i = 0; i < this.laneKeys.length; i++) {
      const cap = this.laneKeys[i];
      if (!cap) continue;
      cap.root.setVisible(this.laneLook !== 'hidden');
      cap.setLook(flash?.lane !== i ? rest : flash.refused ? 'disabled' : 'pressed');
    }
    this.space?.root.setVisible(state.heldPowerUp !== null && state.activePowerUp === null);
  }

  private laneX(lane: Lane): number {
    return TUNING.LANE_WIDTH_PX * (lane + 0.5);
  }

  private pulse(
    ring: Phaser.GameObjects.Rectangle,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
  ): void {
    this.scene.tweens.killTweensOf(ring);
    ring.setPosition(x, y).setSize(w, h).setRounded(radius).setAlpha(0);
    this.scene.tweens.add({
      targets: ring,
      alpha: 1,
      duration: PULSE_MS,
      yoyo: true,
      repeat: 1,
      onComplete: () => ring.setAlpha(0),
    });
  }
}
