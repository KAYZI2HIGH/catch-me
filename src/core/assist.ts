import { TUNING } from './tuning';

/** GDD §7.13: the assist applies after 2 consecutive runs shorter than 60 s. Never shown. */
export function isHiddenAssistDue(consecutiveShortRuns: number): boolean {
  return consecutiveShortRuns >= TUNING.HIDDEN_ASSIST_STREAK;
}

/** Streak after a finished run: a short run extends it, any other run resets it. */
export function nextShortRunStreak(consecutiveShortRuns: number, runDurationS: number): number {
  return runDurationS < TUNING.HIDDEN_ASSIST_SHORT_RUN_S ? consecutiveShortRuns + 1 : 0;
}
