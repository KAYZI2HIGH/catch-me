import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { PLATFORM_TIMEOUT_MS, startPlatform } from '../../src/platform';
import { AD_OPEN_TIMEOUT_MS, LATE_REWARD_MS } from '../../src/platform/adSlot';
import { PlaygamaPlatformAdapter } from '../../src/platform/playgama';
import { createAppServices } from '../../src/view/services';
import { GAME_VERSION } from '../../src/version';
import { createFakeBridge } from './helpers/fakeBridge';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

async function started() {
  const fake = createFakeBridge();
  const adapter = new PlaygamaPlatformAdapter(fake.sdk);
  await startPlatform(adapter);
  return { ...fake, adapter };
}

describe('Playgama startup', () => {
  it('runs as a no-op without the SDK script', async () => {
    const adapter = new PlaygamaPlatformAdapter(undefined);
    await startPlatform(adapter);
    adapter.setLoadingProgress(50);
    adapter.gameReady();
    expect(adapter.capabilities).toEqual({
      rewardedAds: false,
      interstitialAds: false,
      persistentSave: false,
      leaderboards: false,
    });
    expect(await adapter.showInterstitial()).toBe('unavailable');
    expect(await adapter.showRewarded('revive')).toBe('unavailable');
    expect(await adapter.loadSave()).toBeNull();
    const save = { ...createDefaultSave(), coins: 5 };
    await adapter.save(save);
    expect(await adapter.loadSave()).toEqual(save);
  });

  it('plays on when initialize rejects, and never touches the SDK', async () => {
    const { sdk } = createFakeBridge();
    sdk.initialize.mockRejectedValue(new Error('blocked'));
    const adapter = new PlaygamaPlatformAdapter(sdk);
    await startPlatform(adapter);
    adapter.gameReady();
    expect(await adapter.showRewarded('revive')).toBe('unavailable');
    expect(sdk.platform.sendMessage).not.toHaveBeenCalled();
  });

  it('gives up waiting after the timeout, then sends game_ready if the SDK turns up late', async () => {
    const { sdk } = createFakeBridge();
    let arrive = (): void => undefined;
    sdk.initialize.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const adapter = new PlaygamaPlatformAdapter(sdk);
    const start = startPlatform(adapter);
    await vi.advanceTimersByTimeAsync(PLATFORM_TIMEOUT_MS);
    await start;
    adapter.gameReady();
    expect(sdk.platform.sendMessage).not.toHaveBeenCalled();
    arrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(sdk.platform.sendMessage).toHaveBeenCalledExactlyOnceWith('game_ready');
  });

  it('takes the device type from the SDK, and treats an unknown device as touch', async () => {
    const { sdk } = createFakeBridge();
    const adapter = new PlaygamaPlatformAdapter(sdk);
    expect(adapter.deviceType).toBe('mobile');
    await startPlatform(adapter);
    expect(adapter.deviceType).toBe('desktop');
  });

  it('reports progress, and game_ready only once', async () => {
    const { sdk, adapter } = await started();
    adapter.setLoadingProgress(40);
    adapter.gameReady();
    adapter.gameReady();
    expect(sdk.setGameLoadingProgress).toHaveBeenCalledWith(40);
    expect(sdk.platform.sendMessage).toHaveBeenCalledTimes(1);
  });
});

describe('Playgama ads', () => {
  it('completes a rewarded ad only when it was rewarded', async () => {
    const { sdk, script, adapter } = await started();
    expect(await adapter.showRewarded('double_coins')).toBe('completed');
    expect(sdk.advertisement.showRewarded).toHaveBeenCalledWith('double_coins');

    script.rewarded = ['loading', 'opened', 'closed'];
    const closedEarly = adapter.showRewarded('revive');
    await vi.advanceTimersByTimeAsync(LATE_REWARD_MS);
    expect(await closedEarly).toBe('skipped');

    script.rewarded = ['loading', 'opened', 'closed', 'rewarded'];
    const lateReward = adapter.showRewarded('revive');
    await vi.advanceTimersByTimeAsync(LATE_REWARD_MS);
    expect(await lateReward).toBe('completed');
  });

  it('tells an ad that failed to open from one that broke midway', async () => {
    const { script, adapter } = await started();
    script.rewarded = ['loading', 'failed'];
    expect(await adapter.showRewarded('revive')).toBe('unavailable');
    script.rewarded = ['loading', 'opened', 'failed'];
    expect(await adapter.showRewarded('revive')).toBe('skipped');
    script.interstitial = ['loading', 'failed'];
    expect(await adapter.showInterstitial()).toBe('unavailable');
    script.interstitial = ['loading', 'opened', 'closed'];
    expect(await adapter.showInterstitial()).toBe('completed');
  });

  it('gives up on an ad that never opens, but waits for one that has', async () => {
    const { script, adapter, emit } = await started();
    script.interstitial = ['loading'];
    const silent = adapter.showInterstitial();
    await vi.advanceTimersByTimeAsync(AD_OPEN_TIMEOUT_MS);
    expect(await silent).toBe('unavailable');

    script.rewarded = ['loading', 'opened'];
    const done = vi.fn();
    void adapter.showRewarded('revive').then(done);
    await vi.advanceTimersByTimeAsync(AD_OPEN_TIMEOUT_MS * 6);
    expect(done).not.toHaveBeenCalled();
    emit('rewarded_state_changed', 'rewarded');
    emit('rewarded_state_changed', 'closed');
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledExactlyOnceWith('completed');
  });

  it('survives an SDK that throws, and follows its support flags', async () => {
    const { sdk, adapter } = await started();
    sdk.advertisement.showInterstitial.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(await adapter.showInterstitial()).toBe('unavailable');
    sdk.advertisement.isRewardedSupported = false;
    expect(adapter.capabilities.rewardedAds).toBe(false);
    expect(await adapter.showRewarded('revive')).toBe('unavailable');
    expect(sdk.advertisement.showRewarded).not.toHaveBeenCalled();
  });
});

describe('Playgama pause and audio', () => {
  it('passes the signals on', async () => {
    const { emit, adapter } = await started();
    const services = await createAppServices(adapter);
    const sound = { mute: true };
    services.attachSound(sound);
    expect(sound.mute).toBe(false);
    emit('pause_state_changed', true);
    expect(services.isPlatformPaused()).toBe(true);
    expect(sound.mute).toBe(true);
    emit('pause_state_changed', false);
    expect(services.isPlatformPaused()).toBe(false);
    emit('audio_state_changed', false);
    expect(sound.mute).toBe(true);
    emit('audio_state_changed', true);
    expect(sound.mute).toBe(false);
  });

  it('starts paused and silent when the portal already is (a launch ad)', async () => {
    const fake = createFakeBridge();
    fake.sdk.platform.isPaused = true;
    fake.sdk.platform.isAudioEnabled = false;
    const adapter = await startPlatform(new PlaygamaPlatformAdapter(fake.sdk));
    const services = await createAppServices(adapter);
    expect(services.isPlatformPaused()).toBe(true);
    fake.emit('pause_state_changed', false);
    expect(services.isPlatformPaused()).toBe(false);
    expect(services.isAudioSilenced()).toBe(true);
  });
});

describe('Saving through Playgama', () => {
  it('reloads what it saved', async () => {
    const { sdk, adapter } = await started();
    const services = await createAppServices(adapter);
    await services.updateSave({ ...services.getSave(), coins: 321 });
    const again = await startPlatform(new PlaygamaPlatformAdapter(sdk));
    expect((await createAppServices(again)).getSave().coins).toBe(321);
  });

  it('never overwrites a save it could not read', async () => {
    const { sdk, adapter } = await started();
    sdk.storage.get.mockRejectedValue(new Error('offline'));
    const services = await createAppServices(adapter);
    await services.updateSave({ ...services.getSave(), coins: 1 });
    expect(services.getSave().coins).toBe(1);
    expect(sdk.storage.get).toHaveBeenCalledTimes(2);
    expect(sdk.storage.set).not.toHaveBeenCalled();
  });

  it('does not write over progress when the SDK starts after the game did', async () => {
    const { sdk } = createFakeBridge();
    let arrive = (): void => undefined;
    sdk.initialize.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const adapter = new PlaygamaPlatformAdapter(sdk);
    const boot = startPlatform(adapter).then(createAppServices);
    await vi.advanceTimersByTimeAsync(PLATFORM_TIMEOUT_MS);
    const services = await boot;
    arrive();
    await vi.advanceTimersByTimeAsync(0);
    await services.updateSave({ ...services.getSave(), coins: 1 });
    expect(sdk.storage.set).not.toHaveBeenCalled();
  });

  it('writes one save at a time, skips stale ones, and survives a failed write', async () => {
    const { sdk, store, adapter } = await started();
    const services = await createAppServices(adapter);
    sdk.storage.set.mockRejectedValueOnce(new Error('offline'));
    const save = services.getSave();
    void services.updateSave({ ...save, coins: 1 });
    void services.updateSave({ ...save, coins: 2 });
    await services.updateSave({ ...save, coins: 3 });
    expect(sdk.storage.set).toHaveBeenCalledTimes(2);
    expect(JSON.parse(store.get('save') ?? '{}')).toMatchObject({ coins: 3 });
  });

  it('is not blocked for good by a write that never answers', async () => {
    const { sdk, adapter } = await started();
    const services = await createAppServices(adapter);
    sdk.storage.set.mockReturnValueOnce(new Promise(() => undefined));
    void services.updateSave({ ...services.getSave(), coins: 1 });
    await vi.advanceTimersByTimeAsync(PLATFORM_TIMEOUT_MS);
    await services.updateSave({ ...services.getSave(), coins: 2 });
    expect(sdk.storage.set).toHaveBeenCalledTimes(2);
  });
});

describe('Playgama analytics', () => {
  it('sets the game version before initialize', async () => {
    const { sdk } = createFakeBridge();
    let versionAtInit: string | undefined;
    sdk.initialize.mockImplementation(() => {
      versionAtInit = (sdk as { gameVersion?: string }).gameVersion;
      return Promise.resolve();
    });
    await startPlatform(new PlaygamaPlatformAdapter(sdk));
    expect(versionAtInit).toBe(GAME_VERSION);
  });

  it('forwards events to bridge.analytics.send once the SDK is ready', async () => {
    const { sdk } = createFakeBridge();
    const adapter = new PlaygamaPlatformAdapter(sdk);
    adapter.trackEvent('run_started', { run_number: 1, tutorial: true });
    expect(sdk.analytics.send).not.toHaveBeenCalled();
    await startPlatform(adapter);
    adapter.trackEvent('run_started', { run_number: 2, tutorial: false });
    expect(sdk.analytics.send).toHaveBeenCalledExactlyOnceWith('run_started', {
      run_number: 2,
      tutorial: false,
    });
  });

  it('plays on when analytics is missing or throws, and without the SDK', async () => {
    const { sdk, adapter } = await started();
    sdk.analytics.send.mockImplementation(() => {
      throw new Error('analytics down');
    });
    expect(() => adapter.trackEvent('first_bust', { time_s: 3 })).not.toThrow();
    const bare = new PlaygamaPlatformAdapter(undefined);
    await startPlatform(bare);
    expect(() => bare.trackEvent('first_bust', { time_s: 3 })).not.toThrow();
    const old = createFakeBridge().sdk as Partial<typeof sdk>;
    delete old.analytics;
    const older = new PlaygamaPlatformAdapter(old as typeof sdk);
    await startPlatform(older);
    expect(() => older.trackEvent('first_bust', { time_s: 3 })).not.toThrow();
  });
});
