import Phaser from 'phaser';
import type { ObstacleType, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import { gapMeterY, heatPips, HUD_LAYOUT, type HeatPip } from './hudLayout';
import { HoldSlot } from './HoldSlot';
import { ObstacleTray } from './ObstacleTray';
import { TYPE, textStyle } from './theme';

/** Icon scales: the 64 px batch D icons at HUD size. */
const COIN_ICON_SCALE = 0.4;
const HEAD_ICON_SCALE = 0.55;

/** Placeholder HUD at final positions (design handoff board 23). Art arrives in batch D. */
export class GameHud {
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly multiplierChip: Phaser.GameObjects.Rectangle;
  private readonly multiplierText: Phaser.GameObjects.Text;
  private readonly coinsChip: Phaser.GameObjects.Rectangle;
  private readonly coinsIcon: Phaser.GameObjects.Image;
  private readonly coinsText: Phaser.GameObjects.Text;
  /** Gold disc behind a flame once heat passes 5 (design decision 2026-12-18). */
  private readonly heatPipArcs: Phaser.GameObjects.Arc[] = [];
  private readonly heatFlames: Phaser.GameObjects.Image[] = [];
  private readonly heatPipStates: HeatPip[] = [];
  private readonly heatNumber: Phaser.GameObjects.Text;
  private readonly countdownText: Phaser.GameObjects.Text;
  private readonly tutorialText: Phaser.GameObjects.Text;
  private readonly stumbleText: Phaser.GameObjects.Text;
  private readonly chaosFill: Phaser.GameObjects.Rectangle;
  private readonly chaosLabel: Phaser.GameObjects.Text;
  private readonly gapRunnerPip: Phaser.GameObjects.Image;
  private readonly chaserArrow: Phaser.GameObjects.Triangle;
  private readonly dangerVignette: Phaser.GameObjects.Rectangle;
  private readonly tray: ObstacleTray;
  readonly holdSlot: HoldSlot;
  // Last drawn values: text and layout are only rebuilt when these change.
  private shownScore = -1;
  private shownMultiplier = -1;
  private shownCoins = -1;
  private shownHeat = -1;
  private shownChaos = -1;
  private shownTutorial = '';

  constructor(scene: Phaser.Scene, onPause: () => void) {
    const { width, height } = scene.scale;
    const L = HUD_LAYOUT;

    // Pause: 64 px visible tile inside an 80 px touch area.
    const pauseCx = L.PAUSE.x + L.PAUSE.w / 2;
    const pauseCy = L.PAUSE.y + L.PAUSE.h / 2;
    scene.add.image(pauseCx, pauseCy, UI_KEYS.PAUSE).setDepth(DEPTHS.HUD);
    scene.add
      .zone(pauseCx, pauseCy, L.PAUSE.w, L.PAUSE.h)
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTHS.HUD + 2)
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPause);

    this.scoreText = scene.add
      .text(width / 2, L.SCORE.cy, '0', textStyle(TYPE.SCORE))
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD);
    this.multiplierChip = scene.add
      .rectangle(0, L.SCORE.cy, 52, 32, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD);
    this.multiplierText = scene.add
      .text(0, L.SCORE.cy, 'x1', textStyle(TYPE.LABEL, PALETTE.UI_PANEL_HEX))
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 1);

    const coinsRight = L.COINS.x + L.COINS.w;
    const coinsCy = L.COINS.y + L.COINS.h / 2;
    this.coinsChip = scene.add
      .rectangle(coinsRight, coinsCy, L.COINS.w, L.COINS.h, PALETTE.UI_PANEL, 0.72)
      .setOrigin(1, 0.5)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD);
    this.coinsIcon = scene.add
      .image(0, coinsCy, UI_KEYS.COIN)
      .setScale(COIN_ICON_SCALE)
      .setDepth(DEPTHS.HUD + 1);
    this.coinsText = scene.add
      .text(coinsRight - 12, coinsCy, '0', textStyle(TYPE.LABEL))
      .setOrigin(1, 0.5)
      .setDepth(DEPTHS.HUD + 1);

    const pipStep = L.HEAT.w / L.HEAT.pips;
    for (let i = 0; i < L.HEAT.pips; i += 1) {
      const x = L.HEAT.x + pipStep * (i + 0.5);
      this.heatPipArcs.push(
        scene.add.circle(x, L.HEAT.cy, L.HEAT.pipD / 2, PALETTE.VAN_YELLOW).setDepth(DEPTHS.HUD),
      );
      this.heatFlames.push(
        scene.add
          .image(x, L.HEAT.cy, UI_KEYS.HEAT)
          .setDisplaySize(L.HEAT.pipD + 6, L.HEAT.pipD + 6)
          .setDepth(DEPTHS.HUD + 1),
      );
    }
    this.heatNumber = scene.add
      .text(L.HEAT.x + L.HEAT.w + 8, L.HEAT.cy, '0', textStyle(TYPE.COST))
      .setOrigin(0, 0.5)
      .setDepth(DEPTHS.HUD);

    // Gap meter: green 0-10 m, yellow 10-20 m, red 20-30 m; chaser at the 0 m end.
    const G = L.GAP_METER;
    const meterCx = G.x + G.w / 2;
    scene.add
      .rectangle(meterCx, G.y + G.h / 2, G.w, G.h, PALETTE.UI_PANEL)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD);
    const zones: readonly [number, number, number][] = [
      [0, 10, PALETTE.GO],
      [10, 20, PALETTE.LANE_MARK],
      [20, 30, PALETTE.WARNING],
    ];
    for (const [fromM, toM, color] of zones) {
      const top = gapMeterY(toM, TUNING.ESCAPE_GAP_M);
      const bottom = gapMeterY(fromM, TUNING.ESCAPE_GAP_M);
      scene.add
        .rectangle(meterCx, (top + bottom) / 2, G.w - 10, bottom - top, color)
        .setDepth(DEPTHS.HUD + 1);
    }
    // Chef Bruno sits at the 0 m end; Pip's head marks the current gap.
    scene.add
      .image(meterCx, G.zeroY + 14, UI_KEYS.CHASER_HEAD)
      .setScale(HEAD_ICON_SCALE)
      .setDepth(DEPTHS.HUD + 2);
    this.gapRunnerPip = scene.add
      .image(meterCx, G.zeroY, UI_KEYS.THIEF_HEAD)
      .setScale(HEAD_ICON_SCALE)
      .setDepth(DEPTHS.HUD + 3);

    this.holdSlot = new HoldSlot(scene);

    // Tray backdrop starts just above a raised slot.
    const trayTop = L.TRAY.y - L.TRAY.selectedRise - 8;
    scene.add
      .rectangle(width / 2, (trayTop + height) / 2, width, height - trayTop, PALETTE.UI_PANEL, 0.94)
      .setDepth(DEPTHS.HUD - 1);
    this.tray = new ObstacleTray(scene);

    const C = L.CHAOS_BAR;
    scene.add
      .rectangle(C.x, C.y + C.h / 2, C.w, C.h, PALETTE.ROAD)
      .setOrigin(0, 0.5)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD);
    this.chaosFill = scene.add
      .rectangle(C.x + 4, C.y + C.h / 2, C.w - 8, C.h - 8, PALETTE.CHAOS)
      .setOrigin(0, 0.5)
      .setDepth(DEPTHS.HUD + 1);
    this.chaosLabel = scene.add
      .text(width / 2, C.y + C.h / 2, '', textStyle(TYPE.SMALL))
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 2);

    const A = L.CHASER_ARROW;
    this.chaserArrow = scene.add
      .triangle(
        width / 2,
        A.y + A.size / 2,
        0,
        A.size,
        A.size / 2,
        0,
        A.size,
        A.size,
        PALETTE.CHASER_RED,
      )
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD);

    this.dangerVignette = scene.add
      .rectangle(width / 2, height / 2, width, height, PALETTE.WARNING, 0)
      .setStrokeStyle(18, PALETTE.WARNING, 0.7)
      .setDepth(DEPTHS.VIGNETTE)
      .setVisible(false);

    this.countdownText = scene.add
      .text(width / 2, 320, '', textStyle(TYPE.BANNER, PALETTE.LANE_MARK_HEX))
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 5);
    // Below the 13 m drop marker at y 120 so the marker stays readable.
    this.tutorialText = scene.add
      .text(
        width / 2,
        176,
        '',
        textStyle(TYPE.BODY, PALETTE.UI_TEXT_HEX, {
          backgroundColor: PALETTE.UI_PANEL_HEX,
          padding: { x: 12, y: 8 },
        }),
      )
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 4)
      .setVisible(false);
    this.stumbleText = scene.add
      .text(
        width / 2,
        TUNING.RUNNER_SCREEN_Y - 90,
        'STUMBLE!',
        textStyle(TYPE.TITLE, PALETTE.WARNING_HEX),
      )
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 5)
      .setVisible(false);
  }

  update(state: SimState, timeMs: number, tutorialPrompt: string, selected: ObstacleType): void {
    if (state.score !== this.shownScore || state.multiplier !== this.shownMultiplier) {
      this.shownScore = state.score;
      this.shownMultiplier = state.multiplier;
      this.scoreText.setText(`${state.score}`);
      this.multiplierText.setText(`x${state.multiplier}`);
      const chipW = Math.max(52, this.multiplierText.width + 20);
      // Score and chip are centred together as one group on x 270.
      const groupW = this.scoreText.width + 10 + chipW;
      const left = this.scoreText.scene.scale.width / 2 - groupW / 2;
      this.scoreText.setX(left + this.scoreText.width / 2);
      this.multiplierChip.setSize(chipW, 32).setX(left + groupW - chipW / 2);
      this.multiplierChip.setDisplaySize(chipW, 32);
      this.multiplierText.setX(this.multiplierChip.x);
    }

    if (state.coins !== this.shownCoins) {
      this.shownCoins = state.coins;
      this.coinsText.setText(`${state.coins}`);
      const chipW = Math.max(HUD_LAYOUT.COINS.w, this.coinsText.width + 52);
      this.coinsChip.setDisplaySize(chipW, HUD_LAYOUT.COINS.h);
      this.coinsIcon.setX(this.coinsChip.x - chipW + 20);
    }

    if (state.heat !== this.shownHeat) {
      this.shownHeat = state.heat;
      heatPips(state.heat, this.heatPipStates);
      this.heatPipArcs.forEach((arc, i) => {
        const pip = this.heatPipStates[i] ?? 'off';
        arc.setVisible(pip === 'gold').setStrokeStyle(4, PALETTE.UI_PANEL, 1);
        this.heatFlames[i]?.setAlpha(pip === 'off' ? 0.4 : 1);
      });
      this.heatNumber.setText(`${state.heat}`);
    }

    if (state.status === 'countdown') {
      this.countdownText.setVisible(true).setText(Math.ceil(state.countdownRemainingS).toString());
    } else if (state.status === 'bust_hold') {
      this.countdownText.setVisible(true).setText('BUST!');
    } else {
      this.countdownText.setVisible(false);
    }

    this.gapRunnerPip.setY(gapMeterY(state.gapM, TUNING.ESCAPE_GAP_M));

    const chaserVisible = state.gapM <= TUNING.CHASER_VISIBLE_GAP_M;
    this.chaserArrow.setVisible(!chaserVisible);
    if (!chaserVisible) {
      this.chaserArrow.setX(TUNING.LANE_WIDTH_PX * state.runner.lane + TUNING.LANE_WIDTH_PX / 2);
    }

    const inDanger = state.gapM >= TUNING.DANGER_VIGNETTE_GAP_M;
    this.dangerVignette.setVisible(inDanger);
    if (inDanger) {
      this.dangerVignette.setAlpha(0.25 + 0.2 * Math.sin(timeMs * 0.012));
    }

    const chaos = Math.floor(state.chaos);
    if (chaos !== this.shownChaos) {
      this.shownChaos = chaos;
      const ratio = Phaser.Math.Clamp(state.chaos / state.chaosMax, 0, 1);
      const fullW = HUD_LAYOUT.CHAOS_BAR.w - 8;
      this.chaosFill.setDisplaySize(Math.max(2, fullW * ratio), HUD_LAYOUT.CHAOS_BAR.h - 8);
      this.chaosLabel.setText(`${chaos} / ${state.chaosMax}`);
    }

    this.tray.update(state, selected);
    this.holdSlot.update(state);

    // The bust banner owns the moment of a bust, even if he was still stunned.
    const isStumbling = state.runner.stunRemainingS > 0 && state.status !== 'bust_hold';
    if (this.stumbleText.visible !== isStumbling) {
      this.stumbleText.setVisible(isStumbling);
    }

    if (tutorialPrompt !== this.shownTutorial) {
      this.shownTutorial = tutorialPrompt;
      this.tutorialText.setText(tutorialPrompt).setVisible(tutorialPrompt.length > 0);
    }
  }

  shakeReject(type: ObstacleType): void {
    this.tray.shakeReject(type);
  }
}
