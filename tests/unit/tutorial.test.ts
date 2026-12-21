import { describe, expect, it } from 'vitest';
import { createInitialState, type SimState } from '../../src/core/state';
import { TUNING } from '../../src/core/tuning';
import { tutorialPrompt, tutorialStep } from '../../src/view/tutorial';

function at(patch: Partial<SimState>): SimState {
  return { ...createInitialState(1, { tutorialActive: true }), status: 'running', ...patch };
}

describe('tutorial steps (GDD §10.4)', () => {
  it('shows nothing outside the first run', () => {
    expect(tutorialStep({ ...at({ clockS: 1 }), tutorialActive: false })).toBe(0);
  });

  it('teaches the drop first, from the countdown on, then blocking', () => {
    expect(tutorialStep(at({ status: 'countdown', clockS: -0.5 }))).toBe(1);
    expect(tutorialStep(at({ clockS: 4 }))).toBe(1);
    expect(tutorialStep(at({ clockS: 10 }))).toBe(2);
    expect(tutorialStep(at({ clockS: 20 }))).toBe(0);
  });

  it('warns while Bruno is on screen, whatever the time', () => {
    const gapM = TUNING.CHASER_VISIBLE_GAP_M;
    expect(tutorialStep(at({ clockS: 3, gapM }))).toBe(3);
    expect(tutorialStep(at({ clockS: 30, gapM }))).toBe(3);
  });

  it('celebrates the first bust, then goes quiet', () => {
    expect(tutorialStep(at({ status: 'bust_hold', busts: 0, clockS: 30 }))).toBe(4);
    expect(tutorialStep(at({ busts: 1, clockS: 3, gapM: 2 }))).toBe(0);
  });

  it('words each step, the first for the player’s input', () => {
    expect(tutorialPrompt(1, 'Press A, S or D')).toBe('Press A, S or D');
    expect(tutorialPrompt(2, '')).toBe('Block his lane!');
    expect(tutorialPrompt(3, '')).toBe('Chef Bruno is closing in!');
    expect(tutorialPrompt(4, '')).toBe('Bust! Keep it going.');
    expect(tutorialPrompt(0, 'Tap the road to drop.')).toBe('');
  });
});
