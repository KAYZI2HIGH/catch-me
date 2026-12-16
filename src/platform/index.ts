import { MockPlatformAdapter } from './mock';
import type { PlatformAdapter } from './PlatformAdapter';
import { PlaygamaPlatformAdapter } from './playgama';

export type PlatformId = 'mock' | 'playgama';

export function createPlatformAdapter(platformId?: PlatformId): PlatformAdapter {
  const target = platformId ?? (typeof __PLATFORM__ !== 'undefined' ? __PLATFORM__ : 'mock');
  if (target === 'playgama') {
    return new PlaygamaPlatformAdapter();
  }
  return new MockPlatformAdapter();
}
