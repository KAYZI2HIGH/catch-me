import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../../src/core/meta/save';
import { WEB_SAVE_KEY, WebPlatformAdapter, type WebEnvironment } from '../../src/platform/web';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function fakeDocument() {
  const listeners: Array<() => void> = [];
  const doc = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (_type: string, cb: () => void) => void listeners.push(cb),
    set(state: DocumentVisibilityState) {
      doc.visibilityState = state;
      for (const cb of listeners) cb();
    },
  };
  return doc;
}

function adapterWith(env: Partial<WebEnvironment>): WebPlatformAdapter {
  return new WebPlatformAdapter({ storage: null, document: null, ...env });
}

describe('WebPlatformAdapter (portal-free review build)', () => {
  it('offers no ads, so the game hides every ad button', async () => {
    const adapter = adapterWith({ storage: fakeStorage() });
    expect(adapter.capabilities.rewardedAds).toBe(false);
    expect(adapter.capabilities.interstitialAds).toBe(false);
    expect(await adapter.showRewarded('revive')).toBe('unavailable');
    expect(await adapter.showInterstitial()).toBe('unavailable');
  });

  it('keeps progress in browser storage across page loads', async () => {
    const storage = fakeStorage();
    const save = { ...createDefaultSave(), coins: 43, bestScore: 696 };
    await adapterWith({ storage }).save(save);
    expect(storage.data.has(WEB_SAVE_KEY)).toBe(true);
    expect(await adapterWith({ storage }).loadSave()).toEqual(save);
  });

  it('reports no save on a first visit', async () => {
    expect(await adapterWith({ storage: fakeStorage() }).loadSave()).toBeNull();
  });

  it('starts fresh from damaged save text instead of never saving again', async () => {
    const storage = fakeStorage({ [WEB_SAVE_KEY]: '{not json' });
    expect(await adapterWith({ storage }).loadSave()).toBeNull();
  });

  it('refuses to call blocked storage empty, so a real save is not overwritten', async () => {
    const storage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => undefined,
    };
    await expect(adapterWith({ storage }).loadSave()).rejects.toThrow('SecurityError');
  });

  it('plays on in memory when there is no storage or it is full', async () => {
    const none = adapterWith({});
    expect(none.capabilities.persistentSave).toBe(false);
    const save = { ...createDefaultSave(), coins: 7 };
    await none.save(save);
    expect(await none.loadSave()).toEqual(save);

    const full = adapterWith({
      storage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    });
    await expect(full.save(save)).resolves.toBeUndefined();
  });

  it('pauses while the tab is hidden and resumes when it is shown again', async () => {
    const doc = fakeDocument();
    const adapter = adapterWith({ document: doc });
    const seen: string[] = [];
    adapter.onPause(() => seen.push('pause'));
    adapter.onResume(() => seen.push('resume'));
    await adapter.init();
    doc.set('hidden');
    doc.set('visible');
    expect(seen).toEqual(['pause', 'resume']);
  });
});
