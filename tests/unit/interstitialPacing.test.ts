import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { createAppServices } from '../../src/view/services';

describe('Interstitial placement (GDD §11, Playgama build)', () => {
  it("offers one after every run, a new player's first included, and leaves pacing to the platform", async () => {
    const services = await createAppServices(new MockPlatformAdapter());
    expect(services.canShowInterstitial()).toBe(true);
    services.recordRunCompleted();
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
