import { MockPlatformAdapter } from './mock';
import type { PlatformAdapter } from './PlatformAdapter';
import { PlaygamaPlatformAdapter } from './playgama';
import { withTimeout } from './timeout';

export const PLATFORM_TIMEOUT_MS = 5000;

export type PlatformId = 'mock' | 'playgama';

export function createPlatformAdapter(platformId?: PlatformId): PlatformAdapter {
  const target = platformId ?? (typeof __PLATFORM__ !== 'undefined' ? __PLATFORM__ : 'mock');
  if (target === 'playgama') {
    return new PlaygamaPlatformAdapter();
  }
  return new MockPlatformAdapter();
}

/** Starts the SDK. Always resolves: on failure or silence the game runs on without it. */
export async function startPlatform(
  adapter: PlatformAdapter = createPlatformAdapter(),
): Promise<PlatformAdapter> {
  await withTimeout(adapter.init(), PLATFORM_TIMEOUT_MS).catch(() => undefined);
  return adapter;
}
