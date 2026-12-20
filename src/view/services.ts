import { createDefaultSave, migrateSave, type SaveData } from '../core/meta/save';
import type { RunResult } from '../core/meta/applyRun';
import type { Equip } from '../core/meta/runSetup';
import type { ObstacleType, RunSummary, SimState } from '../core/state';
import { TUNING } from '../core/tuning';
import { createPlatformAdapter } from '../platform';
import type { PlatformAdapter } from '../platform/PlatformAdapter';
import { SILENT_MUSIC, type MusicControl } from './music';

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
  getSave(): SaveData;
  updateSave(next: SaveData): Promise<void>;
  isAudioMuted(): boolean;
  setAudioMuted(muted: boolean): void;
  isPlatformPaused(): boolean;
  setPlatformPaused(paused: boolean): void;
  getSessionRunCount(): number;
  recordRunCompleted(): void;
  canShowInterstitial(runDurationS: number, nowMs: number): boolean;
  recordInterstitialShown(nowMs: number): void;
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

const INIT_TIMEOUT_MS = 5000;

async function initAdapterWithTimeout(adapter: PlatformAdapter): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      adapter.init(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, INIT_TIMEOUT_MS);
      }),
    ]);
  } catch {
    // Non-blocking per AGENTS.md §9.1: continue in no-op mode on failure.
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function createAppServices(
  adapter: PlatformAdapter = createPlatformAdapter(),
): Promise<AppServices> {
  await initAdapterWithTimeout(adapter);
  const loaded = await adapter.loadSave().catch(() => null);
  let currentSave = loaded ? migrateSave(loaded) : createDefaultSave();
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
  let lastInterstitialAtMs = -Infinity;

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
    getSave: () => currentSave,
    updateSave: async (next: SaveData) => {
      currentSave = next;
      await adapter.save(next);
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
    recordRunCompleted: () => {
      sessionRunCount += 1;
    },
    canShowInterstitial: (runDurationS: number, nowMs: number) => {
      if (!adapter.capabilities.interstitialAds) {
        return false;
      }
      if (sessionRunCount === 0 && !currentSave.tutorialComplete) {
        return false;
      }
      if (runDurationS < TUNING.INTERSTITIAL_MIN_RUN_S) {
        return false;
      }
      return nowMs - lastInterstitialAtMs >= TUNING.INTERSTITIAL_COOLDOWN_S * 1000;
    },
    recordInterstitialShown: (nowMs: number) => {
      lastInterstitialAtMs = nowMs;
    },
  };
}
