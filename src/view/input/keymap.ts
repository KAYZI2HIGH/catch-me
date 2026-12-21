import type { Lane } from '../../core/state';

/** GDD §10.6. `Esc` is left out on purpose: browsers keep it for leaving full screen. */
export type RunKey =
  | { kind: 'lane'; lane: Lane }
  | { kind: 'slot'; index: number }
  | { kind: 'powerUp' }
  | { kind: 'pause' }
  | { kind: 'mute' };

export type MenuKey =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'next'
  | 'previous'
  | 'enter'
  | 'space'
  | 'back'
  | 'resume'
  | 'mute';

/** The parts of a KeyboardEvent the maps need. */
export interface KeyPress {
  readonly key: string;
  readonly code: string;
  readonly shiftKey: boolean;
}

const LANES: Readonly<Record<string, Lane>> = {
  a: 0,
  s: 1,
  d: 2,
  arrowleft: 0,
  arrowdown: 1,
  arrowright: 2,
};

/** Letters go by what the key says, to match the hints on any keyboard layout. */
export function runKey({ key, code }: KeyPress): RunKey | null {
  const name = key.toLowerCase();
  const lane = LANES[name];
  if (lane !== undefined) return { kind: 'lane', lane };
  // By position too: some layouts need Shift to type a digit.
  const digit = /^(?:Digit|Numpad)([1-6])$/.exec(code)?.[1] ?? /^[1-6]$/.exec(name)?.[0];
  if (digit !== undefined) return { kind: 'slot', index: Number(digit) - 1 };
  if (name === ' ') return { kind: 'powerUp' };
  if (name === 'p') return { kind: 'pause' };
  if (name === 'm') return { kind: 'mute' };
  return null;
}

const MENU_KEYS: Readonly<Record<string, MenuKey>> = {
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  enter: 'enter',
  ' ': 'space',
  backspace: 'back',
  p: 'resume',
  m: 'mute',
};

export function menuKey({ key, shiftKey }: KeyPress): MenuKey | null {
  const name = key.toLowerCase();
  if (name === 'tab') return shiftKey ? 'previous' : 'next';
  return MENU_KEYS[name] ?? null;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

const STEP: Partial<Record<MenuKey, Point>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * Which button a menu key moves to: `Tab` follows the drawing order and wraps; an arrow goes to the
 * nearest button that way, counting sideways distance double, or stays where it is.
 */
export function moveFocus(at: number, buttons: readonly Point[], key: MenuKey): number {
  const count = buttons.length;
  if (count === 0) return 0;
  if (key === 'next') return (at + 1) % count;
  if (key === 'previous') return (at - 1 + count) % count;
  const step = STEP[key];
  const from = buttons[at];
  if (!step || !from) return at;
  let best = at;
  let bestCost = Infinity;
  buttons.forEach((to, i) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const ahead = dx * step.x + dy * step.y;
    const aside = Math.abs(dx * step.y) + Math.abs(dy * step.x);
    if (i === at || ahead <= 1) return;
    const cost = ahead + aside * 2;
    if (cost < bestCost) {
      best = i;
      bestCost = cost;
    }
  });
  return best;
}
