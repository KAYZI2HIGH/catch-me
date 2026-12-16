import { describe, expect, it } from 'vitest';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, SCENE_KEYS } from '../../src/view/keys';

describe('Phase 0 setup', () => {
  it('defines portrait logical dimensions matching GDD section 7.1', () => {
    expect(LOGICAL_WIDTH).toBe(540);
    expect(LOGICAL_HEIGHT).toBe(960);
    expect(SCENE_KEYS.BOOT).toBe('Boot');
  });
});
