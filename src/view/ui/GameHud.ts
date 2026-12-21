import type Phaser from 'phaser';
import type { ObstacleType, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import { Parts } from '../stage';
import { ChaosBar } from './ChaosBar';
import { DangerVignette } from './DangerVignette';
import { GapMeter } from './GapMeter';
import { HoldSlot } from './HoldSlot';
import { CHASER_ARROW, type HudLayout } from './hudLayout';
import { HudTop } from './HudTop';
import { ObstacleTray } from './ObstacleTray';
import { RunHints, type RejectEvent } from './RunHints';
import { displayStyle, TYPE, textStyle } from './theme';

const ROAD_CX = TUNING.LOGICAL_WIDTH_PX / 2;
/** Tutorial prompt, just above Pip (design board "Tutorial"). */
const PROMPT = { w: 460, h: 84, cy: 530 } as const;

/** In-run HUD. Built for one window shape; Game replaces it when the shape changes. */
export class GameHud {
  private readonly parts = new Parts();
  private readonly top: HudTop;
  private readonly gap: GapMeter;
  private readonly chaos: ChaosBar;
  private readonly tray: ObstacleTray;
  private readonly vignette: DangerVignette;
  private readonly countdown: Phaser.GameObjects.Text;
  private readonly promptBox: Phaser.GameObjects.Rectangle;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly stumble: Phaser.GameObjects.Text;
  private readonly chaserArrow: Phaser.GameObjects.Image;
  readonly holdSlot: HoldSlot;
  readonly hints: RunHints;
  private shownPrompt = '';

  constructor(
    scene: Phaser.Scene,
    readonly layout: HudLayout,
    onPause: () => void,
    /** Mouse and keyboard: shows the key hints. */
    computer: boolean,
  ) {
    const { parts } = this;
    const { add } = scene;
    this.top = new HudTop(scene, layout, parts, onPause);
    this.gap = new GapMeter(scene, layout, parts);
    this.chaos = new ChaosBar(scene, parts);
    this.tray = new ObstacleTray(scene, parts, computer);
    this.hints = new RunHints(scene, layout, parts, computer);
    this.holdSlot = new HoldSlot(scene, layout, parts);
    this.vignette = new DangerVignette(scene, layout.frame, parts);
    this.chaserArrow = parts.add(
      add
        .image(ROAD_CX, CHASER_ARROW.y + CHASER_ARROW.size / 2, UI_KEYS.CHASER_ARROW)
        .setDepth(DEPTHS.HUD + 1),
    );
    this.countdown = parts.add(
      add
        .text(ROAD_CX, 320, '', textStyle(TYPE.BANNER, PALETTE.LANE_MARK_HEX))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 5),
    );
    this.promptBox = parts.add(
      add
        .rectangle(ROAD_CX, PROMPT.cy, PROMPT.w - 6, PROMPT.h - 6, PALETTE.UI_TEXT)
        .setRounded(25)
        .setStrokeStyle(6, PALETTE.UI_PANEL)
        .setDepth(DEPTHS.HUD + 5)
        .setVisible(false),
    );
    this.prompt = parts.add(
      add
        .text(ROAD_CX, PROMPT.cy, '', displayStyle(28, PALETTE.UI_PANEL_HEX))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 6)
        .setVisible(false),
    );
    this.stumble = parts.add(
      add
        .text(
          ROAD_CX,
          TUNING.RUNNER_SCREEN_Y - 190,
          'STUMBLE!',
          textStyle(TYPE.TITLE, PALETTE.WARNING_HEX),
        )
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 5)
        .setVisible(false),
    );
  }

  destroy(): void {
    this.tray.stopShaking();
    this.parts.destroy();
  }

  update(state: SimState, timeMs: number, prompt: string, selected: ObstacleType): void {
    this.top.update(state);
    this.gap.update(state.gapM);
    this.chaos.update(state);
    this.tray.update(state, selected);
    this.holdSlot.update(state);
    this.hints.update(state);

    const counting = state.status === 'countdown';
    this.countdown.setVisible(counting);
    if (counting) this.countdown.setText(Math.ceil(state.countdownRemainingS).toString());

    const chaserAway = state.gapM > TUNING.CHASER_VISIBLE_GAP_M;
    this.chaserArrow.setVisible(chaserAway);
    if (chaserAway) {
      const lane = state.runner.lane;
      this.chaserArrow.setX(TUNING.LANE_WIDTH_PX * lane + TUNING.LANE_WIDTH_PX / 2);
    }
    this.vignette.update(
      state.status === 'running' && state.gapM >= TUNING.DANGER_VIGNETTE_GAP_M,
      timeMs,
    );
    // The bust banner owns the moment of a bust, even if he was still stunned.
    this.stumble.setVisible(state.runner.stunRemainingS > 0 && state.status !== 'bust_hold');

    if (prompt !== this.shownPrompt) {
      this.shownPrompt = prompt;
      this.prompt.setText(prompt).setVisible(prompt.length > 0);
      this.promptBox.setVisible(prompt.length > 0);
    }
  }

  /** A drop was refused: the slot shakes, and a ring shows what is missing. */
  reject(event: RejectEvent, type: ObstacleType): void {
    this.tray.shakeReject(type);
    this.hints.explain(event, type);
  }
}
