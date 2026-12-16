import { describe, expect, it, vi } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { PlaygamaPlatformAdapter } from '../../src/platform/playgama';

describe('PlatformAdapter implementations', () => {
  it('supports MockPlatformAdapter lifecycle, save/load, events, and all AdResult outcomes', async () => {
    const adapter = new MockPlatformAdapter();
    await adapter.init();
    adapter.gameReady();

    expect(adapter.id).toBe('mock');
    expect(adapter.capabilities.rewardedAds).toBe(true);
    expect(adapter.capabilities.interstitialAds).toBe(true);
    expect(adapter.capabilities.persistentSave).toBe(true);

    expect(await adapter.loadSave()).toBeNull();
    const saveData = { ...createDefaultSave(), coins: 77 };
    await adapter.save(saveData);
    expect(await adapter.loadSave()).toEqual(saveData);

    expect(await adapter.showInterstitial()).toBe('completed');
    adapter.setNextAdResult('skipped');
    expect(await adapter.showRewarded('revive')).toBe('skipped');
    adapter.setNextAdResult('unavailable');
    expect(await adapter.showRewarded('double_coins')).toBe('unavailable');

    const onPause = vi.fn();
    const onResume = vi.fn();
    const onAudio = vi.fn();
    adapter.onPause(onPause);
    adapter.onResume(onResume);
    adapter.onAudioEnabledChange(onAudio);

    adapter.emitPause();
    adapter.emitResume();
    adapter.emitAudioEnabled(false);

    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onAudio).toHaveBeenCalledWith(false);
  });

  it('degrades gracefully when capabilities are disabled or in Playgama Phase 2 no-op stub', async () => {
    const disabledMock = new MockPlatformAdapter({
      capabilities: {
        rewardedAds: false,
        interstitialAds: false,
        persistentSave: false,
        leaderboards: false,
      },
    });
    expect(await disabledMock.showInterstitial()).toBe('unavailable');
    expect(await disabledMock.showRewarded('revive')).toBe('unavailable');

    const stub = new PlaygamaPlatformAdapter();
    await stub.init();
    stub.gameReady();
    expect(stub.id).toBe('playgama');
    expect(stub.capabilities).toEqual({
      rewardedAds: false,
      interstitialAds: false,
      persistentSave: false,
      leaderboards: false,
    });
    expect(await stub.showInterstitial()).toBe('unavailable');
    expect(await stub.showRewarded('revive')).toBe('unavailable');
  });
});
