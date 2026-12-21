import { MockPlatformAdapter } from './mock';
import type { PlatformAdapter } from './PlatformAdapter';
import { withTimeout } from './timeout';
import { WebPlatformAdapter } from './web';

export const PLATFORM_TIMEOUT_MS = 5000;

// Each publisher adds its adapter here and its id to the PLATFORM build flag (AGENTS.md 9.3).
export type PlatformId = 'mock' | 'web';

export function createPlatformAdapter(platformId?: PlatformId): PlatformAdapter {
  const target = platformId ?? (typeof __PLATFORM__ !== 'undefined' ? __PLATFORM__ : 'mock');
  switch (target) {
    case 'web':
      return new WebPlatformAdapter();
    case 'mock':
      return new MockPlatformAdapter();
  }
}

/** Starts the SDK. Always resolves: on failure or silence the game runs on without it. */
export async function startPlatform(
  adapter: PlatformAdapter = createPlatformAdapter(),
): Promise<PlatformAdapter> {
  await withTimeout(adapter.init(), PLATFORM_TIMEOUT_MS).catch(() => undefined);
  return adapter;
}
