import Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { formatNumber } from '../copy';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import type { Parts } from '../stage';
import { HEAT_PIPS, heatPips, type HeatPip, type HudLayout } from './hudLayout';
import { displayStyle, TYPE, textStyle } from './theme';

const INK = PALETTE.UI_PANEL;
const INK_HEX = PALETTE.UI_PANEL_HEX;
const FLAME_PX = 28;
const FLAME_STEP = 30;
/** Centre of the heat number, from the pill's right end. */
const HEAT_NUMBER_INSET = 30;
const OFF_ALPHA = 0.3;

/** Score, multiplier, heat meter, coins, pause button and Safety Net badge. */
export class HudTop {
  private readonly score: Phaser.GameObjects.Text;
  private readonly chip: Phaser.GameObjects.Rectangle;
  private readonly multiplier: Phaser.GameObjects.Text;
  private readonly coinsChip: Phaser.GameObjects.Rectangle;
  private readonly coinsIcon: Phaser.GameObjects.Image;
  private readonly coins: Phaser.GameObjects.Text;
  /** Gold disc behind a flame once heat passes 5 (design decision 2026-12-18). */
  private readonly discs: Phaser.GameObjects.Arc[] = [];
  private readonly flames: Phaser.GameObjects.Image[] = [];
  private readonly pips: HeatPip[] = [];
  private readonly heatNumber: Phaser.GameObjects.Text;
  private readonly net: readonly Phaser.GameObjects.Components.Visible[];
  private shownScore = -1;
  private shownMultiplier = -1;
  private shownCoins = -1;
  private shownHeat = -1;

  constructor(
    scene: Phaser.Scene,
    private readonly layout: HudLayout,
    parts: Parts,
    onPause: () => void,
  ) {
    const { PAUSE, SCORE, HEAT, COINS, NET } = layout;
    const { add } = scene;
    const px = PAUSE.x + PAUSE.w / 2;
    const py = PAUSE.y + PAUSE.h / 2;
    parts.add(add.rectangle(px, py, 64, 64, INK).setRounded(20).setDepth(DEPTHS.HUD));
    parts.add(add.image(px, py, UI_KEYS.PAUSE).setDepth(DEPTHS.HUD + 1));
    parts.add(
      add
        .zone(px, py, PAUSE.w, PAUSE.h)
        .setInteractive({ useHandCursor: true })
        .setDepth(DEPTHS.HUD + 2)
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPause),
    );

    this.score = parts.add(
      add
        .text(0, SCORE.cy, '0', textStyle(TYPE.SCORE))
        .setOrigin(0, 0.5)
        .setDepth(DEPTHS.HUD + 2),
    );
    this.chip = parts.add(
      add
        .rectangle(0, SCORE.cy, 52, 40, PALETTE.RUNNER_TEAL)
        .setRounded(14)
        .setStrokeStyle(5, INK)
        .setDepth(DEPTHS.HUD),
    );
    this.multiplier = parts.add(
      add
        .text(0, SCORE.cy, '', displayStyle(24, INK_HEX))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 2),
    );

    const heatCy = HEAT.y + HEAT.h / 2;
    parts.add(
      add
        .rectangle(HEAT.x + HEAT.w / 2, heatCy, HEAT.w, HEAT.h, INK)
        .setRounded(HEAT.h / 2)
        .setDepth(DEPTHS.HUD),
    );
    for (let i = 0; i < HEAT_PIPS; i++) {
      const x = HEAT.x + 24 + FLAME_STEP * i;
      this.discs.push(
        parts.add(add.circle(x, heatCy, 15, PALETTE.VAN_YELLOW).setDepth(DEPTHS.HUD)),
      );
      this.flames.push(
        parts.add(
          add
            .image(x, heatCy, UI_KEYS.HEAT)
            .setDisplaySize(FLAME_PX, FLAME_PX)
            .setDepth(DEPTHS.HUD + 1),
        ),
      );
    }
    this.heatNumber = parts.add(
      add
        .text(HEAT.x + HEAT.w - HEAT_NUMBER_INSET, heatCy, '0', displayStyle(24))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 2),
    );

    const coinsCy = COINS.y + COINS.h / 2;
    this.coinsChip = parts.add(
      add
        .rectangle(COINS.x + COINS.w / 2, coinsCy, COINS.w, COINS.h, INK)
        .setRounded(COINS.h / 2)
        .setDepth(DEPTHS.HUD),
    );
    this.coinsIcon = parts.add(
      add
        .image(0, coinsCy, UI_KEYS.COIN)
        .setDisplaySize(36, 36)
        .setDepth(DEPTHS.HUD + 1),
    );
    this.coins = parts.add(
      add
        .text(0, coinsCy, '', displayStyle(22))
        .setOrigin(0, 0.5)
        .setDepth(DEPTHS.HUD + 2),
    );

    this.net = [
      parts.add(
        add.rectangle(NET.cx, NET.cy, NET.size, NET.size, INK).setRounded(16).setDepth(DEPTHS.HUD),
      ),
      parts.add(
        add
          .image(NET.cx, NET.cy, UI_KEYS.SAFETY_NET)
          .setDisplaySize(40, 40)
          .setDepth(DEPTHS.HUD + 1),
      ),
    ];
  }

  update(state: SimState): void {
    if (state.score !== this.shownScore || state.multiplier !== this.shownMultiplier) {
      this.shownScore = state.score;
      this.shownMultiplier = state.multiplier;
      this.score.setText(formatNumber(state.score));
      this.multiplier.setText(`x${state.multiplier}`);
      const chipW = Math.max(52, this.multiplier.width + 22);
      // Score and chip are centred together as one group.
      const left = this.layout.SCORE.cx - (this.score.width + 4 + chipW) / 2;
      this.score.setX(left);
      const chipX = left + this.score.width + 4 + chipW / 2;
      this.chip.setSize(chipW, 40).setX(chipX);
      this.multiplier.setX(chipX);
    }
    if (state.coins !== this.shownCoins) {
      this.shownCoins = state.coins;
      this.coins.setText(formatNumber(state.coins));
      const { COINS, frame } = this.layout;
      const w = Math.max(COINS.w, this.coins.width + 64);
      // The chip grows away from the score: rightward beside the road, leftward over it.
      const left = frame.mode === 'wide' ? COINS.x : COINS.x + COINS.w - w;
      this.coinsChip.setSize(w, COINS.h).setX(left + w / 2);
      const pad = (w - 40 - this.coins.width) / 2;
      this.coinsIcon.setX(left + pad + 18);
      this.coins.setX(left + pad + 40);
    }
    if (state.heat !== this.shownHeat) {
      this.shownHeat = state.heat;
      heatPips(state.heat, this.pips);
      this.heatNumber.setText(state.heat.toString());
      this.discs.forEach((disc, i) => disc.setVisible(this.pips[i] === 'gold'));
      this.flames.forEach((flame, i) => flame.setAlpha(this.pips[i] === 'off' ? OFF_ALPHA : 1));
    }
    const netReady = state.safetyNetLevel > 0 && !state.safetyNetUsed;
    for (const item of this.net) item.setVisible(netReady);
  }
}
