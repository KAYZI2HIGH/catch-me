import { describe, expect, it } from 'vitest';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { cutLoop, partGain, SILENT_MUSIC } from '../../src/view/music';
import { createAppServices } from '../../src/view/services';

describe('run music layers (GDD §14)', () => {
  it('adds a layer at heat 6 and another at heat 12', () => {
    const at = (heat: number) => [0, 1, 2].map((part) => partGain(part, heat, false));
    expect(at(0)).toEqual([1, 0, 0]);
    expect(at(5)).toEqual([1, 0, 0]);
    expect(at(6)).toEqual([1, 1, 0]);
    expect(at(11)).toEqual([1, 1, 0]);
    expect(at(12)).toEqual([1, 1, 1]);
  });

  it('halves the level (-6 dB) while ducked, and keeps silent layers silent', () => {
    expect(partGain(0, 0, true)).toBe(0.5);
    expect(partGain(1, 0, true)).toBe(0);
  });
});

describe('loop cutting', () => {
  it('ends on the sample just before the loop start, so the repeat has no jump', () => {
    const input = Float32Array.from({ length: 100 }, (_, i) => i);
    const output = new Float32Array(50);
    cutLoop(input, output, 20, 10);
    expect(output[0]).toBe(20);
    expect(output[39]).toBe(59);
    expect(output[49]).toBe(19);
  });

  it('copies as is when nothing comes before the start', () => {
    const output = new Float32Array(3);
    cutLoop(Float32Array.from([1, 2, 3, 4]), output, 0, 10);
    expect([...output]).toEqual([1, 2, 3]);
  });
});

describe('music holds still', () => {
  it('during ads and platform pauses', async () => {
    const adapter = new MockPlatformAdapter();
    const services = await createAppServices(adapter);
    let held = false;
    services.attachMusic({ ...SILENT_MUSIC, setHeld: (value) => (held = value) });
    services.setAdShowing(true);
    expect(held).toBe(true);
    services.setAdShowing(false);
    expect(held).toBe(false);
    adapter.emitPause();
    expect(held).toBe(true);
    adapter.emitResume();
    expect(held).toBe(false);
  });
});
