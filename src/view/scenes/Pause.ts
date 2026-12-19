import Phaser from 'phaser';
import { DEPTHS, PALETTE, SCENE_KEYS, SFX_KEYS } from '../keys';
import { FONT_STACK } from '../ui/theme';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class Pause extends Phaser.Scene {
  private services: AppServices | null = null;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.stop();
      return;
    }

    const { width, height } = this.scale;

    this.add
      .rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL, 0.78)
      .setDepth(DEPTHS.OVERLAY - 1)
      .setInteractive();

    this.add
      .text(width / 2, 260, 'PAUSED', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '44px',
        color: PALETTE.UI_TEXT_HEX,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.OVERLAY);

    const resumeBtn = createTextButton(
      this,
      width / 2,
      420,
      260,
      68,
      'RESUME',
      PALETTE.RUNNER_TEAL,
      () => {
        this.scene.resume(SCENE_KEYS.GAME);
        this.scene.stop();
      },
    );
    resumeBtn.rect.setDepth(DEPTHS.OVERLAY);
    resumeBtn.label.setDepth(DEPTHS.OVERLAY + 1);

    const menuBtn = createTextButton(
      this,
      width / 2,
      520,
      260,
      64,
      'MENU',
      PALETTE.ROAD,
      () => {
        this.scene.stop(SCENE_KEYS.GAME);
        this.scene.start(SCENE_KEYS.MENU, { services });
      },
      SFX_KEYS.UI_BACK,
    );
    menuBtn.rect.setDepth(DEPTHS.OVERLAY);
    menuBtn.label.setDepth(DEPTHS.OVERLAY + 1);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
    });
  }
}
