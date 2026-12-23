import type { SaveData } from '../core/meta/save';

export type AdResult = 'completed' | 'skipped' | 'unavailable';
export type RewardedReason = 'revive' | 'double_coins' | 'daily_keys';

/** Flat event data: the Bridge and most portals accept only these value types. */
export type EventData = Readonly<Record<string, string | number | boolean>>;

export type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'tv';

export interface Capabilities {
  rewardedAds: boolean;
  interstitialAds: boolean;
  persistentSave: boolean;
  leaderboards: boolean;
}

export interface PlatformAdapter {
  readonly id: string;
  readonly capabilities: Capabilities;
  /** Decides between mouse-and-keyboard hints and touch ones; never guess from window size. */
  readonly deviceType: DeviceType;
  init(): Promise<void>;
  /** How much of the game has loaded, 0 to 100. */
  setLoadingProgress(percent: number): void;
  /** Call once the first playable screen is on display, never earlier. */
  gameReady(): void;
  onPause(cb: () => void): void;
  onResume(cb: () => void): void;
  onAudioEnabledChange(cb: (enabled: boolean) => void): void;
  showInterstitial(): Promise<AdResult>;
  showRewarded(reason: RewardedReason): Promise<AdResult>;
  /** Null means there is no save yet. Rejects when a save might exist but cannot be read. */
  loadSave(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  submitScore?(score: number): Promise<void>;
  /** Game events for the publisher's analytics. Adapters without analytics leave it out. */
  trackEvent?(name: string, data: EventData): void;
}
