import Phaser from 'phaser';
import { PALETTE, SCENE_KEYS } from '../keys';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class Menu extends Phaser.Scene {
  private services: AppServices | null = null;

  constructor() {
    super(SCENE_KEYS.MENU);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const save = services.getSave();

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Menu');
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);

    this.add
      .text(width / 2, 160, 'CATCH ME', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: PALETTE.LANE_MARK_HEX,
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        240,
        `Coins: ${save.coins}   Keys: ${save.keys}   x${save.multiplier}\nBest Score: ${save.bestScore}`,
        {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '20px',
          color: PALETTE.UI_TEXT_HEX,
          align: 'center',
        },
      )
      .setOrigin(0.5);

    createTextButton(this, width / 2, 420, 280, 72, 'PLAY', PALETTE.RUNNER_TEAL, () => {
      this.scene.start(SCENE_KEYS.GAME, { services });
    });

    createTextButton(this, width / 2, 520, 280, 64, 'MISSIONS', PALETTE.UI_CARD, () => {
      this.scene.start(SCENE_KEYS.MISSIONS, { services });
    });

    createTextButton(this, width / 2, 608, 280, 64, 'SHOP', PALETTE.UI_CARD, () => {
      this.scene.start(SCENE_KEYS.SHOP, { services });
    });

    const soundBtn = createTextButton(
      this,
      width / 2,
      710,
      220,
      54,
      services.isAudioMuted() ? 'SOUND: OFF' : 'SOUND: ON',
      PALETTE.ROAD,
      () => {
        const nextMuted = !services.isAudioMuted();
        services.setAudioMuted(nextMuted);
        soundBtn.label.setText(nextMuted ? 'SOUND: OFF' : 'SOUND: ON');
        void services.updateSave({ ...services.getSave(), soundEnabled: !nextMuted });
      },
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
    });
  }
}
