import type { SaveData } from '../core/meta/save';
import { guessDeviceType } from './device';
import type {
  AdResult,
  Capabilities,
  DeviceType,
  PlatformAdapter,
  RewardedReason,
} from './PlatformAdapter';

export const WEB_SAVE_KEY = 'catch-me.save';

/** The parts of the page this adapter uses, so tests can pass their own. */
export interface WebEnvironment {
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  document: {
    readonly visibilityState: DocumentVisibilityState;
    addEventListener(type: 'visibilitychange', listener: () => void): void;
  } | null;
}

function browserEnvironment(): WebEnvironment {
  let storage: WebEnvironment['storage'] = null;
  try {
    // Reading the property itself throws when site data is blocked.
    storage = typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    storage = null;
  }
  return { storage, document: typeof document === 'undefined' ? null : document };
}

/**
 * A portal-free build for review copies: no ads (the offers hide themselves), progress kept in
 * the browser, and the game holds still while its tab is hidden.
 */
export class WebPlatformAdapter implements PlatformAdapter {
  readonly id = 'web';
  readonly capabilities: Capabilities;
  readonly deviceType: DeviceType = guessDeviceType();

  private readonly env: WebEnvironment;
  private memorySave: SaveData | null = null;
  private readonly pauseCallbacks: Array<() => void> = [];
  private readonly resumeCallbacks: Array<() => void> = [];

  constructor(env: WebEnvironment = browserEnvironment()) {
    this.env = env;
    this.capabilities = {
      rewardedAds: false,
      interstitialAds: false,
      persistentSave: env.storage !== null,
      leaderboards: false,
    };
  }

  init(): Promise<void> {
    const doc = this.env.document;
    doc?.addEventListener('visibilitychange', () => {
      for (const cb of doc.visibilityState === 'hidden'
        ? this.pauseCallbacks
        : this.resumeCallbacks)
        cb();
    });
    return Promise.resolve();
  }

  setLoadingProgress(_percent: number): void {
    // No loading bar outside a portal.
  }

  gameReady(): void {
    // No portal to tell.
  }

  onPause(cb: () => void): void {
    this.pauseCallbacks.push(cb);
  }

  onResume(cb: () => void): void {
    this.resumeCallbacks.push(cb);
  }

  onAudioEnabledChange(_cb: (enabled: boolean) => void): void {
    // Only the game's own sound button controls sound here.
  }

  showInterstitial(): Promise<AdResult> {
    return Promise.resolve('unavailable');
  }

  showRewarded(_reason: RewardedReason): Promise<AdResult> {
    return Promise.resolve('unavailable');
  }

  loadSave(): Promise<SaveData | null> {
    const storage = this.env.storage;
    if (!storage) return Promise.resolve(this.memorySave);
    let text: string | null;
    try {
      text = storage.getItem(WEB_SAVE_KEY);
    } catch (error) {
      // Blocked, not empty: saying null here would let a new game overwrite the save.
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
    if (text === null) return Promise.resolve(null);
    try {
      // Checked field by field in migrateSave, whatever shape it has.
      return Promise.resolve(JSON.parse(text) as SaveData);
    } catch {
      // Damaged text never heals, so start fresh rather than never saving again.
      return Promise.resolve(null);
    }
  }

  save(data: SaveData): Promise<void> {
    this.memorySave = structuredClone(data);
    try {
      this.env.storage?.setItem(WEB_SAVE_KEY, JSON.stringify(data));
    } catch {
      // Full or blocked storage: the run keeps its progress in memory until the page closes.
    }
    return Promise.resolve();
  }
}
