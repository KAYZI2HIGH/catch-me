import type Phaser from 'phaser';
import type { RunSummary } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { formatNumber } from '../copy';
import { ASSET_KEYS, PALETTE } from '../keys';
import { CREAM_HEX, flatText, GOLD_HEX, INK_HEX, panel, text } from './kit';
import { bob, countUp, popIn, stamp } from './motion';
import { TYPE } from './theme';

/** The thief and "He got away!"; `opening` plays the pop once per visit. */
export function escapeTitle(scene: Phaser.Scene, x: number, y: number, opening: boolean): void {
  bob(scene, scene.add.image(x + 70, y + 70, ASSET_KEYS.THIEF_JUMP), 8, 600);
  const title = text(scene, x + 152, y + 54, 'He got away!', TYPE.TITLE, CREAM_HEX, 0);
  if (opening) popIn(scene, title, 0, 0.5);
  const line = `The gap hit ${TUNING.ESCAPE_GAP_M} m.`;
  flatText(scene, x + 152, y + 94, line, TYPE.SMALL, CREAM_HEX, 0);
}

/** Score, best and the three run tiles, 500 by 290. The score counts up when the screen opens. */
export function scoreCard(
  scene: Phaser.Scene,
  run: RunSummary,
  bestScore: number,
  doubled: boolean,
  x: number,
  y: number,
  opening: boolean,
): void {
  const newBest = run.score > bestScore;
  const cx = x + 250;
  panel(scene, x, y, 500, 290, { tape: true });
  flatText(scene, cx, y + 42, 'Score', TYPE.SMALL);
  const color = newBest ? GOLD_HEX : CREAM_HEX;
  const score = flatText(scene, cx, y + 98, formatNumber(run.score), TYPE.HERO, color);
  if (opening) countUp(scene, score, 0, run.score, formatNumber, 700, 120);
  const best = `${newBest ? 'Old best' : 'Best'} ${formatNumber(bestScore)}`;
  flatText(scene, cx, y + 150, best, TYPE.SMALL);
  if (newBest) {
    const badge = panel(scene, 0, 0, 142, 42, { fill: PALETTE.GO, radius: 10 });
    const label = flatText(scene, 71, 21, 'NEW BEST', TYPE.LABEL, INK_HEX);
    const stamped = scene.add.container(x + 413, y + 49).setAngle(6);
    badge.setPosition(0, 0);
    label.setPosition(0, 0);
    stamped.add([badge, label]);
    // Lands as the score finishes counting.
    if (opening) stamp(scene, stamped, 820);
  }
  const tile = (i: number, value: string, label: string, valueColor: string = CREAM_HEX): void => {
    const left = x + 16 + i * 159;
    panel(scene, left, y + 178, 151, 96, { fill: PALETTE.ROAD, radius: 20 });
    flatText(scene, left + 75, y + 212, value, TYPE.BUTTON, valueColor);
    flatText(scene, left + 75, y + 246, label, TYPE.SMALL);
  };
  tile(0, `${formatNumber(run.distanceM)} m`, 'Distance');
  tile(1, `${run.busts}`, 'Busts');
  const coins = run.coins * (doubled ? 2 : 1);
  tile(2, formatNumber(coins), 'Coins', doubled ? GOLD_HEX : CREAM_HEX);
}
