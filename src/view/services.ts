import { createDefaultSave, migrateSave, type SaveData } from '../core/meta/save';
import type { RunSummary, SimState } from '../core/state';
import { TUNING } from '../core/tuning';
import { createPlatformAdapter } from '../platform';
import type { PlatformAdapter } from '../platform/PlatformAdapter';

export interface AppServices {
  readonly adapter: PlatformAdapter;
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
  coinsDoubled?: boolean;
}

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
  let sessionRunCount = 0;
  let lastInterstitialAtMs = -Infinity;

  adapter.onAudioEnabledChange((enabled) => {
    audioMuted = !enabled;
  });

  adapter.onPause(() => {
    platformPaused = true;
  });

  adapter.onResume(() => {
    platformPaused = false;
  });

  return {
    adapter,
    getSave: () => currentSave,
    updateSave: async (next: SaveData) => {
      currentSave = next;
      await adapter.save(next);
    },
    isAudioMuted: () => audioMuted,
    setAudioMuted: (muted: boolean) => {
      audioMuted = muted;
    },
    isPlatformPaused: () => platformPaused,
    setPlatformPaused: (paused: boolean) => {
      platformPaused = paused;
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
