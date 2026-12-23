import { createDefaultSave, migrateSave, type SaveData } from '../core/meta/save';
import type { RunResult } from '../core/meta/applyRun';
import type { Equip } from '../core/meta/runSetup';
import type { ObstacleType, RunSummary, SimState } from '../core/state';
import { PLATFORM_TIMEOUT_MS } from '../platform';
import type { PlatformAdapter } from '../platform/PlatformAdapter';
import { withTimeout } from '../platform/timeout';
import { SILENT_MUSIC, type MusicControl } from './music';
import { Telemetry } from './telemetry';

/** The part of Phaser's sound manager the services need; kept minimal so tests can fake it. */
export interface MuteTarget {
  mute: boolean;
}

export interface AppServices {
  readonly adapter: PlatformAdapter;
  /** Boot hands over the game's sound manager once; its mute then follows the flags below. */
  attachSound(sound: MuteTarget): void;
  /** Boot hands over the music player once; it then holds still during ads and platform pauses. */
  attachMusic(music: MusicControl): void;
  getMusic(): MusicControl;
  /** True while a platform ad is on screen (AGENTS §9.1: silence audio during ads). */
  setAdShowing(showing: boolean): void;
  /** Audio is silent when the player muted it, the platform paused us, or an ad is up. */
  isAudioSilenced(): boolean;
  /** An ad or the platform has the screen: everything, menus included, stands still. */
  isHeld(): boolean;
  getSave(): SaveData;
  /** Takes effect at once and is written in the background; never rejects. */
  updateSave(next: SaveData): Promise<void>;
  isAudioMuted(): boolean;
  setAudioMuted(muted: boolean): void;
  isPlatformPaused(): boolean;
  setPlatformPaused(paused: boolean): void;
  getSessionRunCount(): number;
  /** Run events and frame-rate samples for the publisher; silent where the adapter has none. */
  readonly telemetry: Telemetry;
  recordRunCompleted(): void;
  /** GDD §11 (Playgama build): after every run, first run included. How often is the platform's business. */
  canShowInterstitial(): boolean;
}

export interface ScenePayload {
  services: AppServices;
  lastRun?: RunSummary;
  simState?: SimState;
  resumeSimState?: SimState;
  /** How a resumed run was paid for (GDD §7.12). */
  reviveSource?: 'ad' | 'key';
  /** Items switched on in the pre-run strip. */
  equip?: Equip;
  /** A banked run, for Results and the set-complete card. */
  result?: RunResult;
  celebrate?: Celebration;
  shopTab?: 'boosters' | 'upgrades';
}

/** Full-screen card: a finished mission set, or a new obstacle (GDD §9.2, §9.3). */
export type Celebration =
  { kind: 'set'; then: 'run' | 'results' } | { kind: 'unlock'; type: ObstacleType };

/** Two tries, because starting from zero costs the player a whole session's progress. */
async function readSave(adapter: PlatformAdapter): Promise<{ save: SaveData; readable: boolean }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const loaded = await withTimeout(adapter.loadSave(), PLATFORM_TIMEOUT_MS);
      return { save: loaded ? migrateSave(loaded) : createDefaultSave(), readable: true };
    } catch {
      // Try again, then play on without saving.
    }
  }
  return { save: createDefaultSave(), readable: false };
}

/** Expects an adapter that `startPlatform` has already started. */
export async function createAppServices(adapter: PlatformAdapter): Promise<AppServices> {
  const { save, readable } = await readSave(adapter);
  let currentSave = save;
  let audioMuted = !currentSave.soundEnabled;
  let platformPaused = false;
  let adShowing = false;
  /** The platform's audio signal, kept apart from the player's own mute setting. */
  let platformAudioOff = false;
  let sound: MuteTarget | null = null;
  let music: MusicControl = SILENT_MUSIC;
  const applyMute = (): void => {
    if (sound) sound.mute = audioMuted || platformAudioOff || platformPaused || adShowing;
    music.setHeld(platformPaused || adShowing);
  };
  let sessionRunCount = 0;
  let unsaved = false;
  let writing: Promise<void> | null = null;

  /** One write at a time, always of the newest save; a failed one is retried by the next change. */
  const writeSaves = async (): Promise<void> => {
    while (unsaved) {
      unsaved = false;
      try {
        await withTimeout(adapter.save(currentSave), PLATFORM_TIMEOUT_MS);
      } catch {
        // Nothing to undo: the save in memory is still the truth.
      }
    }
    writing = null;
  };

  adapter.onAudioEnabledChange((enabled) => {
    platformAudioOff = !enabled;
    applyMute();
  });

  adapter.onPause(() => {
    platformPaused = true;
    applyMute();
  });

  adapter.onResume(() => {
    platformPaused = false;
    applyMute();
  });

  return {
    adapter,
    attachSound: (target: MuteTarget) => {
      sound = target;
      applyMute();
    },
    attachMusic: (player: MusicControl) => {
      music = player;
      applyMute();
    },
    getMusic: () => music,
    setAdShowing: (showing: boolean) => {
      adShowing = showing;
      applyMute();
    },
    isAudioSilenced: () => audioMuted || platformAudioOff || platformPaused || adShowing,
    isHeld: () => platformPaused || adShowing,
    getSave: () => currentSave,
    updateSave: (next: SaveData) => {
      currentSave = next;
      // After a failed load the real save is still out there; writing now would wipe it.
      if (!readable) return Promise.resolve();
      unsaved = true;
      writing ??= writeSaves();
      return writing;
    },
    isAudioMuted: () => audioMuted,
    setAudioMuted: (muted: boolean) => {
      audioMuted = muted;
      applyMute();
    },
    isPlatformPaused: () => platformPaused,
    setPlatformPaused: (paused: boolean) => {
      platformPaused = paused;
      applyMute();
    },
    getSessionRunCount: () => sessionRunCount,
    telemetry: Telemetry.for(adapter, { now: () => performance.now() }),
    recordRunCompleted: () => {
      sessionRunCount += 1;
    },
    canShowInterstitial: () => adapter.capabilities.interstitialAds,
  };
}
