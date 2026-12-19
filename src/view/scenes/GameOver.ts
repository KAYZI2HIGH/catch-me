import Phaser from 'phaser';
import { nextShortRunStreak } from '../../core/assist';
import type { RunSummary, SimState } from '../../core/state';
import type { AdResult } from '../../platform/PlatformAdapter';
import { PALETTE, SCENE_KEYS } from '../keys';
import { FONT_STACK } from '../ui/theme';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class GameOver extends Phaser.Scene {
  private services: AppServices | null = null;
  private lastRun: RunSummary | null = null;
  private simState: SimState | null = null;
  /** True while an ad is on screen; all buttons ignore taps (AGENTS.md §9.1). */
  private adShowing = false;

  constructor() {
    super(SCENE_KEYS.GAME_OVER);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
    this.lastRun = data?.lastRun ?? null;
    this.simState = data?.simState ?? null;
    this.adShowing = false;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const summary = this.lastRun;
    const simState = this.simState;
    const canAdRevive =
      services.adapter.capabilities.rewardedAds && simState !== null && !simState.adReviveUsed;

    this.game.canvas.setAttribute('aria-label', 'Catch Me: Game Over');

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, 130, 'THIEF ESCAPED!', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '40px',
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
          fontFamily: FONT_STACK.BODY,
          fontSize: '22px',
          color: PALETTE.UI_TEXT_HEX,
          align: 'center',
        },
      )
      .setOrigin(0.5);

    let y = 390;
    if (canAdRevive) {
      const reviveBtn = createTextButton(
        this,
        width / 2,
        y,
        280,
        64,
        'REVIVE (AD)',
        PALETTE.RUNNER_TEAL,
        () => {
          if (this.adShowing) return;
          this.adShowing = true;
          services.setAdShowing(true);
          // A rejected ad counts as unavailable, so the buttons and audio never stay locked.
          void services.adapter
            .showRewarded('revive')
            .catch((): AdResult => 'unavailable')
            .then((result) => {
              this.adShowing = false;
              services.setAdShowing(false);
              if (!this.scene.isActive()) return;
              if (result === 'completed') {
                this.scene.start(SCENE_KEYS.GAME, { services, resumeSimState: simState });
              } else if (result === 'unavailable') {
                reviveBtn.setVisible(false);
              }
            });
        },
      );
      y += 84;
    }

    createTextButton(this, width / 2, y, 280, 64, 'CONTINUE', PALETTE.LANE_MARK, () => {
      if (this.adShowing) return;
      const showAd =
        summary !== null && services.canShowInterstitial(summary.durationS, Date.now());
      this.finalizeRun(services);
      if (!showAd) {
        this.scene.start(SCENE_KEYS.RESULTS, { services, lastRun: summary ?? undefined });
        return;
      }
      this.adShowing = true;
      services.recordInterstitialShown(Date.now());
      // Every AdResult continues to Results; the game never waits on a failed ad.
      services.setAdShowing(true);
      void services.adapter
        .showInterstitial()
        .catch((): AdResult => 'unavailable')
        .then(() => {
          this.adShowing = false;
          services.setAdShowing(false);
          if (this.scene.isActive()) {
            this.scene.start(SCENE_KEYS.RESULTS, { services, lastRun: summary ?? undefined });
          }
        });
    });

    createTextButton(this, width / 2, y + 90, 280, 60, 'RUN AGAIN', PALETTE.ROAD, () => {
      if (this.adShowing) return;
      this.finalizeRun(services);
      this.scene.start(SCENE_KEYS.GAME, { services });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
      this.lastRun = null;
      this.simState = null;
    });
  }

  /**
   * A run is only over once the player leaves Game Over (a revive continues it), so session
   * run counting and the tutorial flag are updated here rather than when the scene opens.
   */
  private finalizeRun(services: AppServices): void {
    services.recordRunCompleted();
    const save = services.getSave();
    if (!this.lastRun) return;
    void services.updateSave({
      ...save,
      tutorialComplete: true,
      consecutiveShortRuns: nextShortRunStreak(save.consecutiveShortRuns, this.lastRun.durationS),
    });
  }
}
