import type { SaveData } from '../core/meta/save';

export type AdResult = 'completed' | 'skipped' | 'unavailable';
export type RewardedReason = 'revive' | 'double_coins' | 'daily_keys';

export interface Capabilities {
  rewardedAds: boolean;
  interstitialAds: boolean;
  persistentSave: boolean;
  leaderboards: boolean;
}

export interface PlatformAdapter {
  readonly id: string;
  readonly capabilities: Capabilities;
  init(): Promise<void>;
  gameReady(): void;
  onPause(cb: () => void): void;
  onResume(cb: () => void): void;
  onAudioEnabledChange(cb: (enabled: boolean) => void): void;
  showInterstitial(): Promise<AdResult>;
  showRewarded(reason: RewardedReason): Promise<AdResult>;
  loadSave(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  submitScore?(score: number): Promise<void>;
}
