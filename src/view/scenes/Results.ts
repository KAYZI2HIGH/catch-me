import Phaser from 'phaser';
import type { RunSummary } from '../../core/state';
import { PALETTE, SCENE_KEYS, SFX_KEYS } from '../keys';
import { FONT_STACK } from '../ui/theme';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class Results extends Phaser.Scene {
  private services: AppServices | null = null;
  private lastRun: RunSummary | null = null;

  constructor() {
    super(SCENE_KEYS.RESULTS);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.lastRun = data?.lastRun ?? null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const summary = this.lastRun;

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Results');
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, 130, 'RESULTS', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '44px',
        color: PALETTE.LANE_MARK_HEX,
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        280,
        summary
          ? `Final Score: ${summary.score}\nDistance: ${Math.floor(summary.distanceM)} m\nBusts: ${summary.busts}\nCoins Earned: ${summary.coins}`
          : 'No run data',
        {
          fontFamily: FONT_STACK.BODY,
          fontSize: '24px',
          color: PALETTE.UI_TEXT_HEX,
          align: 'center',
        },
      )
      .setOrigin(0.5);

    createTextButton(this, width / 2, 520, 280, 68, 'PLAY AGAIN', PALETTE.RUNNER_TEAL, () => {
      this.scene.start(SCENE_KEYS.GAME, { services });
    });

    createTextButton(
      this,
      width / 2,
      620,
      280,
      64,
      'MENU',
      PALETTE.ROAD,
      () => {
        this.scene.start(SCENE_KEYS.MENU, { services });
      },
      SFX_KEYS.UI_BACK,
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
      this.lastRun = null;
    });
  }
}
