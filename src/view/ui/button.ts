import Phaser from 'phaser';
import { PALETTE, SFX_KEYS, type SfxKey } from '../keys';
import { CREAM_GLYPHS, EDGE, flatText, icon, INK, INK_HEX, LIGHT_FILLS } from './kit';
import { breathe, prefersReducedMotion } from './motion';
import { TYPE } from './theme';

export interface UiButton {
  /** Placed at the button's centre; entry motion and the attention swell move this. */
  readonly root: Phaser.GameObjects.Container;
  /** Everything drawn, inside `root`; presses and hovers move this. */
  readonly face: Phaser.GameObjects.Container;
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
  /** Swells gently, for the one thing the screen most wants tapped. */
  attention?: boolean;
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

  const face = scene.add.container(0, 0, parts);
  const root = scene.add.container(x, y, [face]);
  box.setInteractive({ useHandCursor: true });
  let pressed = false;
  let hovered = false;
  const still = prefersReducedMotion();
  // Squash on press, spring back on release, a small tilt under a mouse (DECISIONS 2026-12-23).
  const pose = (): void => {
    const lifted = hovered && !pressed;
    ledge.setVisible(lifted);
    scene.tweens.killTweensOf(face);
    const target = {
      scale: pressed ? 0.94 : 1,
      y: lifted ? -LIFT_PX : 0,
      angle: lifted && !still && w <= 220 ? -2 : 0,
    };
    if (still) {
      face.setScale(target.scale).setY(target.y).setAngle(target.angle);
      return;
    }
    scene.tweens.add({
      targets: face,
      ...target,
      duration: pressed ? 60 : 200,
      ease: pressed ? 'Quad.easeOut' : 'Back.easeOut',
    });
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
  if (options.attention) breathe(scene, root);
  const self: UiButton = {
    root,
    face,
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
