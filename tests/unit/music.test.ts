import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { cutLoop, MusicPlayer, partGain, SILENT_MUSIC } from '../../src/view/music';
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

describe('MusicPlayer', () => {
  class FakeBuffer {
    readonly numberOfChannels = 1;
    private readonly data: Float32Array;
    constructor(
      readonly length: number,
      readonly sampleRate: number,
    ) {
      this.data = new Float32Array(length);
    }
    getChannelData(): Float32Array {
      return this.data;
    }
  }

  class FakeSound {
    isPlaying = false;
    isPaused = false;
    volume = 0;
    starts = 0;
    play = () => {
      this.isPlaying = true;
      this.starts += 1;
    };
    stop = () => (this.isPlaying = false);
    setVolume = (volume: number) => (this.volume = volume);
    pause = () => {
      if (this.isPlaying) [this.isPlaying, this.isPaused] = [false, true];
    };
    resume = () => {
      if (this.isPaused) [this.isPlaying, this.isPaused] = [true, false];
    };
  }

  function setup() {
    vi.stubGlobal('AudioBuffer', FakeBuffer);
    const sounds = new Map<string, FakeSound>();
    let step = (_time: number, _deltaMs: number): void => undefined;
    let tap = (): void => undefined;
    const game = {
      sound: {
        context: { createBuffer: (_c: number, n: number, rate: number) => new FakeBuffer(n, rate) },
        add: (key: string) => {
          const sound = new FakeSound();
          sounds.set(key, sound);
          return sound;
        },
      },
      cache: { audio: { get: () => new FakeBuffer(40_000, 1000), add: () => undefined } },
      canvas: { addEventListener: (_name: string, cb: () => void) => (tap = cb) },
      events: { on: (_name: string, cb: typeof step) => (step = cb) },
    };
    const music = new MusicPlayer(game as unknown as Phaser.Game);
    const sound = (key: string): FakeSound => {
      const found = sounds.get(key);
      if (!found) throw new Error(`no sound ${key}`);
      return found;
    };
    return { music, sound, tap: () => tap(), run: (ms: number) => step(0, ms) };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('waits for the first tap, then changes track with a fade', () => {
    const { music, sound, tap, run } = setup();
    music.play('menu');
    run(1000);
    expect(sound('bgm_menu').isPlaying).toBe(false);
    tap();
    run(1000);
    expect(sound('bgm_menu').isPlaying).toBe(true);
    music.play('run');
    run(100);
    expect(sound('bgm_menu').isPlaying).toBe(true);
    run(1000);
    expect(sound('bgm_menu').isPlaying).toBe(false);
    expect(sound('bgm_run_base').volume).toBeGreaterThan(0);
    expect(sound('bgm_run_heat6').isPlaying).toBe(true);
    expect(sound('bgm_run_heat6').volume).toBe(0);
  });

  it('keeps the layers in time when the run track returns during its fade', () => {
    const { music, sound, tap, run } = setup();
    tap();
    music.play('run');
    run(1000);
    music.play(null);
    run(100);
    music.play('run');
    run(1000);
    for (const key of ['bgm_run_base', 'bgm_run_heat6', 'bgm_run_heat12']) {
      expect(sound(key).starts).toBe(1);
    }
  });

  it('holds its place and starts nothing new while held', () => {
    const { music, sound, tap, run } = setup();
    tap();
    music.play('menu');
    run(1000);
    music.setHeld(true);
    run(1000);
    expect(sound('bgm_menu').isPlaying).toBe(false);
    music.setHeld(false);
    expect(sound('bgm_menu').isPlaying).toBe(true);
    expect(sound('bgm_menu').starts).toBe(1);
  });
});
