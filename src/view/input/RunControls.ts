import Phaser from 'phaser';
import type { Command, Lane, ObstacleType, SimEvent, SimState } from '../../core/state';
import { toggleSound } from '../flow';
import { dropLaneAt, resolveTap } from '../placement';
import type { AppServices } from '../services';
import type { GameHud } from '../ui/GameHud';
import { TRAY_ORDER } from '../ui/hudLayout';
import type { LaneKeyLook } from '../ui/RunHints';
import { runKey, type RunKey } from './keymap';

/** The lane keys disappear once the player has dropped this many obstacles with them. */
const LEARNT_AFTER_DROPS = 20;

export interface RunHost {
  readonly services: AppServices;
  state(): SimState | null;
  hud(): GameHud | null;
  pause(): void;
}

/** Touch, mouse and keyboard during a run: turns them into sim commands and lights the hints. */
export class RunControls {
  /** GDD §7.5: the tray defaults to the last used obstacle. Kept from run to run. */
  selected: ObstacleType = 'barrier';
  private commands: Command[] = [];
  private host: RunHost | null = null;
  /** Lane key waiting for the sim to accept or refuse its drop. */
  private laneKey: Lane | null = null;
  private keyDrops = 0;
  private usedKeys = false;

  constructor(private readonly scene: Phaser.Scene) {}

  attach(host: RunHost): void {
    this.host = host;
    this.commands = [];
    this.laneKey = null;
    const { input } = this.scene;
    input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    if (host.services.adapter.deviceType !== 'desktop') return;
    input.on(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove);
    input.on(Phaser.Input.Events.GAME_OUT, this.onPointerOut);
    input.keyboard?.on('keydown', this.onKeyDown);
  }

  detach(): void {
    const { input } = this.scene;
    input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    input.off(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove);
    input.off(Phaser.Input.Events.GAME_OUT, this.onPointerOut);
    input.keyboard?.off('keydown', this.onKeyDown);
    this.host = null;
  }

  /** Commands since the last sim step. */
  take(): Command[] {
    const { commands } = this;
    if (commands.length > 0) this.commands = [];
    return commands;
  }

  /** Call after each sim step, with what it did. */
  afterStep(events: readonly SimEvent[]): void {
    if (this.laneKey === null) return;
    const refused = events.some((event) => event.kind === 'placeRejected');
    if (!refused) this.keyDrops += 1;
    this.host?.hud()?.hints.laneKey(this.laneKey, refused);
    this.laneKey = null;
  }

  laneKeyLook(tutorial: boolean): LaneKeyLook {
    if (tutorial) return 'normal';
    return this.keyDrops >= LEARNT_AFTER_DROPS ? 'hidden' : 'quiet';
  }

  /** First tutorial line, worded for what the player is using (GDD §10.6). */
  dropPrompt(): string {
    if (this.usedKeys) return 'Press A, S or D';
    const computer = this.host?.services.adapter.deviceType === 'desktop';
    return computer ? 'Click the road to drop.' : 'Tap the road to drop.';
  }

  /** The state, if the player may act on it now. */
  private playing(): SimState | null {
    const state = this.host?.state() ?? null;
    if (!state || state.status !== 'running') return null;
    return this.host?.services.isPlatformPaused() ? null : state;
  }

  private select(type: ObstacleType, state: SimState): void {
    if (state.unlockedObstacles.includes(type)) this.selected = type;
  }

  private readonly onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    const state = this.playing();
    const hud = this.host?.hud();
    if (!state || !hud) return;
    const { x, y } = this.roadPoint(pointer);
    const action = resolveTap(x, y, this.selected, hud.layout);
    if (action.kind === 'select') this.select(action.type, state);
    else if (action.kind === 'command') this.commands.push(action.command);
  };

  private readonly onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    const hud = this.host?.hud();
    if (!hud || pointer.wasTouch) return;
    const { x, y } = this.roadPoint(pointer);
    hud.hints.setHover(dropLaneAt(x, y, hud.layout));
  };

  private readonly onPointerOut = (): void => {
    this.host?.hud()?.hints.setHover(null);
  };

  private roadPoint(pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 {
    return this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = runKey(event);
    if (!key || !this.host) return;
    // Arrows and Space would scroll the portal's page around the game.
    event.preventDefault();
    // A held key acts once (GDD §10.6).
    if (event.repeat) return;
    this.usedKeys = true;
    if (key.kind === 'pause') {
      if (!this.host.services.isPlatformPaused()) this.host.pause();
    } else if (key.kind === 'mute') {
      toggleSound(this.host.services);
    } else {
      const state = this.playing();
      if (state) this.act(key, state);
    }
  };

  private act(key: Exclude<RunKey, { kind: 'pause' | 'mute' }>, state: SimState): void {
    if (key.kind === 'lane') {
      this.laneKey = key.lane;
      this.commands.push({ kind: 'place', type: this.selected, lane: key.lane });
    } else if (key.kind === 'powerUp') {
      this.commands.push({ kind: 'usePowerUp' });
    } else {
      const type = TRAY_ORDER[key.index];
      if (type) this.select(type, state);
    }
  }
}
