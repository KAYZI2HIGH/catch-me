import Phaser from 'phaser';
import { step, toRunSummary } from '../../core/sim';
import { createInitialState, type Command, type SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE, SCENE_KEYS } from '../keys';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class Game extends Phaser.Scene {
  private services: AppServices | null = null;
  private simState: SimState | null = null;
  private pendingCommands: Command[] = [];
  private accumulatorS = 0;
  private scoreText: Phaser.GameObjects.Text | null = null;
  private statusText: Phaser.GameObjects.Text | null = null;
  private runnerBox: Phaser.GameObjects.Rectangle | null = null;

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.pendingCommands = [];
    this.accumulatorS = 0;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const save = services.getSave();
    this.simState = createInitialState(1 + save.lifetimeBusts, {
      multiplier: save.multiplier,
      unlockedObstacles: save.seenObstacles,
    });

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.ROAD).setDepth(DEPTHS.ROAD);

    // Lane dividers for the 3-lane 180 px road.
    this.add
      .rectangle(TUNING.LANE_WIDTH_PX, height / 2, 4, height, PALETTE.LANE_MARK)
      .setDepth(DEPTHS.ROAD + 1);
    this.add
      .rectangle(TUNING.LANE_WIDTH_PX * 2, height / 2, 4, height, PALETTE.LANE_MARK)
      .setDepth(DEPTHS.ROAD + 1);

    // Drop zone preview band (4m to 13m ahead -> y = 120 to 480).
    const dropTop = TUNING.RUNNER_SCREEN_Y - TUNING.DROP_ZONE_MAX_M * TUNING.PIXELS_PER_METER;
    const dropBottom = TUNING.RUNNER_SCREEN_Y - TUNING.DROP_ZONE_MIN_M * TUNING.PIXELS_PER_METER;
    this.add
      .rectangle(
        width / 2,
        (dropTop + dropBottom) / 2,
        width - 16,
        dropBottom - dropTop,
        PALETTE.RUNNER_TEAL,
        0.12,
      )
      .setStrokeStyle(2, PALETTE.RUNNER_TEAL, 0.5)
      .setDepth(DEPTHS.DROP_ZONE);

    this.runnerBox = this.add
      .rectangle(width / 2, TUNING.RUNNER_SCREEN_Y, 48, 48, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.CHARACTERS);

    this.scoreText = this.add
      .text(width / 2, 40, '0', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD);

    this.statusText = this.add
      .text(width / 2, 90, 'READY...', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '18px',
        color: PALETTE.LANE_MARK_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.HUD);

    createTextButton(this, 70, 44, 112, 46, 'PAUSE', PALETTE.UI_CARD, () => {
      this.scene.pause();
      this.scene.launch(SCENE_KEYS.PAUSE, { services });
    });

    createTextButton(this, width - 90, 700, 150, 54, 'END RUN', PALETTE.CHASER_RED, () => {
      const current = this.simState;
      if (!current) return;
      this.scene.start(SCENE_KEYS.GAME_OVER, {
        services,
        lastRun: toRunSummary(current),
      });
    });

    // Bottom tray shell (y = 800..870).
    this.add.rectangle(width / 2, 855, width, 160, PALETTE.UI_PANEL, 0.92).setDepth(DEPTHS.HUD - 1);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
      this.simState = null;
      this.pendingCommands = [];
      this.scoreText = null;
      this.statusText = null;
      this.runnerBox = null;
    });
  }

  update(_time: number, deltaMs: number): void {
    if (!this.simState || !this.services || this.services.isPlatformPaused()) {
      return;
    }

    this.accumulatorS += Math.min(deltaMs / 1000, TUNING.SIM_DT * TUNING.MAX_FRAME_STEPS);
    let steps = 0;

    while (this.accumulatorS >= TUNING.SIM_DT && steps < TUNING.MAX_FRAME_STEPS) {
      const result = step(this.simState, this.pendingCommands, TUNING.SIM_DT);
      this.simState = result.state;
      this.pendingCommands = [];
      this.accumulatorS -= TUNING.SIM_DT;
      steps += 1;

      if (this.simState.status === 'escaped') {
        this.scene.start(SCENE_KEYS.GAME_OVER, {
          services: this.services,
          lastRun: toRunSummary(this.simState),
        });
        return;
      }
    }

    this.renderSnapshot(this.simState);
  }

  private renderSnapshot(state: SimState): void {
    if (this.scoreText) {
      this.scoreText.setText(`${state.score}  (x${state.multiplier})`);
    }
    if (this.statusText) {
      const label =
        state.status === 'countdown'
          ? `GO IN ${state.countdownRemainingS.toFixed(1)}s`
          : `GAP ${state.gapM.toFixed(1)}m  |  HEAT ${state.heat}`;
      this.statusText.setText(label);
    }
    if (this.runnerBox) {
      const laneCenterX = TUNING.LANE_WIDTH_PX * state.runner.lane + TUNING.LANE_WIDTH_PX / 2;
      this.runnerBox.setX(laneCenterX);
    }
  }
}
