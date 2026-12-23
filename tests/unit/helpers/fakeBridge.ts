import { vi } from 'vitest';
import type {
  BridgeSdk,
  InterstitialState,
  RewardedState,
} from '../../../src/platform/bridgeTypes';

/** In-memory Bridge SDK. `interstitial` and `rewarded` are the states the next ad goes through. */
export function createFakeBridge() {
  const listeners = new Map<string, (value: never) => void>();
  const on = (event: string, listener: (value: never) => void): void => {
    listeners.set(event, listener);
  };
  const emit = (event: string, value: unknown): void => {
    listeners.get(event)?.(value as never);
  };
  const store = new Map<string, string>();
  const script = {
    interstitial: ['loading', 'opened', 'closed'] as InterstitialState[],
    rewarded: ['loading', 'opened', 'rewarded', 'closed'] as RewardedState[],
  };
  const platform = {
    isAudioEnabled: true,
    isPaused: false,
    sendMessage: vi.fn(() => Promise.resolve()),
    on,
  };
  const advertisement = {
    isInterstitialSupported: true,
    isRewardedSupported: true,
    showInterstitial: vi.fn((_placement: string) =>
      script.interstitial.forEach((state) => emit('interstitial_state_changed', state)),
    ),
    showRewarded: vi.fn((_placement: string) =>
      script.rewarded.forEach((state) => emit('rewarded_state_changed', state)),
    ),
    on,
  };
  const storage = {
    get: vi.fn((keys: string[]) =>
      Promise.resolve(
        keys.map((key): unknown => {
          const value = store.get(key);
          return value === undefined ? null : JSON.parse(value);
        }),
      ),
    ),
    set: vi.fn((keys: string[], values: string[]) => {
      keys.forEach((key, i) => store.set(key, values[i] ?? ''));
      return Promise.resolve();
    }),
  };
  const sdk = {
    initialize: vi.fn(() => Promise.resolve()),
    setGameLoadingProgress: vi.fn(),
    platform,
    device: { type: 'desktop' as const },
    analytics: { send: vi.fn() },
    advertisement,
    storage,
  } satisfies BridgeSdk;
  return { sdk, emit, store, script };
}
