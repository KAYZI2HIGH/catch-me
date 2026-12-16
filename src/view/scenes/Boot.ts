import Phaser from 'phaser';
import { PALETTE, SCENE_KEYS } from '../keys';

export class Boot extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create(): void {
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.ROAD);
    this.add
      .text(width / 2, height / 2, 'CATCH ME', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // Phase 0 Boot scene registers no external listeners.
    });
  }
}
