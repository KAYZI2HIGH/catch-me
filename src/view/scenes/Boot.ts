import Phaser from 'phaser';
import { audioUrl, MUSIC_ASSETS, SFX_ASSETS, SHEET_ASSETS, SVG_ASSETS, svgUrl } from '../assets';
import { buildSpriteSheet } from '../spriteSheet';
import { PALETTE, SCENE_KEYS } from '../keys';
import { FONT_FILES, FONT_STACK } from '../ui/theme';
import { MusicPlayer } from '../music';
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
    for (const asset of SVG_ASSETS) {
      this.load.svg(asset.key, svgUrl(asset.source ?? asset.key), {
        width: asset.width,
        height: asset.height,
      });
    }
    for (const key of [...SFX_ASSETS, ...MUSIC_ASSETS]) {
      this.load.audio(key, audioUrl(key));
    }
  }

  create(): void {
    buildSpriteSheet(this.textures, SHEET_ASSETS);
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
      services.attachSound(this.game.sound);
      services.attachMusic(new MusicPlayer(this.game));
      services.adapter.gameReady();
      const payload: ScenePayload = { services };
      this.scene.start(SCENE_KEYS.MENU, payload);
    });
  }
}
