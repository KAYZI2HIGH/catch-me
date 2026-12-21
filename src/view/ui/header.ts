import type Phaser from 'phaser';
import { PALETTE, SFX_KEYS, UI_KEYS } from '../keys';
import type { ViewFrame } from '../viewport';
import { columns } from './columns';
import { balanceChip, button, CREAM_HEX, text } from './kit';
import { TYPE } from './theme';

/** Back button, title and coin balance (Missions, Shop, Settings), across all columns. */
export function screenHeader(
  scene: Phaser.Scene,
  frame: ViewFrame,
  title: string,
  onBack: () => void,
  coins?: string,
): void {
  const { leftX, endX } = columns(frame);
  const cy = frame.top + frame.safeTop + 56;
  backButton(scene, leftX, cy, onBack);
  text(scene, leftX + 78, cy, title, TYPE.TITLE, CREAM_HEX, 0);
  if (coins !== undefined) balanceChip(scene, endX, cy, UI_KEYS.COIN, coins, 'right');
}

export function backButton(scene: Phaser.Scene, x: number, cy: number, onBack: () => void): void {
  button(
    scene,
    x + 32,
    cy,
    64,
    64,
    { icon: UI_KEYS.BACK, iconSize: 44, fill: PALETTE.UI_PANEL, sfx: SFX_KEYS.UI_BACK },
    onBack,
  );
}
