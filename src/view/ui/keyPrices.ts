import type Phaser from 'phaser';
import { TUNING } from '../../core/tuning';
import { CREAM_HEX, flatText, panel } from './kit';
import { TYPE } from './theme';

/** What each revive of this run costs, with the next one marked. */
export function drawKeyPrices(
  scene: Phaser.Scene,
  used: number,
  color: string,
  x: number,
  cy: number,
): void {
  const prices = TUNING.REVIVE_KEY_PRICES;
  for (let i = 0; i < prices.length; i++) {
    const cx = x + i * 36;
    // The last price stays for every revive after it.
    const next = i === Math.min(used, prices.length - 1);
    if (next) panel(scene, cx - 16, cy - 18, 32, 36, { radius: 10 });
    flatText(scene, cx, cy, `${prices[i]}`, TYPE.LABEL, next ? CREAM_HEX : color);
  }
}
