import type Phaser from 'phaser';
import { PALETTE } from '../keys';
import { keyCap } from './keyCap';
import { CREAM_HEX, flatText, panel } from './kit';
import { TYPE } from './theme';

/** Keys of one row; words between them ("or", "to") are plain text. */
type Row = readonly [keys: readonly string[], does: string];

const WORDS: ReadonlySet<string> = new Set(['or', 'to']);
const ROW_H = 56;
const ROW_GAP = 8;

function runRows(pause: string): readonly Row[] {
  return [
    [['A', 'S', 'D', 'or', '←', '↓', '→'], 'Drop'],
    [['1', 'to', '6'], 'Pick obstacle'],
    [['Space'], 'Power-up'],
    [['P'], pause],
    [['M'], 'Sound'],
  ];
}

const MENU_ROWS: readonly Row[] = [
  [['↑', '↓', 'or', 'Tab'], 'Move'],
  [['Enter', 'or', 'Space'], 'Press'],
  [['Backspace'], 'Back'],
];

/** Draws the rows and returns the lower edge of the last one. */
function drawRows(
  scene: Phaser.Scene,
  rows: readonly Row[],
  x: number,
  top: number,
  w: number,
): number {
  let y = top;
  for (const [keys, does] of rows) {
    const cy = y + ROW_H / 2;
    panel(scene, x, y, w, ROW_H, { fill: PALETTE.ROAD, radius: 16 });
    let at = x + 16;
    for (const key of keys) {
      if (WORDS.has(key)) {
        at += flatText(scene, at, cy, key, TYPE.SMALL, CREAM_HEX, 0).width + 6;
      } else {
        const cap = keyCap(scene, 0, cy, key);
        cap.root.setX(at + cap.w / 2);
        at += cap.w + 6;
      }
    }
    flatText(scene, x + w - 16, cy, does, TYPE.SMALL, CREAM_HEX, 1);
    y += ROW_H + ROW_GAP;
  }
  return y - ROW_GAP;
}

export const PAUSE_CONTROLS = { w: 466, h: 436 } as const;

/** Keys of a run, beside the pause panel. */
export function drawPauseControls(scene: Phaser.Scene, x: number, y: number): void {
  const { w, h } = PAUSE_CONTROLS;
  panel(scene, x, y, w, h, { tape: true, stroke: PALETTE.ROAD });
  flatText(scene, x + 26, y + 70, 'Controls', TYPE.BUTTON, CREAM_HEX, 0, 30);
  drawRows(scene, runRows('Resume'), x + 23, y + 100, w - 46);
}

export const SETTINGS_CONTROLS_H = 648;

/** Every key, on Settings. */
export function drawAllControls(scene: Phaser.Scene, x: number, y: number): void {
  panel(scene, x, y, 500, SETTINGS_CONTROLS_H);
  flatText(scene, x + 20, y + 42, 'Controls', TYPE.BUTTON, CREAM_HEX, 0, 30);
  const end = drawRows(scene, runRows('Pause'), x + 20, y + 70, 460);
  flatText(scene, x + 20, end + 25, 'In menus', TYPE.LABEL, CREAM_HEX, 0, 22);
  drawRows(scene, MENU_ROWS, x + 20, end + 50, 460);
}
