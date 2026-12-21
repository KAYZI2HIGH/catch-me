import type { SimState } from '../core/state';
import { TUNING } from '../core/tuning';

/** First-run tutorial step (GDD §10.4), 1 to 4, or 0 when nothing is shown. */
export type TutorialStep = 0 | 1 | 2 | 3 | 4;

/** Seconds of the run that each early prompt stays up. */
const DROP_PROMPT_UNTIL_S = 5;
const BLOCK_PROMPT_UNTIL_S = 15;

export function tutorialStep(state: SimState): TutorialStep {
  if (!state.tutorialActive) return 0;
  if (state.status === 'bust_hold' && state.busts === 0) return 4;
  if (state.busts > 0) return 0;
  // Once Bruno is on screen.
  if (state.gapM <= TUNING.CHASER_VISIBLE_GAP_M) return 3;
  if (state.clockS <= DROP_PROMPT_UNTIL_S) return 1;
  if (state.clockS <= BLOCK_PROMPT_UNTIL_S) return 2;
  return 0;
}

/** The line for a step; step 1 is worded for the player's input (GDD §10.6). */
export function tutorialPrompt(step: TutorialStep, dropPrompt: string): string {
  switch (step) {
    case 1:
      return dropPrompt;
    case 2:
      return 'Block his lane!';
    case 3:
      return 'Chef Bruno is closing in!';
    case 4:
      return 'Bust! Keep it going.';
    default:
      return '';
  }
}
