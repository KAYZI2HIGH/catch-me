import Phaser from 'phaser';
import type { RunSummary } from '../../core/state';
import { PALETTE, SCENE_KEYS } from '../keys';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class GameOver extends Phaser.Scene {
  private services: AppServices | null = null;
  private lastRun: RunSummary | null = null;

  constructor() {
    super(SCENE_KEYS.GAME_OVER);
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
    const hasRewarded = services.adapter.capabilities.rewardedAds;

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, 130, 'THIEF ESCAPED!', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: PALETTE.WARNING_HEX,
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        240,
        summary
          ? `Score: ${summary.score}\nDistance: ${Math.floor(summary.distanceM)} m\nBusts: ${summary.busts}   Coins: ${summary.coins}`
          : 'Run finished',
        {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '22px',
          color: PALETTE.UI_TEXT_HEX,
          align: 'center',
        },
      )
      .setOrigin(0.5);

    let y = 390;
    if (hasRewarded) {
      createTextButton(this, width / 2, y, 280, 64, 'REVIVE (AD)', PALETTE.RUNNER_TEAL, () => {
        void services.adapter.showRewarded('revive').then((result) => {
          if (result === 'completed') {
            this.scene.start(SCENE_KEYS.RESULTS, { services, lastRun: summary ?? undefined });
          }
        });
      });
      y += 84;
    }

    createTextButton(this, width / 2, y, 280, 64, 'CONTINUE', PALETTE.LANE_MARK, () => {
      this.scene.start(SCENE_KEYS.RESULTS, { services, lastRun: summary ?? undefined });
    });

    createTextButton(this, width / 2, y + 90, 280, 60, 'RUN AGAIN', PALETTE.UI_CARD, () => {
      this.scene.start(SCENE_KEYS.GAME, { services });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
      this.lastRun = null;
    });
  }
}
