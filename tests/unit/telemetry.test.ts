import { describe, expect, it, vi } from 'vitest';
import { toRunSummary } from '../../src/core/sim';
import { createInitialState } from '../../src/core/state';
import type { EventData } from '../../src/platform/PlatformAdapter';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { SAMPLE_ACTIVE_MS, TARGET_FPS, Telemetry } from '../../src/view/telemetry';

function setup() {
  const sent: Array<[string, EventData]> = [];
  let now = 1000;
  const clock = { now: () => now };
  const telemetry = new Telemetry((name, data) => sent.push([name, data]), clock);
  return { sent, telemetry, advance: (ms: number) => (now += ms) };
}

/** Plays `count` frames of `ms` each, moving the wall clock with them. */
function play(t: ReturnType<typeof setup>, count: number, ms: number): void {
  for (let i = 0; i < count; i++) {
    t.advance(ms);
    t.telemetry.frame(ms);
  }
}

function flatValues(data: EventData): boolean {
  return Object.values(data).every((v) => ['string', 'number', 'boolean'].includes(typeof v));
}

describe('run events', () => {
  it('reports a run start, the first bust and the end with bounded flat data', () => {
    const t = setup();
    const state = { ...createInitialState(7, { tutorialActive: true }), clockS: 41.6, busts: 1 };
    t.telemetry.runStarted(1, true);
    t.telemetry.firstBust(state);
    const ended = { ...state, keyRevivesUsed: 1 };
    t.telemetry.runEnded(toRunSummary(ended), ended, 'escaped', 1);
    expect(t.sent.map(([name]) => name)).toEqual(['run_started', 'first_bust', 'run_ended']);
    expect(t.sent[0]?.[1]).toEqual({ run_number: 1, tutorial: true });
    expect(t.sent[1]?.[1]).toEqual({ time_s: 42, tutorial: true });
    expect(t.sent[2]?.[1]).toMatchObject({ outcome: 'escaped', busts: 1, revived: true });
    expect(t.sent.every(([, data]) => flatValues(data))).toBe(true);
  });

  it('counts a countdown bust as time zero', () => {
    const t = setup();
    t.telemetry.firstBust({ ...createInitialState(1), clockS: -2 });
    expect(t.sent[0]?.[1]).toMatchObject({ time_s: 0 });
  });

  it('is silent on an adapter without analytics', () => {
    const telemetry = Telemetry.for(new MockPlatformAdapter(), { now: () => 0 });
    expect(() => telemetry.runStarted(1, false)).not.toThrow();
  });
});

describe('performance_sample', () => {
  it('sends one sample per 30 s of gameplay, in the guide format', () => {
    const t = setup();
    t.telemetry.frame(16); // first frame after start is a gap, not a frame
    play(t, 1799, 1000 / 60);
    expect(t.sent).toHaveLength(0);
    play(t, 2, 1000 / 60);
    expect(t.sent).toHaveLength(1);
    const [name, data] = t.sent[0] ?? ['', {}];
    expect(name).toBe('performance_sample');
    expect(data).toMatchObject({ target_fps: TARGET_FPS, frame_count: 1800, fps_avg: 60 });
    expect(data.active_ms).toBeGreaterThanOrEqual(SAMPLE_ACTIVE_MS);
    for (const key of [
      'window_ms',
      'fps_p10',
      'frame_time_p50_ms',
      'frame_time_p95_ms',
      'frame_time_p99_ms',
      'frame_time_max_ms',
      'frames_over_50ms',
      'frames_over_100ms',
      'frames_over_250ms',
      'frames_over_500ms',
      'frames_over_1000ms',
      'game_version',
    ]) {
      expect(data, key).toHaveProperty(key);
    }
    expect(flatValues(data)).toBe(true);
  });

  it('counts stutters in the window and resets them for the next one', () => {
    const t = setup();
    t.telemetry.frame(16);
    play(t, 10, 120);
    play(t, 2, 600);
    play(t, Math.ceil((SAMPLE_ACTIVE_MS - 2400) / 20), 20);
    expect(t.sent[0]?.[1]).toMatchObject({
      frames_over_50ms: 12,
      frames_over_100ms: 12,
      frames_over_250ms: 2,
      frames_over_500ms: 2,
      frames_over_1000ms: 0,
      frame_time_max_ms: 600,
    });
    play(t, Math.ceil(SAMPLE_ACTIVE_MS / 20) + 1, 20);
    expect(t.sent[1]?.[1]).toMatchObject({ frames_over_50ms: 0, frame_time_max_ms: 20 });
  });

  it('never turns a pause or a hidden tab into a frozen frame', () => {
    const t = setup();
    t.telemetry.frame(16);
    play(t, 100, 20);
    t.telemetry.interrupt();
    t.advance(60_000);
    t.telemetry.frame(60_000); // the frame that spans the gap
    play(t, Math.ceil((SAMPLE_ACTIVE_MS - 2000) / 20), 20);
    const data = t.sent[0]?.[1];
    expect(data).toMatchObject({ frame_time_max_ms: 20, frames_over_1000ms: 0 });
    // Wall-clock window covers the gap; active time does not.
    expect(Number(data?.window_ms)).toBeGreaterThan(Number(data?.active_ms) + 50_000);
  });

  it('keeps no frame times per frame beyond its fixed buffers', () => {
    const send = vi.fn();
    const telemetry = new Telemetry(send, { now: () => 0 });
    telemetry.frame(16);
    for (let i = 0; i < 20_000; i++) telemetry.frame(1); // 240 Hz-plus overflow
    expect(send).not.toHaveBeenCalled();
    for (let i = 0; i < 10_001; i++) telemetry.frame(1);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[1]).toMatchObject({ frame_count: 30_000 });
  });
});
