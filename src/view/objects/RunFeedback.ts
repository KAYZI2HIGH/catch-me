import Phaser from 'phaser';
import type { Lane, ObstacleType, SimEvent, SimState } from '../../core/state';
import { OBSTACLES, TUNING } from '../../core/tuning';
import { HEARTBEAT_INTERVAL_S, sfxForEvent } from '../audio';
import { SFX_KEYS } from '../keys';
import { thiefX } from '../thiefPose';
import { BOTTOM_HUD_TOP_Y, type HudLayout } from '../ui/hudLayout';
import { OBSTACLE_FRAME_PX, obstacleX, worldY } from '../worldLayout';
import { Effects } from './Effects';

/** GDD §10.3 feedback budget. */
const HIT_STOP_MS = 60;
const SHAKE_MS = 140;
const SHAKE_PX = 6;
const VIBRATE_MS = 20;

/** Sounds, effects, hit-stop, shake and vibration for a run. Cosmetic; never touches the sim. */
export class RunFeedback {
  private readonly effects: Effects;
  /** Phaser scales each axis by the screen's size, so the same pixels need two fractions. */
  private readonly shake = new Phaser.Math.Vector2();
  private freezeMs = 0;
  // What the last frame showed, to notice changes.
  private status: SimState['status'] | null = null;
  private coins: number;
  private switchLane: Lane | null = null;
  private heartbeatS = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    startCoins: number,
  ) {
    this.effects = new Effects(scene);
    this.coins = startCoins;
  }

  /** Call whenever the window changes shape. */
  setLayout(layout: HudLayout): void {
    const { width, height } = layout.frame;
    this.shake.set(SHAKE_PX / width, SHAKE_PX / height);
    this.effects.setLayout(layout);
  }

  /** True while a hit-stop holds the picture still. */
  get frozen(): boolean {
    return this.freezeMs > 0;
  }

  tick(deltaMs: number): void {
    this.freezeMs = Math.max(0, this.freezeMs - deltaMs);
  }

  onEvent(event: SimEvent, state: SimState): void {
    const sfx = sfxForEvent(event);
    if (sfx) this.scene.sound.play(sfx);
    if (event.kind === 'landed') {
      this.landingDust(event.id, state);
      if (event.type === 'van') {
        // The van honks as it pulls away, just after the landing thud.
        this.scene.time.delayedCall(150, () => this.scene.sound.play(SFX_KEYS.VAN_HORN));
      }
    } else if (event.kind === 'stumble' && event.type !== 'oil') {
      this.hit(event.type, state);
    }
  }

  onFrame(state: SimState, dogBarked: boolean): void {
    const { sound } = this.scene;
    const x = thiefX(state.runner);
    if (dogBarked) sound.play(SFX_KEYS.DOG_BARK);
    if (this.status === 'countdown' && state.status === 'running') {
      sound.play(SFX_KEYS.COUNTDOWN_GO);
    }
    if (state.status === 'bust_hold' && this.status !== 'bust_hold') {
      this.effects.bustBanner();
      this.freezeMs = HIT_STOP_MS;
    }
    this.status = state.status;

    if (state.coins > this.coins) {
      // The Chaser picks loot up in batches; one chime per frame is enough.
      sound.play(SFX_KEYS.COIN);
      // From where Bruno is, or the road's lower edge while he is still off screen.
      const y = Math.min(worldY(-state.gapM), BOTTOM_HUD_TOP_Y - 20);
      this.effects.coinBurst(x, y, state.coins - this.coins);
    }
    this.coins = state.coins;

    const { switchTargetLane, speedMps } = state.runner;
    if (switchTargetLane !== null && this.switchLane === null) {
      this.effects.dust(x, TUNING.RUNNER_SCREEN_Y + 54, speedMps, 0.7);
    }
    this.switchLane = switchTargetLane;
    this.heartbeat(state);
  }

  private heartbeat(state: SimState): void {
    if (state.status !== 'running' || state.gapM < TUNING.DANGER_VIGNETTE_GAP_M) {
      this.heartbeatS = 0;
      return;
    }
    this.heartbeatS -= this.scene.game.loop.delta / 1000;
    if (this.heartbeatS <= 0) {
      this.scene.sound.play(SFX_KEYS.HEARTBEAT);
      this.heartbeatS = HEARTBEAT_INTERVAL_S;
    }
  }

  /** Oil splats and the scooter rides in, so neither raises dust. */
  private landingDust(id: number, state: SimState): void {
    const obs = state.obstacles.find((o) => o.id === id);
    if (!obs || obs.type === 'oil' || obs.type === 'scooter') return;
    const y = worldY(obs.distanceM - state.distanceM) + OBSTACLE_FRAME_PX[obs.type].h * 0.45;
    this.effects.dust(obstacleX(obs), y, state.runner.speedMps, obs.type === 'van' ? 2 : 1.2);
  }

  private hit(type: ObstacleType, state: SimState): void {
    this.effects.hitStars(thiefX(state.runner), TUNING.RUNNER_SCREEN_Y - 46);
    this.freezeMs = HIT_STOP_MS;
    if (OBSTACLES[type].height === 'tall') {
      this.scene.cameras.main.shake(SHAKE_MS, this.shake);
    }
    if ('vibrate' in navigator) navigator.vibrate(VIBRATE_MS);
  }
}
