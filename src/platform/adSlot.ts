import type { RewardedState } from './bridgeTypes';
import type { AdResult } from './PlatformAdapter';

/** An ad that has not opened by now is given up, so a silent SDK cannot freeze the screen. */
export const AD_OPEN_TIMEOUT_MS = 10_000;
/** Some portals may report `rewarded` just after `closed`; wait a moment before saying no. */
export const LATE_REWARD_MS = 250;

/** Turns the SDK's stream of ad states into one AdResult per request. */
export class AdSlot {
  private finish: ((result: AdResult) => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private opened = false;
  private rewarded = false;

  constructor(private readonly needsReward: boolean) {}

  /** The SDK can report `failed` inside `show` itself, so the slot listens before calling it. */
  request(show: () => void): Promise<AdResult> {
    if (this.finish) return Promise.resolve('unavailable');
    return new Promise((resolve) => {
      this.finish = resolve;
      this.opened = false;
      this.rewarded = false;
      this.timer = setTimeout(
        () => this.settle(this.rewarded ? 'completed' : 'unavailable'),
        AD_OPEN_TIMEOUT_MS,
      );
      try {
        show();
      } catch {
        this.settle('unavailable');
      }
    });
  }

  onState(state: RewardedState): void {
    if (!this.finish) return;
    if (state === 'opened') {
      this.opened = true;
      clearTimeout(this.timer);
    } else if (state === 'rewarded') {
      // Counted even if it lands in the late window after `closed`; the window settles it.
      this.rewarded = true;
    } else if (state === 'closed') {
      if (!this.needsReward || this.rewarded) {
        this.settle('completed');
      } else {
        clearTimeout(this.timer);
        this.timer = setTimeout(
          () => this.settle(this.rewarded ? 'completed' : 'skipped'),
          LATE_REWARD_MS,
        );
      }
    } else if (state === 'failed') {
      if (this.rewarded) this.settle('completed');
      else this.settle(this.opened ? 'skipped' : 'unavailable');
    }
  }

  private settle(result: AdResult): void {
    clearTimeout(this.timer);
    const finish = this.finish;
    this.finish = null;
    finish?.(result);
  }
}
