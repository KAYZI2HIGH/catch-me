import Phaser from 'phaser';
import { PALETTE, SFX_KEYS, UI_KEYS, type SfxKey } from '../keys';
import { TYPE, textStyle } from './theme';

/** Shared pieces of the meta screens, built in code from the design tokens (canvas boards 2 to 11). */
const INK = PALETTE.UI_PANEL;
export const INK_HEX = PALETTE.UI_PANEL_HEX;
export const CREAM_HEX = PALETTE.UI_TEXT_HEX;
export const GOLD_HEX = '#FFC93C';
const CREAM_GLYPHS: ReadonlySet<string> = new Set([
  UI_KEYS.PLAY,
  UI_KEYS.SOUND_ON,
  UI_KEYS.SOUND_OFF,
  UI_KEYS.SETTINGS,
]);
const LIGHT_FILLS: ReadonlySet<number> = new Set([PALETTE.VAN_YELLOW, PALETTE.UI_TEXT]);
/** Button outline, drawn inside the button's size. */
const EDGE = 6;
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
): void {
  panel(scene, x, y, w, h, { fill: PALETTE.ROAD, radius: h / 2 });
  const inner = h - 10;
  const fillW = (w - 10) * Phaser.Math.Clamp(ratio, 0, 1);
  if (fillW <= 0) return;
  // Never narrower than its own round ends.
  panel(scene, x + 5, y + 5, Math.max(inner, fillW), inner, { fill: color, radius: inner / 2 });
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
  icon(scene, left + 27, y, key, 32);
  label.setX(left + 48);
  scene.children.bringToTop(label);
  return left + w;
}

export interface UiButton {
  readonly root: Phaser.GameObjects.Container;
  readonly w: number;
  readonly h: number;
  readonly radius: number;
  /** Where the keyboard starts on this screen. */
  readonly focusFirst: boolean;
  isVisible(): boolean;
  setVisible(visible: boolean): void;
  /** What a tap does, sound included; also used by the keyboard. */
  press(): void;
}

/** Buttons of each scene in drawing order, which is also the order `Tab` follows. */
const sceneButtons = new WeakMap<Phaser.Scene, UiButton[]>();

export function buttonsOf(scene: Phaser.Scene): readonly UiButton[] {
  return sceneButtons.get(scene) ?? [];
}

/** Call before a scene draws its screen again. */
export function forgetButtons(scene: Phaser.Scene): void {
  sceneButtons.set(scene, []);
}

export interface ButtonOptions {
  label?: string;
  /** Small second line. */
  note?: string;
  icon?: string;
  iconSize?: number;
  fill?: number;
  color?: string;
  fontSize?: number;
  radius?: number;
  stroke?: number;
  /** Icon and text start at the left, leaving room at the right. */
  alignLeft?: boolean;
  focusFirst?: boolean;
  /** Plays on tap; back and menu buttons pass `ui_back`. Global mute silences it when needed. */
  sfx?: SfxKey;
}

/** Yellow buttons carry a lighter line under their top edge. */
const SHINE_H = 6;
const LIFT_PX = 4;

/** Frame of each scene's last tap. A scene change waits for the next frame, so one tap per frame. */
const lastTapFrame = new WeakMap<Phaser.Scene, number>();

/**
 * Centred button with an optional icon left of its label. Only a press that began on the button
 * counts: a finger still down from the previous screen must not press what appears under it.
 */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  options: ButtonOptions,
  onTap: () => void,
): UiButton {
  const color = options.color ?? INK_HEX;
  const fill = options.fill ?? PALETTE.VAN_YELLOW;
  const radius = options.radius ?? Math.min(24, h / 2);
  const stroke = options.stroke ?? INK;
  const box = scene.add
    .rectangle(0, 0, w - EDGE, h - EDGE, fill)
    .setRounded(Math.max(0, radius - EDGE / 2))
    .setStrokeStyle(EDGE, stroke);
  // Under a mouse the button lifts off this flat ledge.
  const ledge = scene.add.rectangle(0, LIFT_PX, w, h, INK).setRounded(radius).setVisible(false);
  const parts: Phaser.GameObjects.GameObject[] = [ledge, box];
  if (fill === PALETTE.VAN_YELLOW && h >= 80) {
    const shineY = -h / 2 + 12 + SHINE_H / 2;
    parts.push(
      scene.add.rectangle(0, shineY, w - 48, SHINE_H, PALETTE.LANE_MARK).setRounded(SHINE_H / 2),
    );
  }
  const iconSize = options.icon ? (options.iconSize ?? 40) : 0;
  const size = options.fontSize ?? TYPE.BUTTON.size;
  const label = options.label
    ? flatText(scene, 0, options.note ? -14 : 0, options.label, TYPE.BUTTON, color, 0, size)
    : null;
  const note = options.note ? flatText(scene, 0, 17, options.note, TYPE.SMALL, color, 0) : null;
  const textW = Math.max(label?.width ?? 0, note?.width ?? 0);
  const gap = iconSize > 0 && textW > 0 ? 12 : 0;
  let cursor = options.alignLeft ? -w / 2 + 24 : -(iconSize + gap + textW) / 2;
  if (options.icon) {
    const glyph = icon(scene, cursor + iconSize / 2, 0, options.icon, iconSize);
    // Board 15: cream glyphs switch to an ink fill on cream and yellow buttons.
    if (CREAM_GLYPHS.has(options.icon) && LIGHT_FILLS.has(fill)) {
      glyph.setTint(INK).setTintMode(Phaser.TintModes.FILL);
    }
    parts.push(glyph);
    cursor += iconSize + gap;
  }
  for (const line of [label, note]) if (line) parts.push(line.setX(cursor));

  const root = scene.add.container(x, y, parts);
  box.setInteractive({ useHandCursor: true });
  let pressed = false;
  let hovered = false;
  const pose = (): void => {
    const lifted = hovered && !pressed;
    root.setScale(pressed ? 0.97 : 1).setY(lifted ? y - LIFT_PX : y);
    ledge.setVisible(lifted);
  };
  const press = (): void => {
    const { frame } = scene.game.loop;
    if (lastTapFrame.get(scene) === frame) return;
    lastTapFrame.set(scene, frame);
    scene.sound.play(options.sfx ?? SFX_KEYS.UI_TAP);
    onTap();
  };
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, (pointer: Phaser.Input.Pointer) => {
    hovered = !pointer.wasTouch;
    pose();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    pressed = true;
    pose();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    pressed = false;
    hovered = false;
    pose();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!pressed) return;
    pressed = false;
    pose();
    press();
  });
  const self: UiButton = {
    root,
    w,
    h,
    radius,
    press,
    focusFirst: options.focusFirst ?? false,
    isVisible: () => root.visible,
    setVisible(visible: boolean): void {
      root.setVisible(visible);
      if (visible) box.setInteractive({ useHandCursor: true });
      else box.disableInteractive();
    },
  };
  sceneButtons.set(scene, [...buttonsOf(scene), self]);
  return self;
}
