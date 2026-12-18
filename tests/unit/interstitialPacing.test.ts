import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { TUNING } from '../../src/core/tuning';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { createAppServices } from '../../src/view/services';

const LONG_RUN_S = TUNING.INTERSTITIAL_MIN_RUN_S;

describe('Interstitial pacing (GDD §11)', () => {
  it('never shows during the first run of a first session', async () => {
    const services = await createAppServices(new MockPlatformAdapter());
    expect(services.getSave().tutorialComplete).toBe(false);
    expect(services.canShowInterstitial(LONG_RUN_S + 100, 1_000_000)).toBe(false);
  });

  it('requires a run of at least the minimum length and the cooldown since the last ad', async () => {
    const adapter = new MockPlatformAdapter({
      initialSave: { ...createDefaultSave(), tutorialComplete: true },
    });
    const services = await createAppServices(adapter);
    const t0 = 1_000_000;

    expect(services.canShowInterstitial(LONG_RUN_S - 1, t0)).toBe(false);
    expect(services.canShowInterstitial(LONG_RUN_S, t0)).toBe(true);

    services.recordInterstitialShown(t0);
    const cooldownMs = TUNING.INTERSTITIAL_COOLDOWN_S * 1000;
    expect(services.canShowInterstitial(LONG_RUN_S, t0 + cooldownMs - 1)).toBe(false);
    expect(services.canShowInterstitial(LONG_RUN_S, t0 + cooldownMs)).toBe(true);
  });

  it('is hidden entirely when the platform has no interstitial capability', async () => {
    const adapter = new MockPlatformAdapter({
      capabilities: {
        rewardedAds: false,
        interstitialAds: false,
        persistentSave: false,
        leaderboards: false,
      },
      initialSave: { ...createDefaultSave(), tutorialComplete: true },
    });
    const services = await createAppServices(adapter);
    expect(services.canShowInterstitial(LONG_RUN_S * 10, 1_000_000)).toBe(false);
  });
});
