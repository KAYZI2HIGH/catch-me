import type { SaveData } from '../core/meta/save';
import { guessDeviceType } from './device';
import type {
  AdResult,
  Capabilities,
  DeviceType,
  PlatformAdapter,
  RewardedReason,
} from './PlatformAdapter';

export interface MockPlatformOptions {
  capabilities?: Capabilities;
  initialSave?: SaveData | null;
  deviceType?: DeviceType;
}

export class MockPlatformAdapter implements PlatformAdapter {
  readonly id = 'mock';
  readonly capabilities: Capabilities;
  readonly deviceType: DeviceType;

  private memorySave: SaveData | null;
  private nextAdResult: AdResult = 'completed';
  private readonly pauseCallbacks: Array<() => void> = [];
  private readonly resumeCallbacks: Array<() => void> = [];
  private readonly audioCallbacks: Array<(enabled: boolean) => void> = [];

  constructor(options: MockPlatformOptions = {}) {
    this.capabilities = options.capabilities ?? {
      rewardedAds: true,
      interstitialAds: true,
      persistentSave: true,
      leaderboards: false,
    };
    this.deviceType = options.deviceType ?? guessDeviceType();
    this.memorySave = options.initialSave ?? null;
  }

  init(): Promise<void> {
    return Promise.resolve();
  }

  setLoadingProgress(_percent: number): void {
    // No-op for local dev and automated tests.
  }

  gameReady(): void {
    // No-op for local dev and automated tests.
  }

  onPause(cb: () => void): void {
    this.pauseCallbacks.push(cb);
  }

  onResume(cb: () => void): void {
    this.resumeCallbacks.push(cb);
  }

  onAudioEnabledChange(cb: (enabled: boolean) => void): void {
    this.audioCallbacks.push(cb);
  }

  setNextAdResult(result: AdResult): void {
    this.nextAdResult = result;
  }

  emitPause(): void {
    for (const cb of this.pauseCallbacks) {
      cb();
    }
  }

  emitResume(): void {
    for (const cb of this.resumeCallbacks) {
      cb();
    }
  }

  emitAudioEnabled(enabled: boolean): void {
    for (const cb of this.audioCallbacks) {
      cb(enabled);
    }
  }

  showInterstitial(): Promise<AdResult> {
    if (!this.capabilities.interstitialAds) {
      return Promise.resolve('unavailable');
    }
    return Promise.resolve(this.nextAdResult);
  }

  showRewarded(_reason: RewardedReason): Promise<AdResult> {
    if (!this.capabilities.rewardedAds) {
      return Promise.resolve('unavailable');
    }
    return Promise.resolve(this.nextAdResult);
  }

  loadSave(): Promise<SaveData | null> {
    return Promise.resolve(this.memorySave ? structuredClone(this.memorySave) : null);
  }

  save(data: SaveData): Promise<void> {
    this.memorySave = structuredClone(data);
    return Promise.resolve();
  }
}
