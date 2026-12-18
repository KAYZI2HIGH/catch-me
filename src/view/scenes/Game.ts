import Phaser from 'phaser';
import { step, toRunSummary } from '../../core/sim';
import { createInitialState, type Command, type SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { ObjectPool } from '../objects/ObjectPool';
import { DEPTHS, PALETTE, SCENE_KEYS } from '../keys';
import { createPlacementCommand } from '../placement';
import type { AppServices, ScenePayload } from '../services';
import { GameHud } from '../ui/GameHud';

export class Game extends Phaser.Scene {
  private static readonly BARRIER_POOL_SIZE = 32;

  private services: AppServices | null = null;
  private resumeSimState: SimState | null = null;
  private simState: SimState | null = null;
  private pendingCommands: Command[] = [];
  private accumulatorS = 0;
  private gameHud: GameHud | null = null;
  private runnerBox: Phaser.GameObjects.Rectangle | null = null;
  private runnerStumbling = false;
  private barrierPool: ObjectPool<Phaser.GameObjects.Rectangle> | null = null;
  private readonly resetBarrierView = (barrier: Phaser.GameObjects.Rectangle): void => {
    barrier.setVisible(false).setAlpha(1).setScale(1);
  };
  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (
      !this.simState ||
      this.simState.status !== 'running' ||
      !this.services ||
      this.services.isPlatformPaused()
    ) {
      return;
    }

    const command = createPlacementCommand(pointer.x, pointer.y, this.simState.runner.lane);
    if (command) {
      this.pendingCommands.push(command);
    }
  };

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.resumeSimState = data?.resumeSimState ?? null;
    this.pendingCommands = [];
    this.accumulatorS = 0;
    this.barrierPool = null;
    this.gameHud = null;
    this.runnerBox = null;
    this.runnerStumbling = false;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const save = services.getSave();
    this.simState =
      this.resumeAfterAdRevive() ??
      createInitialState(1 + save.lifetimeBusts, {
        multiplier: save.multiplier,
        unlockedObstacles: ['barrier'],
        tutorialActive: !save.tutorialComplete,
      });
    this.resumeSimState = null;

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Game');
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.ROAD).setDepth(DEPTHS.ROAD);

    this.add
      .rectangle(TUNING.LANE_WIDTH_PX, height / 2, 4, height, PALETTE.LANE_MARK)
      .setDepth(DEPTHS.ROAD + 1);
    this.add
      .rectangle(TUNING.LANE_WIDTH_PX * 2, height / 2, 4, height, PALETTE.LANE_MARK)
      .setDepth(DEPTHS.ROAD + 1);

    const deploymentPointY =
      TUNING.RUNNER_SCREEN_Y - TUNING.OBSTACLE_DEPLOY_DISTANCE_M * TUNING.PIXELS_PER_METER;
    this.add
      .rectangle(width / 2, deploymentPointY, width - 16, 8, PALETTE.RUNNER_TEAL, 0.28)
      .setStrokeStyle(2, PALETTE.RUNNER_TEAL, 0.5)
      .setDepth(DEPTHS.DROP_ZONE);

    this.barrierPool = new ObjectPool(
      Game.BARRIER_POOL_SIZE,
      () =>
        this.add
          .rectangle(0, 0, 120, 44, PALETTE.VAN_YELLOW)
          .setStrokeStyle(3, PALETTE.UI_PANEL)
          .setDepth(DEPTHS.OBSTACLES),
      this.resetBarrierView,
    );

    this.runnerBox = this.add
      .rectangle(width / 2, TUNING.RUNNER_SCREEN_Y, 48, 48, PALETTE.RUNNER_TEAL)
      .setStrokeStyle(4, PALETTE.UI_PANEL)
      .setDepth(DEPTHS.CHARACTERS);

    this.gameHud = new GameHud(this, () => {
      this.scene.pause();
      this.scene.launch(SCENE_KEYS.PAUSE, { services });
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);
      this.services = null;
      this.simState = null;
      this.pendingCommands = [];
      this.gameHud = null;
      this.runnerBox = null;
      this.barrierPool = null;
    });
  }

  update(_time: number, deltaMs: number): void {
    const gameHud = this.gameHud;
    if (!this.simState || !this.services || !gameHud || this.services.isPlatformPaused()) {
      return;
    }

    this.accumulatorS += Math.min(deltaMs / 1000, TUNING.SIM_DT * TUNING.MAX_FRAME_STEPS);
    let steps = 0;

    while (this.accumulatorS >= TUNING.SIM_DT && steps < TUNING.MAX_FRAME_STEPS) {
      const result = step(this.simState, this.pendingCommands, TUNING.SIM_DT);
      this.simState = result.state;
      this.pendingCommands = [];
      for (const event of result.events) {
        if (event.kind === 'placeRejected') {
          gameHud.shakeReject();
          break;
        }
      }
      this.accumulatorS -= TUNING.SIM_DT;
      steps += 1;

      if (this.simState.status === 'escaped') {
        this.scene.start(SCENE_KEYS.GAME_OVER, {
          services: this.services,
          lastRun: toRunSummary(this.simState),
          simState: this.simState,
        });
        return;
      }
    }

    this.renderSnapshot(this.simState);
  }

  /** Core decides whether the revive is legal; an unchanged 'escaped' status means it was refused. */
  private resumeAfterAdRevive(): SimState | null {
    if (!this.resumeSimState) {
      return null;
    }
    const revived = step(
      this.resumeSimState,
      [{ kind: 'revive', source: 'ad' }],
      TUNING.SIM_DT,
    ).state;
    return revived.status === 'escaped' ? null : revived;
  }

  private renderSnapshot(state: SimState): void {
    this.gameHud?.update(state, this.time.now, this.getTutorialPrompt(state));
    if (this.runnerBox) {
      const laneCenterX = TUNING.LANE_WIDTH_PX * state.runner.lane + TUNING.LANE_WIDTH_PX / 2;
      const isStumbling = state.runner.stunRemainingS > 0;
      if (this.runnerStumbling !== isStumbling) {
        this.runnerBox.setFillStyle(isStumbling ? PALETTE.CHASER_RED : PALETTE.RUNNER_TEAL);
        this.runnerStumbling = isStumbling;
      }
      this.runnerBox.setX(laneCenterX);
    }

    const pool = this.barrierPool;
    if (!pool) {
      return;
    }
    pool.releaseAll(this.resetBarrierView);
    for (const obstacle of state.obstacles) {
      if (obstacle.type !== 'barrier') {
        continue;
      }
      const barrier = pool.acquire();
      if (!barrier) {
        throw new Error('Barrier render pool exhausted');
      }
      const laneCenterX = TUNING.LANE_WIDTH_PX * obstacle.lane + TUNING.LANE_WIDTH_PX / 2;
      const distanceAheadM = obstacle.distanceM - state.distanceM;
      const dropProgress = obstacle.landed
        ? 1
        : 1 - obstacle.dropRemainingS / TUNING.DROP_ANIMATION_S;
      const scale = Math.max(0.15, Math.min(1, dropProgress));

      barrier
        .setPosition(laneCenterX, TUNING.RUNNER_SCREEN_Y - distanceAheadM * TUNING.PIXELS_PER_METER)
        .setScale(scale)
        .setAlpha(obstacle.landed ? 1 : 0.55 + 0.45 * scale)
        .setVisible(true);
    }
  }

  private getTutorialPrompt(state: SimState): string {
    if (!state.tutorialActive) {
      return '';
    }
    if (state.status === 'bust_hold') {
      return 'Bust! Keep it going.';
    }
    if (state.busts > 0) {
      return '';
    }
    if (state.gapM >= TUNING.DANGER_VIGNETTE_GAP_M) {
      return 'Chef Bruno is closing in!';
    }
    if (state.clockS <= 5) {
      return 'Tap the road to drop a barrier.';
    }
    if (state.clockS <= 15) {
      return 'Block his lane!';
    }
    return '';
  }
}
