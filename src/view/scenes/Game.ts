import Phaser from 'phaser';
import { step, toRunSummary } from '../../core/sim';
import { ensureMissions } from '../../core/meta/applyRun';
import { prepareRun, type Equip } from '../../core/meta/runSetup';
import {
  createInitialState,
  type RunOptions,
  type SimEvent,
  type SimState,
} from '../../core/state';
import { TUNING } from '../../core/tuning';
import { LootLayer } from '../objects/LootLayer';
import { ObstacleLayer } from '../objects/ObstacleLayer';
import { RunFeedback } from '../objects/RunFeedback';
import { ScooterPassages } from '../objects/ScooterPassages';
import { StreetView } from '../objects/StreetView';
import { ThiefView } from '../objects/ThiefView';
import { RunControls } from '../input/RunControls';
import { DEPTHS, PALETTE, SCENE_KEYS } from '../keys';
import { thiefSkin } from '../thiefPose';
import { ChaserView } from '../objects/ChaserView';
import { POWER_UP_LOOK } from '../placeholders';
import type { AppServices, ScenePayload } from '../services';
import { frameScene, onReframe } from '../stage';
import { GameHud } from '../ui/GameHud';
import { hudLayout } from '../ui/hudLayout';
import { tutorialPrompt, tutorialStep } from '../tutorial';

export class Game extends Phaser.Scene {
  private services: AppServices | null = null;
  private resumeSimState: SimState | null = null;
  private reviveSource: 'ad' | 'key' = 'ad';
  private equip: Equip = { scoreBooster: false, safetyNet: false };
  private simState: SimState | null = null;
  private accumulatorS = 0;
  /** True while the platform holds the game; see `hold`. */
  private held = false;
  private gameHud: GameHud | null = null;
  private street: StreetView | null = null;
  private passages: ScooterPassages | null = null;
  private thief: ThiefView | null = null;
  private feedback: RunFeedback | null = null;
  private obstacleLayer: ObstacleLayer | null = null;
  private lootLayer: LootLayer | null = null;
  private chaser: ChaserView | null = null;
  private readonly controls = new RunControls(this);

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.resumeSimState = data?.resumeSimState ?? null;
    this.reviveSource = data?.reviveSource ?? 'ad';
    this.equip = data?.equip ?? { scoreBooster: false, safetyNet: false };
    this.accumulatorS = 0;
    this.obstacleLayer = null;
    this.gameHud = null;
    this.street = null;
    this.thief = null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const revived = this.resumeAfterRevive();
    // Each run gets its own seed; the sim stays deterministic for a given seed (AGENTS §6.2).
    this.simState = revived ?? createInitialState(Date.now() >>> 0, this.prepare(services));
    this.resumeSimState = null;
    const { telemetry } = services;
    if (!revived)
      telemetry.runStarted(services.getSessionRunCount() + 1, this.simState.tutorialActive);
    const lostFocus = (): void => telemetry.interrupt();
    this.game.events.on(Phaser.Core.Events.HIDDEN, lostFocus);

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Game');
    services.getMusic().play('run');

    const deploymentPointY =
      TUNING.RUNNER_SCREEN_Y - TUNING.OBSTACLE_DEPLOY_DISTANCE_M * TUNING.PIXELS_PER_METER;
    this.add
      .rectangle(
        TUNING.LOGICAL_WIDTH_PX / 2,
        deploymentPointY,
        TUNING.LOGICAL_WIDTH_PX - 16,
        8,
        PALETTE.RUNNER_TEAL,
        0.28,
      )
      .setStrokeStyle(2, PALETTE.RUNNER_TEAL, 0.5)
      .setDepth(DEPTHS.DROP_ZONE);

    this.lootLayer = new LootLayer(this);
    this.obstacleLayer = new ObstacleLayer(this);
    this.passages = new ScooterPassages(this);
    this.chaser = new ChaserView(this);
    const { controls } = this;
    if (!this.simState.unlockedObstacles.includes(controls.selected)) controls.selected = 'barrier';

    this.thief = new ThiefView(this);
    this.feedback = new RunFeedback(this, this.simState.coins);

    this.fitWindow();
    onReframe(this, () => this.fitWindow());

    controls.attach({
      services,
      state: () => this.simState,
      hud: () => this.gameHud,
      pause: () => this.openPause(),
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, lostFocus);
      telemetry.interrupt();
      controls.detach();
      // Animations are shared by the whole game, so they must not stay stopped.
      this.hold(false);
      this.services = null;
      this.simState = null;
      this.gameHud = null;
      this.street = null;
      this.passages = null;
      this.thief = null;
      this.feedback = null;
      this.obstacleLayer = null;
      this.lootLayer = null;
      this.chaser = null;
    });
  }

  /** Builds what depends on the window's shape: the street beside the road and the HUD. */
  private fitWindow(): void {
    const layout = hudLayout(frameScene(this));
    this.street?.destroy();
    this.street = new StreetView(this, layout.frame);
    this.gameHud?.destroy();
    const computer = this.services?.adapter.deviceType === 'desktop';
    this.gameHud = new GameHud(this, layout, () => this.openPause(), computer);
    this.feedback?.setLayout(layout);
    if (this.simState) this.renderSnapshot(this.simState);
  }

  private openPause(): void {
    const { services, simState } = this;
    if (!services) return;
    services.telemetry.interrupt();
    this.scene.pause();
    this.scene.launch(SCENE_KEYS.PAUSE, { services, simState: simState ?? undefined });
  }

  update(_time: number, deltaMs: number): void {
    const { gameHud, feedback } = this;
    if (!this.simState || !this.services || !gameHud || !feedback) return;

    this.hold(this.services.isPlatformPaused());
    if (this.held) return;
    this.services.telemetry.frame(deltaMs);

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
      const result = step(this.simState, this.controls.take(), TUNING.SIM_DT);
      this.simState = result.state;
      for (const event of result.events) {
        feedback.onEvent(event, this.simState);
        this.onSimEvent(event, gameHud);
      }
      this.controls.afterStep(result.events);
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
    if (held) this.services?.telemetry.interrupt();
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
      gameHud.reject(event, this.controls.selected);
    } else if (event.kind === 'crateCollected') {
      gameHud.holdSlot.showToast(
        event.powerUp === null ? `+${event.coins} coins` : `${POWER_UP_LOOK[event.powerUp].name}!`,
      );
    } else if (event.kind === 'stumble') {
      this.obstacleLayer?.noteStumble(event.type);
    } else if (event.kind === 'busted') {
      if (this.simState?.busts === 1) this.services?.telemetry.firstBust(this.simState);
    } else if (event.kind === 'safetyNetUsed') {
      gameHud.holdSlot.showToast('Safety Net!');
    } else if (event.kind === 'spooked') {
      this.obstacleLayer?.lingerBark();
    } else if (event.kind === 'powerUpActivated') {
      gameHud.holdSlot.showToast(`${POWER_UP_LOOK[event.type].name} on`);
    }
  }

  private renderSnapshot(state: SimState): void {
    const frame = this.gameHud?.layout.frame;
    if (!frame) return;
    const { controls } = this;
    // Lets the smoke tests wait for the countdown to end, whatever the machine's frame rate.
    if (this.game.canvas.dataset.run !== state.status) this.game.canvas.dataset.run = state.status;
    this.gameHud?.hints.setLaneKeys(controls.laneKeyLook(state.tutorialActive));
    const step = tutorialStep(state);
    const prompt = tutorialPrompt(step, controls.dropPrompt());
    this.gameHud?.update(state, this.time.now, step, prompt, controls.selected);
    this.thief?.update(
      state.runner,
      state.activePowerUp === 'radar',
      thiefSkin(state.busts),
      state.status === 'bust_hold',
    );
    this.lootLayer?.update(state, this.time.now, frame.top < 0);
    const dogBarked = this.obstacleLayer?.update(state, this.time.now) ?? false;
    this.feedback?.onFrame(state, dogBarked);
    this.passages?.update(state, this.time.now, frame);
    this.chaser?.update(state, this.time.now, frame.bottom);
    this.street?.update(state.distanceM);
    const music = this.services?.getMusic();
    music?.setHeat(state.heat);
    music?.setDucked(state.runner.stunRemainingS > 0);
  }
}
