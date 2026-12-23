import type { RunSummary, SimState } from '../core/state';
import type { EventData, PlatformAdapter } from '../platform/PlatformAdapter';
import { GAME_VERSION } from '../version';

/**
 * Run events and frame-rate samples for the publisher (DECISIONS 2026-12-23). The Bridge already
 * reports sessions, ads and playtime, so these cover only what the game alone knows. Names and
 * values stay bounded: nothing from the player, no per-level event names.
 */
export const TARGET_FPS = 60;
/** One frame-rate sample per this much active gameplay (Playgama telemetry guide). */
export const SAMPLE_ACTIVE_MS = 30_000;
/** Room for 30 s at 240 Hz; frames past it still count, only their times are not kept. */
const MAX_FRAMES = 8192;
const STUTTER_MS = [50, 100, 250, 500, 1000] as const;

export type RunOutcome = 'escaped' | 'quit';

export interface TelemetryClock {
  now(): number;
}

export class Telemetry {
  private readonly frames = new Float32Array(MAX_FRAMES);
  private readonly sorted = new Float32Array(MAX_FRAMES);
  private frameCount = 0;
  private activeMs = 0;
  private maxMs = 0;
  private windowStart = -1;
  /** The first frame after a gap (hidden tab, pause, ad) measures the gap, not a frame. */
  private skipNext = true;

  constructor(
    private readonly send: (name: string, data: EventData) => void,
    private readonly clock: TelemetryClock,
  ) {}

  static for(adapter: PlatformAdapter, clock: TelemetryClock): Telemetry {
    return new Telemetry((name, data) => adapter.trackEvent?.(name, data), clock);
  }

  runStarted(runNumber: number, tutorial: boolean): void {
    this.send('run_started', { run_number: runNumber, tutorial });
  }

  firstBust(state: SimState): void {
    this.send('first_bust', {
      time_s: Math.round(Math.max(0, state.clockS)),
      tutorial: state.tutorialActive,
    });
  }

  runEnded(run: RunSummary, state: SimState, outcome: RunOutcome, runNumber: number): void {
    this.send('run_ended', {
      run_number: runNumber,
      outcome,
      duration_s: Math.round(run.durationS),
      distance_m: Math.round(run.distanceM),
      busts: run.busts,
      heat_max: run.heatMax,
      revived: state.adReviveUsed || state.keyRevivesUsed > 0,
      tutorial: state.tutorialActive,
    });
  }

  /** Call for every frame of visible, unpaused gameplay. Allocates nothing until a sample is due. */
  frame(deltaMs: number): void {
    if (this.skipNext) {
      this.skipNext = false;
      if (this.windowStart < 0) this.windowStart = this.clock.now();
      return;
    }
    if (this.frameCount < MAX_FRAMES) this.frames[this.frameCount] = deltaMs;
    this.frameCount += 1;
    this.activeMs += deltaMs;
    if (deltaMs > this.maxMs) this.maxMs = deltaMs;
    if (this.activeMs >= SAMPLE_ACTIVE_MS) this.flush();
  }

  /** Gameplay stopped (pause, ad, hidden tab, leaving the run); the next frame starts fresh. */
  interrupt(): void {
    this.skipNext = true;
  }

  private flush(): void {
    const kept = Math.min(this.frameCount, MAX_FRAMES);
    const times = this.sorted.subarray(0, kept);
    times.set(this.frames.subarray(0, kept));
    times.sort();
    const at = (q: number): number => times[Math.min(kept - 1, Math.floor(q * kept))] ?? 0;
    const round1 = (n: number): number => Math.round(n * 10) / 10;
    const data: Record<string, number | string> = {
      target_fps: TARGET_FPS,
      window_ms: Math.round(this.clock.now() - this.windowStart),
      active_ms: Math.round(this.activeMs),
      frame_count: this.frameCount,
      fps_avg: round1((this.frameCount * 1000) / this.activeMs),
      // The slowest tenth of frames sets the 10th percentile of frame rate.
      fps_p10: round1(1000 / Math.max(1, at(0.9))),
      frame_time_p50_ms: round1(at(0.5)),
      frame_time_p95_ms: round1(at(0.95)),
      frame_time_p99_ms: round1(at(0.99)),
      frame_time_max_ms: round1(this.maxMs),
      game_version: GAME_VERSION,
    };
    for (const limit of STUTTER_MS) {
      let over = 0;
      for (let i = kept - 1; i >= 0 && (times[i] ?? 0) > limit; i--) over += 1;
      data[`frames_over_${limit}ms`] = over;
    }
    this.send('performance_sample', data);
    this.frameCount = 0;
    this.activeMs = 0;
    this.maxMs = 0;
    this.windowStart = this.clock.now();
  }
}
