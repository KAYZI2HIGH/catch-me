import { createDefaultSave, migrateSave, type SaveData } from '../core/meta/save';
import type { RunSummary } from '../core/state';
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
}

export interface ScenePayload {
  services: AppServices;
  lastRun?: RunSummary;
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
  };
}
