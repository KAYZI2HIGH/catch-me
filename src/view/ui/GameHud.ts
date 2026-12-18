import Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { OBSTACLES, TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE } from '../keys';
import { createTextButton } from './button';

const GAP_BAR_TOP_Y = 140;
const GAP_BAR_BOTTOM_Y = 560;
const GAP_BAR_HEIGHT = GAP_BAR_BOTTOM_Y - GAP_BAR_TOP_Y;
const GAP_BAR_X = 24;
const CHAOS_BAR_WIDTH = 480;

export class GameHud {
  private readonly scene: Phaser.Scene;
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly coinsText: Phaser.GameObjects.Text;
  private readonly heatText: Phaser.GameObjects.Text;
  private readonly countdownText: Phaser.GameObjects.Text;
  private readonly tutorialText: Phaser.GameObjects.Text;
  private readonly stumbleText: Phaser.GameObjects.Text;
  private readonly chaosFill: Phaser.GameObjects.Rectangle;
  private readonly chaosLabel: Phaser.GameObjects.Text;
  private readonly gapRunnerPip: Phaser.GameObjects.Rectangle;
  private readonly chaserArrow: Phaser.GameObjects.Triangle;
  private readonly dangerVignette: Phaser.GameObjects.Rectangle;
  private readonly barrierBtnRect: Phaser.GameObjects.Rectangle;
  private readonly barrierBtnLabel: Phaser.GameObjects.Text;
  private readonly barrierBaseX = 90;

  constructor(scene: Phaser.Scene, onPause: () => void) {
    this.scene = scene;
    const width = scene.scale.width;

    createTextButton(scene, 56, 40, 88, 44, 'II', PALETTE.UI_CARD, onPause);

    this.scoreText = scene.add
      .text(width / 2, 40, '0  x1', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD);

    this.coinsText = scene.add
      .text(width - 20, 40, '0', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: PALETTE.LANE_MARK_HEX,
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTHS.HUD);

    this.heatText = scene.add
      .text(width / 2, 86, 'HEAT 0', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: PALETTE.CHASER_RED === 0xe4572e ? '#E4572E' : PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD);

    // Vertical Gap bar (0-30 m, left edge y 140-560).
    scene.add
      .rectangle(GAP_BAR_X, GAP_BAR_TOP_Y + GAP_BAR_HEIGHT / 2, 16, GAP_BAR_HEIGHT, PALETTE.UI_PANEL)
      .setStrokeStyle(2, PALETTE.UI_TEXT)
      .setDepth(DEPTHS.HUD);
    // Red zone top third (20-30 m), yellow middle (10-20 m), green bottom (0-10 m).
    scene.add
      .rectangle(GAP_BAR_X, GAP_BAR_TOP_Y + GAP_BAR_HEIGHT / 6, 12, GAP_BAR_HEIGHT / 3, PALETTE.WARNING, 0.7)
      .setDepth(DEPTHS.HUD + 1);
    scene.add
      .rectangle(GAP_BAR_X, GAP_BAR_TOP_Y + GAP_BAR_HEIGHT / 2, 12, GAP_BAR_HEIGHT / 3, PALETTE.LANE_MARK, 0.7)
      .setDepth(DEPTHS.HUD + 1);
    scene.add
      .rectangle(
        GAP_BAR_X,
        GAP_BAR_BOTTOM_Y - GAP_BAR_HEIGHT / 6,
        12,
        GAP_BAR_HEIGHT / 3,
        PALETTE.RUNNER_TEAL,
        0.7,
      )
      .setDepth(DEPTHS.HUD + 1);

    scene.add
      .rectangle(GAP_BAR_X, GAP_BAR_BOTTOM_Y, 22, 14, PALETTE.CHASER_RED)
      .setStrokeStyle(2, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD + 2);

    this.gapRunnerPip = scene.add
      .rectangle(GAP_BAR_X, GAP_BAR_BOTTOM_Y - 120, 22, 14, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(2, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.HUD + 2);

    this.chaserArrow = scene.add
      .triangle(width / 2, 760, 0, 24, 16, 0, 32, 24, PALETTE.CHASER_RED)
      .setStrokeStyle(2, PALETTE.UI_TEXT)
      .setDepth(DEPTHS.HUD);

    this.dangerVignette = scene.add
      .rectangle(width / 2, scene.scale.height / 2, width, scene.scale.height, PALETTE.WARNING, 0)
      .setStrokeStyle(18, PALETTE.WARNING, 0.7)
      .setDepth(DEPTHS.FX)
      .setVisible(false);

    // Bottom tray background & Barrier button (88x76 touch target).
    scene.add
      .rectangle(width / 2, 868, width, 184, PALETTE.UI_PANEL, 0.94)
      .setDepth(DEPTHS.HUD - 1);

    this.barrierBtnRect = scene.add
      .rectangle(this.barrierBaseX, 825, 96, 76, PALETTE.VAN_YELLOW)
      .setStrokeStyle(4, PALETTE.UI_TEXT)
      .setDepth(DEPTHS.HUD);

    this.barrierBtnLabel = scene.add
      .text(this.barrierBaseX, 825, `BARRIER\n${OBSTACLES.barrier.chaosCost}`, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.UI_PANEL_HEX,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 1);

    // Chaos meter (bottom y = 895).
    scene.add
      .rectangle(width / 2, 895, CHAOS_BAR_WIDTH, 24, PALETTE.UI_CARD)
      .setStrokeStyle(2, PALETTE.UI_TEXT)
      .setDepth(DEPTHS.HUD);

    this.chaosFill = scene.add
      .rectangle(width / 2 - CHAOS_BAR_WIDTH / 2, 895, CHAOS_BAR_WIDTH, 20, PALETTE.RUNNER_TEAL)
      .setOrigin(0, 0.5)
      .setDepth(DEPTHS.HUD + 1);

    this.chaosLabel = scene.add
      .text(width / 2, 895, 'CHAOS 100/100', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 2);

    this.countdownText = scene.add
      .text(width / 2, 320, '', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: PALETTE.LANE_MARK_HEX,
        stroke: PALETTE.UI_PANEL_HEX,
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 5);

    this.tutorialText = scene.add
      .text(width / 2, 130, '', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
        backgroundColor: PALETTE.UI_PANEL_HEX,
        padding: { x: 12, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 4)
      .setVisible(false);

    this.stumbleText = scene.add
      .text(width / 2, TUNING.RUNNER_SCREEN_Y - 60, 'STUMBLE!', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: PALETTE.WARNING_HEX,
        stroke: PALETTE.UI_PANEL_HEX,
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD + 5)
      .setVisible(false);
  }

  update(state: SimState, timeMs: number, tutorialPrompt: string): void {
    this.scoreText.setText(`${state.score}  x${state.multiplier}`);
    this.coinsText.setText(`${state.coins}c`);
    this.heatText.setText(`HEAT ${state.heat}  (${state.busts} busts)`);

    if (state.status === 'countdown') {
      this.countdownText.setVisible(true);
      this.countdownText.setText(Math.ceil(state.countdownRemainingS).toString());
    } else if (state.status === 'bust_hold') {
      this.countdownText.setVisible(true);
      this.countdownText.setText('BUST!');
    } else {
      this.countdownText.setVisible(false);
    }

    const gapRatio = Phaser.Math.Clamp(state.gapM / TUNING.ESCAPE_GAP_M, 0, 1);
    this.gapRunnerPip.setY(GAP_BAR_BOTTOM_Y - gapRatio * GAP_BAR_HEIGHT);

    const chaserVisible = state.gapM <= TUNING.CHASER_VISIBLE_GAP_M;
    this.chaserArrow.setVisible(!chaserVisible);
    if (!chaserVisible) {
      const laneX = TUNING.LANE_WIDTH_PX * state.runner.lane + TUNING.LANE_WIDTH_PX / 2;
      this.chaserArrow.setX(laneX);
    }

    const inDanger = state.gapM >= TUNING.DANGER_VIGNETTE_GAP_M;
    this.dangerVignette.setVisible(inDanger);
    if (inDanger) {
      const pulse = 0.25 + 0.2 * Math.sin(timeMs * 0.012);
      this.dangerVignette.setAlpha(pulse);
    }

    const chaosRatio = Phaser.Math.Clamp(state.chaos / state.chaosMax, 0, 1);
    this.chaosFill.setDisplaySize(Math.max(2, CHAOS_BAR_WIDTH * chaosRatio), 20);
    this.chaosLabel.setText(`CHAOS ${Math.floor(state.chaos)}/${state.chaosMax}`);

    const canPlace = state.chaos > 0 && state.cooldowns.barrier <= 0;
    this.barrierBtnRect.setAlpha(canPlace ? 1 : 0.45);
    this.barrierBtnLabel.setAlpha(canPlace ? 1 : 0.6);

    const isStumbling = state.runner.stunRemainingS > 0;
    if (this.stumbleText.visible !== isStumbling) {
      this.stumbleText.setVisible(isStumbling);
    }

    if (tutorialPrompt.length > 0) {
      this.tutorialText.setText(tutorialPrompt);
      this.tutorialText.setVisible(true);
    } else {
      this.tutorialText.setVisible(false);
    }
  }

  shakeReject(): void {
    this.scene.tweens.killTweensOf([this.barrierBtnRect, this.barrierBtnLabel]);
    this.barrierBtnRect.setX(this.barrierBaseX);
    this.barrierBtnLabel.setX(this.barrierBaseX);
    this.scene.tweens.add({
      targets: [this.barrierBtnRect, this.barrierBtnLabel],
      x: this.barrierBaseX + 8,
      duration: 45,
      yoyo: true,
      repeat: 2,
    });
  }
}
