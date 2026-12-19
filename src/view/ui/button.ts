import Phaser from 'phaser';
import { DEPTHS, PALETTE, SFX_KEYS, type SfxKey } from '../keys';
import { TYPE, textStyle } from './theme';

export interface TextButton {
  rect: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  setVisible(visible: boolean): void;
}

export function createTextButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  fillColor: number,
  onTap: () => void,
  /** Global mute (services) silences it when needed. Back and menu buttons pass `ui_back`. */
  sfx: SfxKey = SFX_KEYS.UI_TAP,
): TextButton {
  const rect = scene.add
    .rectangle(x, y, width, height, fillColor)
    .setStrokeStyle(3, PALETTE.UI_PANEL)
    .setDepth(DEPTHS.HUD)
    .setInteractive({ useHandCursor: true });

  const label = scene.add
    .text(x, y, text, textStyle(TYPE.BUTTON))
    .setOrigin(0.5)
    .setDepth(DEPTHS.HUD + 1);

  rect.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    scene.sound.play(sfx);
    onTap();
  });

  return {
    rect,
    label,
    setVisible(visible: boolean): void {
      rect.setVisible(visible);
      label.setVisible(visible);
      if (visible) {
        rect.setInteractive({ useHandCursor: true });
      } else {
        rect.disableInteractive();
      }
    },
  };
}
