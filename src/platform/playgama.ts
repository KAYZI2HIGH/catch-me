import type { SaveData } from '../core/meta/save';
import type { AdResult, Capabilities, PlatformAdapter, RewardedReason } from './PlatformAdapter';

/**
 * Phase 2 no-op placeholder for Playgama Bridge.
 * Full Bridge SDK integration is scheduled for Phase 6.
 */
export class PlaygamaPlatformAdapter implements PlatformAdapter {
  readonly id = 'playgama';
  readonly capabilities: Capabilities = {
    rewardedAds: false,
    interstitialAds: false,
    persistentSave: false,
    leaderboards: false,
  };

  private memorySave: SaveData | null = null;

  init(): Promise<void> {
    return Promise.resolve();
  }

  gameReady(): void {
    // Phase 6 will emit Bridge game_ready signal.
  }

  onPause(_cb: () => void): void {
    // Phase 6 will subscribe to Bridge visibility/lifecycle pause.
  }

  onResume(_cb: () => void): void {
    // Phase 6 will subscribe to Bridge visibility/lifecycle resume.
  }

  onAudioEnabledChange(_cb: (enabled: boolean) => void): void {
    // Phase 6 will subscribe to Bridge audio enabled changes.
  }

  showInterstitial(): Promise<AdResult> {
    return Promise.resolve('unavailable');
  }

  showRewarded(_reason: RewardedReason): Promise<AdResult> {
    return Promise.resolve('unavailable');
  }

  loadSave(): Promise<SaveData | null> {
    return Promise.resolve(this.memorySave ? structuredClone(this.memorySave) : null);
  }

  save(data: SaveData): Promise<void> {
    this.memorySave = structuredClone(data);
    return Promise.resolve();
  }
}
