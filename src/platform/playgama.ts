import type { SaveData } from '../core/meta/save';
import { AdSlot } from './adSlot';
import type { BridgeSdk } from './bridgeTypes';
import { guessDeviceType } from './device';
import { GAME_VERSION } from '../version';
import type {
  AdResult,
  Capabilities,
  DeviceType,
  EventData,
  PlatformAdapter,
  RewardedReason,
} from './PlatformAdapter';

const SAVE_KEY = 'save';
const INTERSTITIAL_PLACEMENT = 'game_over';

/**
 * Playgama Bridge adapter. The SDK script is added to index.html by `playgamaBuild.mjs`.
 * Without the script the adapter is a no-op: no ads, and the save lives in memory.
 */
export class PlaygamaPlatformAdapter implements PlatformAdapter {
  readonly id = 'playgama';

  /** Set once `initialize` has finished; every SDK call before that is forbidden by the SDK. */
  private sdk: BridgeSdk | null = null;
  private memorySave: SaveData | null = null;
  private readySent = false;
  private readyWanted = false;
  private paused = false;
  private audioEnabled = true;
  private readonly pauseCallbacks: Array<() => void> = [];
  private readonly resumeCallbacks: Array<() => void> = [];
  private readonly audioCallbacks: Array<(enabled: boolean) => void> = [];
  private readonly interstitial = new AdSlot(false);
  private readonly rewardedAd = new AdSlot(true);

  constructor(
    private readonly script: BridgeSdk | undefined = (globalThis as { bridge?: BridgeSdk }).bridge,
  ) {}

  get capabilities(): Capabilities {
    const ads = this.sdk?.advertisement;
    return {
      rewardedAds: ads?.isRewardedSupported ?? false,
      interstitialAds: ads?.isInterstitialSupported ?? false,
      persistentSave: this.sdk !== null,
      leaderboards: false,
    };
  }

  get deviceType(): DeviceType {
    return this.sdk?.device.type ?? guessDeviceType();
  }

  async init(): Promise<void> {
    const { script } = this;
    if (!script) return;
    // Before initialize, so even errors reported during startup carry the version.
    script.gameVersion = GAME_VERSION;
    await script.initialize();
    this.sdk = script;
    script.platform.on('pause_state_changed', (paused) => this.setPaused(paused));
    script.platform.on('audio_state_changed', (enabled) => this.setAudio(enabled));
    script.advertisement.on('interstitial_state_changed', (s) => this.interstitial.onState(s));
    script.advertisement.on('rewarded_state_changed', (s) => this.rewardedAd.onState(s));
    this.setPaused(script.platform.isPaused);
    this.setAudio(script.platform.isAudioEnabled);
    // The game gave up waiting and is already on screen; the portal still needs the signal.
    if (this.readyWanted) this.gameReady();
  }

  setLoadingProgress(percent: number): void {
    this.sdk?.setGameLoadingProgress(percent);
  }

  gameReady(): void {
    this.readyWanted = true;
    if (!this.sdk || this.readySent) return;
    this.readySent = true;
    this.sdk.platform.sendMessage('game_ready').catch(() => undefined);
  }

  /** Analytics never get in the way of play: before init, or on an SDK without it, events drop. */
  trackEvent(name: string, data: EventData): void {
    try {
      this.sdk?.analytics?.send(name, data);
    } catch {
      // A failed event is not worth a broken frame.
    }
  }

  /** Callbacks added while already paused or muted hear about it at once (a launch ad, say). */
  onPause(cb: () => void): void {
    this.pauseCallbacks.push(cb);
    if (this.paused) cb();
  }

  onResume(cb: () => void): void {
    this.resumeCallbacks.push(cb);
  }

  onAudioEnabledChange(cb: (enabled: boolean) => void): void {
    this.audioCallbacks.push(cb);
    if (!this.audioEnabled) cb(false);
  }

  showInterstitial(): Promise<AdResult> {
    const ads = this.sdk?.advertisement;
    if (!ads?.isInterstitialSupported) return Promise.resolve('unavailable');
    return this.interstitial.request(() => ads.showInterstitial(INTERSTITIAL_PLACEMENT));
  }

  showRewarded(reason: RewardedReason): Promise<AdResult> {
    const ads = this.sdk?.advertisement;
    if (!ads?.isRewardedSupported) return Promise.resolve('unavailable');
    return this.rewardedAd.request(() => ads.showRewarded(reason));
  }

  async loadSave(): Promise<SaveData | null> {
    if (!this.script) return this.memorySave;
    // Not "no save": saying null here would let a new game overwrite the player's progress.
    if (!this.sdk) throw new Error('Playgama storage is not ready');
    const [value] = await this.sdk.storage.get([SAVE_KEY]);
    // Checked field by field in migrateSave, whatever shape it has.
    return (value ?? null) as SaveData | null;
  }

  async save(data: SaveData): Promise<void> {
    if (this.sdk) await this.sdk.storage.set([SAVE_KEY], [JSON.stringify(data)]);
    else this.memorySave = structuredClone(data);
  }

  private setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    for (const cb of paused ? this.pauseCallbacks : this.resumeCallbacks) cb();
  }

  private setAudio(enabled: boolean): void {
    if (enabled === this.audioEnabled) return;
    this.audioEnabled = enabled;
    for (const cb of this.audioCallbacks) cb(enabled);
  }
}
