import Phaser from 'phaser';
import { audioUrl, ROAD_ASSETS, SFX_ASSETS } from '../assets';
import { queueSideArt } from '../sideArt';
import { frameScene } from '../stage';
import { viewFrame } from '../viewport';
import { exposeSprites, queueImage, queueSpriteSheet } from '../prebuilt';
import { PALETTE, SCENE_KEYS } from '../keys';
import { FONT_FILES, FONT_STACK } from '../ui/theme';
import { MusicPlayer } from '../music';
import type { PlatformAdapter } from '../../platform/PlatformAdapter';
import { createAppServices, type ScenePayload } from '../services';

/** Tall enough to read on a phone, short enough to stay a bar. */
const LOADING_BAR_H = 28;

export class Boot extends Phaser.Scene {
  constructor(private readonly adapter: PlatformAdapter) {
    super(SCENE_KEYS.BOOT);
  }

  preload(): void {
    const show = this.loadingView();
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      this.adapter.setLoadingProgress(Math.round(value * 100));
      show(value);
    });
    // Bundled woff2 subsets (public/fonts); a failed font falls back to the system stack.
    for (const font of FONT_FILES) {
      this.load.font(font.key, font.url, 'woff2', { weight: font.weight });
    }
    queueSpriteSheet(this.load);
    for (const asset of ROAD_ASSETS) queueImage(this, asset.key);
    if (viewFrame(this.scale.width, this.scale.height).side > 0) queueSideArt(this);
    // Music is long to decode, so it loads after the menu is up (BackgroundLoader).
    for (const key of SFX_ASSETS) {
      this.load.audio(key, audioUrl(key));
    }
  }

  create(): void {
    exposeSprites(this.textures);
    let cancelled = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cancelled = true;
    });

    void createAppServices(this.adapter).then((services) => {
      if (cancelled) {
        return;
      }
      services.attachSound(this.game.sound);
      const music = new MusicPlayer(this.game);
      services.attachMusic(music);
      this.scene.launch(SCENE_KEYS.BACKGROUND_LOADER, { music });
      // The portal drops its loading screen on this signal, so the menu must be drawn first.
      const { events } = this.game;
      this.scene.get(SCENE_KEYS.MENU).events.once(Phaser.Scenes.Events.CREATE, () => {
        events.once(Phaser.Core.Events.POST_RENDER, () => services.adapter.gameReady());
      });
      const payload: ScenePayload = { services };
      this.scene.start(SCENE_KEYS.MENU, payload);
    });
  }

  /**
   * Ink screen with a filling bar while files load. Scene clocks do not run during preload, so the
   * bar and its dots move with the loader's progress rather than with tweens. Returns the updater.
   */
  private loadingView(): (progress: number) => void {
    const { width, height, left, top } = frameScene(this);
    const cx = left + width / 2;
    const cy = top + height / 2;
    this.add.rectangle(cx, cy, width, height, PALETTE.UI_PANEL);
    const style = { fontFamily: FONT_STACK.DISPLAY, color: PALETTE.UI_TEXT_HEX };
    this.add.text(cx, cy - 64, 'CATCH ME', { ...style, fontSize: '44px' }).setOrigin(0.5);
    const barW = Math.min(320, width - 80);
    const barLeft = cx - barW / 2;
    this.add
      .rectangle(cx, cy + 10, barW, LOADING_BAR_H, PALETTE.ROAD)
      .setRounded(LOADING_BAR_H / 2)
      .setStrokeStyle(4, PALETTE.UI_TEXT);
    const inner = LOADING_BAR_H - 10;
    const fill = this.add
      .rectangle(barLeft + 5, cy + 10, inner, inner, PALETTE.VAN_YELLOW)
      .setOrigin(0, 0.5)
      .setRounded(inner / 2);
    const label = this.add
      .text(barLeft, cy + 52, 'Loading', { ...style, fontSize: '22px' })
      .setOrigin(0, 0.5);
    return (progress) => {
      fill.setSize(Math.max(inner, (barW - 10) * progress), inner);
      label.setText(`Loading${'.'.repeat(1 + (Math.floor(progress * 24) % 3))}`);
    };
  }
}
