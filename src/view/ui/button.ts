import Phaser from 'phaser';
import { DEPTHS, PALETTE } from '../keys';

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
): TextButton {
  const rect = scene.add
    .rectangle(x, y, width, height, fillColor)
    .setStrokeStyle(3, PALETTE.UI_PANEL)
    .setDepth(DEPTHS.HUD)
    .setInteractive({ useHandCursor: true });

  const label = scene.add
    .text(x, y, text, {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: PALETTE.UI_TEXT_HEX,
    })
    .setOrigin(0.5)
    .setDepth(DEPTHS.HUD + 1);

  rect.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onTap);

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
