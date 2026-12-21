import Phaser from 'phaser';
import { audioUrl, MUSIC_ASSETS, SFX_ASSETS, SHEET_ASSETS, SVG_ASSETS, svgUrl } from '../assets';
import { queueSideArt } from '../sideArt';
import { frameScene } from '../stage';
import { viewFrame } from '../viewport';
import { buildSpriteSheet } from '../spriteSheet';
import { PALETTE, SCENE_KEYS } from '../keys';
import { FONT_FILES, FONT_STACK } from '../ui/theme';
import { MusicPlayer } from '../music';
import type { PlatformAdapter } from '../../platform/PlatformAdapter';
import { createAppServices, type ScenePayload } from '../services';

export class Boot extends Phaser.Scene {
  constructor(private readonly adapter: PlatformAdapter) {
    super(SCENE_KEYS.BOOT);
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) =>
      this.adapter.setLoadingProgress(Math.round(value * 100)),
    );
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
    if (viewFrame(this.scale.width, this.scale.height).side > 0) queueSideArt(this);
    for (const key of [...SFX_ASSETS, ...MUSIC_ASSETS]) {
      this.load.audio(key, audioUrl(key));
    }
  }

  create(): void {
    buildSpriteSheet(this.textures, SHEET_ASSETS);
    const { width, height, left, top } = frameScene(this);
    const cx = left + width / 2;
    const cy = top + height / 2;
    let cancelled = false;

    this.add.rectangle(cx, cy, width, height, PALETTE.UI_PANEL);
    this.add
      .text(cx, cy, 'CATCH ME\nLoading...', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '32px',
        color: PALETTE.UI_TEXT_HEX,
        align: 'center',
      })
      .setOrigin(0.5);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cancelled = true;
    });

    void createAppServices(this.adapter).then((services) => {
      if (cancelled) {
        return;
      }
      services.attachSound(this.game.sound);
      services.attachMusic(new MusicPlayer(this.game));
      // The portal drops its loading screen on this signal, so the menu must be drawn first.
      const { events } = this.game;
      this.scene.get(SCENE_KEYS.MENU).events.once(Phaser.Scenes.Events.CREATE, () => {
        events.once(Phaser.Core.Events.POST_RENDER, () => services.adapter.gameReady());
      });
      const payload: ScenePayload = { services };
      this.scene.start(SCENE_KEYS.MENU, payload);
    });
  }
}
