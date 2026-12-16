import Phaser from 'phaser';
import { PALETTE, SCENE_KEYS } from '../keys';
import { createAppServices, type ScenePayload } from '../services';

export class Boot extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create(): void {
    const { width, height } = this.scale;
    let cancelled = false;

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, height / 2, 'CATCH ME\nLoading...', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: PALETTE.UI_TEXT_HEX,
        align: 'center',
      })
      .setOrigin(0.5);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cancelled = true;
    });

    void createAppServices().then((services) => {
      if (cancelled) {
        return;
      }
      services.adapter.gameReady();
      const payload: ScenePayload = { services };
      this.scene.start(SCENE_KEYS.MENU, payload);
    });
  }
}
