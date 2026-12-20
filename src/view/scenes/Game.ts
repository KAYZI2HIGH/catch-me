import Phaser from 'phaser';
import { step, toRunSummary } from '../../core/sim';
import { ensureMissions } from '../../core/meta/applyRun';
import { prepareRun, type Equip } from '../../core/meta/runSetup';
import {
  createInitialState,
  type Command,
  type ObstacleType,
  type RunOptions,
  type SimEvent,
  type SimState,
} from '../../core/state';
import { TUNING } from '../../core/tuning';
import { LootLayer } from '../objects/LootLayer';
import { ObstacleLayer } from '../objects/ObstacleLayer';
import { RoadView } from '../objects/RoadView';
import { RunFeedback } from '../objects/RunFeedback';
import { ThiefView } from '../objects/ThiefView';
import { DEPTHS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import { resolveTap } from '../placement';
import { thiefSkin } from '../thiefPose';
import { ChaserView } from '../objects/ChaserView';
import { POWER_UP_LOOK } from '../placeholders';
import type { AppServices, ScenePayload } from '../services';
import { GameHud } from '../ui/GameHud';

export class Game extends Phaser.Scene {
  private services: AppServices | null = null;
  private resumeSimState: SimState | null = null;
  private reviveSource: 'ad' | 'key' = 'ad';
  private equip: Equip = { scoreBooster: false, safetyNet: false };
  private simState: SimState | null = null;
  private pendingCommands: Command[] = [];
  private accumulatorS = 0;
  /** True while the platform holds the game; see `hold`. */
  private held = false;
  private gameHud: GameHud | null = null;
  private road: RoadView | null = null;
  private thief: ThiefView | null = null;
  private feedback: RunFeedback | null = null;
  private obstacleLayer: ObstacleLayer | null = null;
  private lootLayer: LootLayer | null = null;
  private chaser: ChaserView | null = null;
  private netIcon: Phaser.GameObjects.Image | null = null;
  /** GDD §7.5: the tray defaults to the last used obstacle. */
  private selectedType: ObstacleType = 'barrier';
  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (
      !this.simState ||
      this.simState.status !== 'running' ||
      !this.services ||
      this.services.isPlatformPaused()
    ) {
      return;
    }

    const action = resolveTap(pointer.x, pointer.y, this.selectedType);
    if (action.kind === 'select') {
      if (this.simState.unlockedObstacles.includes(action.type)) this.selectedType = action.type;
    } else if (action.kind === 'command') {
      this.pendingCommands.push(action.command);
    }
  };

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.resumeSimState = data?.resumeSimState ?? null;
    this.reviveSource = data?.reviveSource ?? 'ad';
    this.equip = data?.equip ?? { scoreBooster: false, safetyNet: false };
    this.pendingCommands = [];
    this.accumulatorS = 0;
    this.obstacleLayer = null;
    this.gameHud = null;
    this.road = null;
    this.thief = null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width } = this.scale;
    this.simState =
      this.resumeAfterRevive() ??
      // Each run gets its own seed; the sim stays deterministic for a given seed (AGENTS §6.2).
      createInitialState(Date.now() >>> 0, this.prepare(services));
    this.resumeSimState = null;

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Game');
    services.getMusic().play('run');
    this.road = new RoadView(this);

    const deploymentPointY =
      TUNING.RUNNER_SCREEN_Y - TUNING.OBSTACLE_DEPLOY_DISTANCE_M * TUNING.PIXELS_PER_METER;
    this.add
      .rectangle(width / 2, deploymentPointY, width - 16, 8, PALETTE.RUNNER_TEAL, 0.28)
      .setStrokeStyle(2, PALETTE.RUNNER_TEAL, 0.5)
      .setDepth(DEPTHS.DROP_ZONE);

    this.lootLayer = new LootLayer(this);
    this.obstacleLayer = new ObstacleLayer(this);
    this.chaser = new ChaserView(this);
    if (!this.simState.unlockedObstacles.includes(this.selectedType)) this.selectedType = 'barrier';

    this.thief = new ThiefView(this);
    this.feedback = new RunFeedback(this, this.simState.coins);

    // Shows while a Safety Net is ready (canvas board "f. Safety Net equipped").
    this.netIcon = this.add
      .image(508, 92, UI_KEYS.SAFETY_NET)
      .setDisplaySize(36, 36)
      .setDepth(DEPTHS.HUD);

    this.gameHud = new GameHud(this, () => {
      this.scene.pause();
      this.scene.launch(SCENE_KEYS.PAUSE, { services, simState: this.simState ?? undefined });
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);
      // Animations are shared by the whole game, so they must not stay stopped.
      this.hold(false);
      this.services = null;
      this.simState = null;
      this.pendingCommands = [];
      this.gameHud = null;
      this.road = null;
      this.thief = null;
      this.feedback = null;
      this.obstacleLayer = null;
      this.lootLayer = null;
      this.chaser = null;
      this.netIcon = null;
    });
  }

  update(_time: number, deltaMs: number): void {
    const { gameHud, feedback } = this;
    if (!this.simState || !this.services || !gameHud || !feedback) return;

    this.hold(this.services.isPlatformPaused());
    if (this.held) return;

    if (feedback.frozen) {
      feedback.tick(deltaMs);
      return;
    }

    this.accumulatorS += Math.min(deltaMs / 1000, TUNING.SIM_DT * TUNING.MAX_FRAME_STEPS);
    let steps = 0;

    while (
      this.accumulatorS >= TUNING.SIM_DT &&
      steps < TUNING.MAX_FRAME_STEPS &&
      !feedback.frozen
    ) {
      const result = step(this.simState, this.pendingCommands, TUNING.SIM_DT);
      this.simState = result.state;
      this.pendingCommands = [];
      for (const event of result.events) {
        feedback.onEvent(event, this.simState);
        this.onSimEvent(event, gameHud);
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

  /** Stops or restarts everything cosmetic, so nobody runs on the spot while the sim stands still. */
  private hold(held: boolean): void {
    if (held === this.held) return;
    this.held = held;
    this.time.paused = held;
    if (held) {
      this.tweens.pauseAll();
      this.anims.pauseAll();
    } else {
      this.tweens.resumeAll();
      this.anims.resumeAll();
    }
  }

  /** Run options from upgrades, rank and equipped items; the items are used up now. */
  private prepare(services: AppServices): RunOptions {
    const prepared = prepareRun(ensureMissions(services.getSave()), this.equip);
    void services.updateSave(prepared.save);
    return prepared.options;
  }

  /** Core decides whether the revive is legal; an unchanged 'escaped' status means it was refused. */
  private resumeAfterRevive(): SimState | null {
    if (!this.resumeSimState) {
      return null;
    }
    const revived = step(
      this.resumeSimState,
      [{ kind: 'revive', source: this.reviveSource }],
      TUNING.SIM_DT,
    ).state;
    return revived.status === 'escaped' ? null : revived;
  }

  private onSimEvent(event: SimEvent, gameHud: GameHud): void {
    if (event.kind === 'placeRejected') {
      gameHud.shakeReject(this.selectedType);
    } else if (event.kind === 'crateCollected') {
      gameHud.holdSlot.showToast(
        event.powerUp === null ? `+${event.coins} coins` : `${POWER_UP_LOOK[event.powerUp].name}!`,
      );
    } else if (event.kind === 'stumble') {
      this.obstacleLayer?.noteStumble(event.type);
    } else if (event.kind === 'safetyNetUsed') {
      gameHud.holdSlot.showToast('Safety Net!');
    } else if (event.kind === 'spooked') {
      this.obstacleLayer?.lingerBark();
    } else if (event.kind === 'powerUpActivated') {
      gameHud.holdSlot.showToast(`${POWER_UP_LOOK[event.type].name} on`);
    }
  }

  private renderSnapshot(state: SimState): void {
    this.gameHud?.update(state, this.time.now, this.getTutorialPrompt(state), this.selectedType);
    this.thief?.update(
      state.runner,
      state.activePowerUp === 'radar',
      thiefSkin(state.busts),
      state.status === 'bust_hold',
    );
    this.lootLayer?.update(state, this.time.now);
    const dogBarked = this.obstacleLayer?.update(state, this.time.now) ?? false;
    this.feedback?.onFrame(state, dogBarked);
    this.chaser?.update(state);
    this.netIcon?.setVisible(state.safetyNetLevel > 0 && !state.safetyNetUsed);
    this.road?.update(state.distanceM);
    const music = this.services?.getMusic();
    music?.setHeat(state.heat);
    music?.setDucked(state.runner.stunRemainingS > 0);
  }

  private getTutorialPrompt(state: SimState): string {
    if (!state.tutorialActive) {
      return '';
    }
    if (state.status === 'bust_hold' && state.busts === 0) {
      return 'Bust! Keep it going.';
    }
    if (state.busts > 0) {
      return '';
    }
    // Once Bruno is on screen.
    if (state.gapM <= TUNING.CHASER_VISIBLE_GAP_M) {
      return 'Chef Bruno is closing in!';
    }
    if (state.clockS <= 5) {
      return 'Tap the road to drop.';
    }
    if (state.clockS <= 15) {
      return 'Block his lane!';
    }
    return '';
  }
}
