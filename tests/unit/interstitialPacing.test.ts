import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { createAppServices } from '../../src/view/services';

describe('Interstitial placement (GDD §11)', () => {
  it("skips a new player's first run, then leaves the pacing to the platform", async () => {
    const services = await createAppServices(new MockPlatformAdapter());
    expect(services.canShowInterstitial()).toBe(false);
    services.recordRunCompleted();
    expect(services.canShowInterstitial()).toBe(true);
    expect(services.canShowInterstitial()).toBe(true);
  });

  it('may follow the first run of a returning player', async () => {
    const initialSave = { ...createDefaultSave(), tutorialComplete: true };
    const services = await createAppServices(new MockPlatformAdapter({ initialSave }));
    expect(services.canShowInterstitial()).toBe(true);
  });

  it('never shows when the platform has no interstitials', async () => {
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
    expect(services.canShowInterstitial()).toBe(false);
  });
});
