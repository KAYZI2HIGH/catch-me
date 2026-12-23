import Phaser from 'phaser';
import { PALETTE, UI_KEYS } from '../keys';
import { fillBar, shimmer } from './motion';
import { TYPE, textStyle } from './theme';

/** Shared pieces of the meta screens, built in code from the design tokens (canvas boards 2 to 11). */
export const INK = PALETTE.UI_PANEL;
export const INK_HEX = PALETTE.UI_PANEL_HEX;
export const CREAM_HEX = PALETTE.UI_TEXT_HEX;
export const GOLD_HEX = '#FFC93C';
export const CREAM_GLYPHS: ReadonlySet<string> = new Set([
  UI_KEYS.PLAY,
  UI_KEYS.SOUND_ON,
  UI_KEYS.SOUND_OFF,
  UI_KEYS.SETTINGS,
]);
export const LIGHT_FILLS: ReadonlySet<number> = new Set([PALETTE.VAN_YELLOW, PALETTE.UI_TEXT]);
/** Button outline, drawn inside the button's size. */
export const EDGE = 6;
const TAPE_STEP = 28;
const TAPE_H = 12;
/** Display type without its outline, for text that sits on a panel or button. */
const FLAT = { strokeThickness: 0 } as const;

type Token = (typeof TYPE)[keyof typeof TYPE];

export function setScreenName(scene: Phaser.Scene, name: string): void {
  scene.game.canvas.setAttribute('aria-label', `Catch Me: ${name}`);
}

export function text(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  token: Token,
  color: string = CREAM_HEX,
  originX = 0.5,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, value, textStyle(token, color, extra)).setOrigin(originX, 0.5);
}

/** Like `text`, without the ink outline. */
export function flatText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  token: Token,
  color: string = CREAM_HEX,
  originX = 0.5,
  size?: number,
): Phaser.GameObjects.Text {
  return text(scene, x, y, value, token, color, originX, {
    ...FLAT,
    ...(size === undefined ? {} : { fontSize: `${size}px` }),
  });
}

/** Rounded box placed by its top-left corner. */
export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  options: { fill?: number; radius?: number; tape?: boolean; stroke?: number } = {},
): Phaser.GameObjects.Rectangle {
  const box = scene.add
    .rectangle(x + w / 2, y + h / 2, w, h, options.fill ?? INK)
    .setRounded(options.radius ?? 28);
  if (options.stroke !== undefined) box.setStrokeStyle(6, options.stroke);
  if (options.tape) {
    // Kerb tape, inset so it clears the rounded corners.
    const inset = 20;
    const usable = w - inset * 2;
    const count = Math.floor(usable / TAPE_STEP);
    const step = usable / count;
    for (let i = 0; i < count; i++) {
      const color = i % 2 === 0 ? PALETTE.CHASER_RED : PALETTE.UI_TEXT;
      scene.add.rectangle(x + inset + step * (i + 0.5), y + TAPE_H / 2, step, TAPE_H, color);
    }
  }
  return box;
}

export function icon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  size: number,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, key).setDisplaySize(size, size);
}

export function progressBar(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  color: number,
  /** Grows the fill from this ratio when the screen opens. */
  fromRatio?: number,
): void {
  panel(scene, x, y, w, h, { fill: PALETTE.ROAD, radius: h / 2 });
  const inner = h - 10;
  const widthAt = (r: number): number => (w - 10) * Phaser.Math.Clamp(r, 0, 1);
  const fillW = widthAt(ratio);
  if (fillW <= 0) return;
  // Never narrower than its own round ends.
  const fill = scene.add
    .rectangle(x + 5, y + h / 2, Math.max(inner, fillW), inner, color)
    .setOrigin(0, 0.5)
    .setRounded(inner / 2);
  if (fromRatio !== undefined) fillBar(scene, fill, Math.max(inner, widthAt(fromRatio)), 120);
}

/** Coin or key balance pill; returns its right edge. */
export function balanceChip(
  scene: Phaser.Scene,
  anchorX: number,
  y: number,
  key: string,
  value: string,
  align: 'left' | 'right',
): number {
  const label = flatText(scene, 0, y, value, TYPE.LABEL, CREAM_HEX, 0);
  const w = label.width + 64;
  const left = align === 'left' ? anchorX : anchorX - w;
  panel(scene, left, y - 25, w, 50, { radius: 25 });
  const glyph = icon(scene, left + 27, y, key, 32);
  label.setX(left + 48);
  shimmer(scene, glyph);
  scene.children.bringToTop(label);
  return left + w;
}

export { button, buttonsOf, forgetButtons, type ButtonOptions, type UiButton } from './button';
