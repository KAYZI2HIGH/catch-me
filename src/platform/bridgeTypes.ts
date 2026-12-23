/**
 * The part of the Playgama Bridge SDK this game uses, written by hand from the typings of
 * `@playgama/bridge` 2.5.3. The SDK itself is never bundled: its script tag puts it on the global `bridge`.
 */
export type InterstitialState = 'loading' | 'opened' | 'closed' | 'failed';
export type RewardedState = InterstitialState | 'rewarded';

export interface BridgeSdk {
  /** Read by the SDK for every analytics event and error report; set it before `initialize`. */
  gameVersion?: string;
  initialize(): Promise<void>;
  setGameLoadingProgress(percent: number): void;
  readonly platform: {
    readonly isAudioEnabled: boolean;
    readonly isPaused: boolean;
    sendMessage(message: 'game_ready'): Promise<unknown>;
    on(
      event: 'audio_state_changed' | 'pause_state_changed',
      listener: (value: boolean) => void,
    ): unknown;
  };
  readonly device: { readonly type: 'desktop' | 'mobile' | 'tablet' | 'tv' };
  readonly advertisement: {
    readonly isInterstitialSupported: boolean;
    readonly isRewardedSupported: boolean;
    showInterstitial(placement: string): void;
    showRewarded(placement: string): void;
    on(event: 'interstitial_state_changed', listener: (state: InterstitialState) => void): unknown;
    on(event: 'rewarded_state_changed', listener: (state: RewardedState) => void): unknown;
  };
  /** Since SDK 2.3; optional so an older script cannot break the game. */
  readonly analytics?: {
    send(name: string, data?: Readonly<Record<string, string | number | boolean>>): void;
  };
  readonly storage: {
    /** JSON values come back parsed; a missing key is null. */
    get(keys: string[]): Promise<unknown[]>;
    set(keys: string[], values: string[]): Promise<void>;
  };
}
