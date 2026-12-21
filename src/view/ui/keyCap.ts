import Phaser from 'phaser';
import { PALETTE, UI_KEYS } from '../keys';
import { displayStyle } from './theme';

export type CapLook = 'normal' | 'pressed' | 'disabled' | 'quiet';

const LOOKS: Record<CapLook, { fill: number; ink: number; inkHex: string }> = {
  normal: { fill: PALETTE.UI_TEXT, ink: PALETTE.UI_PANEL, inkHex: PALETTE.UI_PANEL_HEX },
  pressed: { fill: PALETTE.VAN_YELLOW, ink: PALETTE.UI_PANEL, inkHex: PALETTE.UI_PANEL_HEX },
  disabled: { fill: PALETTE.ROAD, ink: PALETTE.UI_TEXT, inkHex: PALETTE.UI_TEXT_HEX },
  quiet: { fill: PALETTE.UI_PANEL, ink: PALETTE.UI_TEXT, inkHex: PALETTE.UI_TEXT_HEX },
};
/** Arrow keys are drawn, with the icon that points up turned this far. */
const ARROWS: Readonly<Record<string, number>> = { '↑': 0, '→': 90, '↓': 180, '←': -90 };
const PAD = 12;

export interface KeyCap {
  readonly root: Phaser.GameObjects.Container;
  readonly w: number;
  setLook(look: CapLook): void;
}

/** A keyboard key as drawn on the hint boards: a hint, never a button. Centred on x, y. */
export function keyCap(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  look: CapLook = 'normal',
  size: { w: number; h: number } = { w: 40, h: 40 },
): KeyCap {
  const turn = ARROWS[label];
  const word =
    turn === undefined
      ? scene.add.text(0, 0, label, displayStyle(20, PALETTE.UI_PANEL_HEX)).setOrigin(0.5)
      : null;
  const arrow =
    turn === undefined
      ? null
      : scene.add.image(0, 0, UI_KEYS.ARROW).setDisplaySize(26, 26).setAngle(turn);
  const w = word && word.width > 16 ? Math.max(size.w, word.width + PAD * 2) : size.w;
  const small = size.h < 40;
  const edge = small ? 3 : 4;
  const ledge = small ? 6 : 8;
  const faceY = (edge - ledge) / 2;
  const base = scene.add.rectangle(0, 0, w, size.h, PALETTE.UI_PANEL).setRounded(12);
  const face = scene.add
    .rectangle(0, faceY, w - edge * 2, size.h - edge - ledge, PALETTE.UI_TEXT)
    .setRounded(8);
  let shown: CapLook | null = null;
  const setLook = (next: CapLook): void => {
    if (next === shown) return;
    shown = next;
    const { fill, ink, inkHex } = LOOKS[next];
    const at = faceY + (next === 'pressed' ? ledge / 2 : 0);
    face.setFillStyle(fill).setY(at);
    word?.setColor(inkHex).setY(at);
    arrow?.setTint(ink).setTintMode(Phaser.TintModes.FILL).setY(at);
  };
  setLook(look);
  const parts: Phaser.GameObjects.GameObject[] = [base, face];
  if (word) parts.push(word);
  if (arrow) parts.push(arrow);
  return { root: scene.add.container(x, y, parts), w, setLook };
}
