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
import { ObstacleLayer } from '../objects/ObstacleLayer';
import { ThiefView } from '../objects/ThiefView';
import { HEARTBEAT_INTERVAL_S, sfxForEvent } from '../audio';
import { ASSET_KEYS, DEPTHS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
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
  private gameHud: GameHud | null = null;
  private road: Phaser.GameObjects.TileSprite | null = null;
  private thief: ThiefView | null = null;
  private obstacleLayer: ObstacleLayer | null = null;
  private chaser: ChaserView | null = null;
  private netIcon: Phaser.GameObjects.Image | null = null;
  /** GDD §7.5: the tray defaults to the last used obstacle. */
  private selectedType: ObstacleType = 'barrier';
  // Snapshot-driven sounds: compare with the last rendered frame.
  private shownStatus: SimState['status'] | null = null;
  private shownCoins = 0;
  private heartbeatS = 0;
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
    this.shownStatus = null;
    this.shownCoins = 0;
    this.heartbeatS = 0;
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

    const { width, height } = this.scale;
    this.simState =
      this.resumeAfterRevive() ??
      // Each run gets its own seed; the sim stays deterministic for a given seed (AGENTS §6.2).
      createInitialState(Date.now() >>> 0, this.prepare(services));
    this.resumeSimState = null;
    this.shownCoins = this.simState.coins;

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Game');
    // Downtown road tile (batch A); repeats every 960 px. Other biomes arrive in batch E.
    this.road = this.add
      .tileSprite(width / 2, height / 2, width, height, ASSET_KEYS.BG_DOWNTOWN)
      .setDepth(DEPTHS.ROAD);

    const deploymentPointY =
      TUNING.RUNNER_SCREEN_Y - TUNING.OBSTACLE_DEPLOY_DISTANCE_M * TUNING.PIXELS_PER_METER;
    this.add
      .rectangle(width / 2, deploymentPointY, width - 16, 8, PALETTE.RUNNER_TEAL, 0.28)
      .setStrokeStyle(2, PALETTE.RUNNER_TEAL, 0.5)
      .setDepth(DEPTHS.DROP_ZONE);

    this.obstacleLayer = new ObstacleLayer(this);
    this.chaser = new ChaserView(this);
    if (!this.simState.unlockedObstacles.includes(this.selectedType)) this.selectedType = 'barrier';

    this.thief = new ThiefView(this);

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
      this.services = null;
      this.simState = null;
      this.pendingCommands = [];
      this.gameHud = null;
      this.road = null;
      this.thief = null;
      this.obstacleLayer = null;
      this.chaser = null;
      this.netIcon = null;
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
      for (const event of result.events) this.onSimEvent(event, gameHud);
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

  /** Cosmetic reactions only; sounds join in with batch B (step 9). */
  private onSimEvent(event: SimEvent, gameHud: GameHud): void {
    const sfx = sfxForEvent(event);
    if (sfx) this.sound.play(sfx);
    if (event.kind === 'landed' && event.type === 'van') {
      // The van honks as it pulls away, just after the landing thud.
      this.time.delayedCall(150, () => this.sound.play(SFX_KEYS.VAN_HORN));
    }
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
    if (this.obstacleLayer?.update(state, this.time.now)) this.sound.play(SFX_KEYS.DOG_BARK);
    this.playSnapshotSounds(state);
    this.chaser?.update(state);
    this.netIcon?.setVisible(state.safetyNetLevel > 0 && !state.safetyNetUsed);
    if (this.road) {
      // The world scrolls downward as the Runner advances; modulo keeps the offset small.
      const tileH = this.road.height;
      this.road.tilePositionY = -((state.distanceM * TUNING.PIXELS_PER_METER) % tileH);
    }
  }

  private playSnapshotSounds(state: SimState): void {
    if (this.shownStatus === 'countdown' && state.status === 'running') {
      this.sound.play(SFX_KEYS.COUNTDOWN_GO);
    }
    this.shownStatus = state.status;
    // The Chaser picks loot up in batches; one chime per frame is enough.
    if (state.coins > this.shownCoins) this.sound.play(SFX_KEYS.COIN);
    this.shownCoins = state.coins;

    if (state.status === 'running' && state.gapM >= TUNING.DANGER_VIGNETTE_GAP_M) {
      this.heartbeatS -= this.game.loop.delta / 1000;
      if (this.heartbeatS <= 0) {
        this.sound.play(SFX_KEYS.HEARTBEAT);
        this.heartbeatS = HEARTBEAT_INTERVAL_S;
      }
    } else {
      this.heartbeatS = 0;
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
      return 'Tap the road to drop.';
    }
    if (state.clockS <= 15) {
      return 'Block his lane!';
    }
    return '';
  }
}
