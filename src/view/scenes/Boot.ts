import Phaser from 'phaser';
import { PALETTE, SCENE_KEYS } from '../keys';
import { FONT_FILES, FONT_STACK } from '../ui/theme';
import { createAppServices, type ScenePayload } from '../services';

export class Boot extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  preload(): void {
    // Bundled woff2 subsets (public/fonts); a failed font falls back to the system stack.
    for (const font of FONT_FILES) {
      this.load.font(font.key, font.url, 'woff2', { weight: font.weight });
    }
  }

  create(): void {
    const { width, height } = this.scale;
    let cancelled = false;

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, height / 2, 'CATCH ME\nLoading...', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '32px',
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
