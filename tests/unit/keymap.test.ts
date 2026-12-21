import { describe, expect, it } from 'vitest';
import { menuKey, moveFocus, runKey } from '../../src/view/input/keymap';

const press = (key: string, code = '', shiftKey = false) => ({ key, code, shiftKey });

describe('keys during a run (GDD §10.6)', () => {
  it('drops with A, S, D or the arrows', () => {
    const lanes = ['a', 's', 'd', 'A', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map((key) =>
      runKey(press(key)),
    );
    expect(lanes).toEqual([0, 1, 2, 0, 0, 1, 2].map((lane) => ({ kind: 'lane', lane })));
  });

  it('picks tray slots by digit, numpad, or position on layouts that shift digits', () => {
    expect(runKey(press('1', 'Digit1'))).toEqual({ kind: 'slot', index: 0 });
    expect(runKey(press('6', 'Numpad6'))).toEqual({ kind: 'slot', index: 5 });
    expect(runKey(press('&', 'Digit1'))).toEqual({ kind: 'slot', index: 0 });
    expect(runKey(press('7', 'Digit7'))).toBeNull();
  });

  it('never reacts to Esc, in a run or in a menu', () => {
    expect(runKey(press('Escape', 'Escape'))).toBeNull();
    expect(menuKey(press('Escape', 'Escape'))).toBeNull();
  });

  it('leaves Enter, Tab and Backspace to the menus', () => {
    for (const key of ['Enter', 'Tab', 'Backspace', 'ArrowUp']) {
      expect(runKey(press(key))).toBeNull();
      expect(menuKey(press(key))).not.toBeNull();
    }
  });
});

describe('moving the focus', () => {
  // Game Over in two columns: three offers, then Run again and Menu side by side.
  const buttons = [
    { x: 544, y: 300 },
    { x: 544, y: 420 },
    { x: 544, y: 540 },
    { x: 453, y: 660 },
    { x: 709, y: 660 },
  ];

  it('follows the drawing order with Tab, and wraps', () => {
    expect(moveFocus(3, buttons, 'next')).toBe(4);
    expect(moveFocus(4, buttons, 'next')).toBe(0);
    expect(moveFocus(0, buttons, 'previous')).toBe(4);
  });

  it('goes to the nearest button with the arrows, and stays at an edge', () => {
    expect(moveFocus(3, buttons, 'right')).toBe(4);
    expect(moveFocus(4, buttons, 'left')).toBe(3);
    expect(moveFocus(3, buttons, 'up')).toBe(2);
    expect(moveFocus(2, buttons, 'down')).toBe(3);
    expect(moveFocus(0, buttons, 'up')).toBe(0);
    expect(moveFocus(4, buttons, 'down')).toBe(4);
  });

  it('copes with a screen without buttons', () => {
    expect(moveFocus(0, [], 'next')).toBe(0);
  });
});
