import { payKeyRevive } from '../../core/meta/economy';
import { getReviveKeyCost } from '../../core/revive';
import type { RunSummary, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import type { AdResult } from '../../platform/PlatformAdapter';
import { formatNumber } from '../copy';
import { bankRun, startRun } from '../flow';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  INK_HEX,
  panel,
  roadBackdrop,
  setScreenName,
  text,
  type UiButton,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Buttons wake up after this, so taps meant for the road do not choose anything. */
const ARM_MS = 400;

/** Canvas boards "8. Game Over" (GDD §10.5). The run is banked only when the player leaves. */
export class GameOver extends MetaScene {
  /** Quiet after the escape sting; a revive starts the run music again. */
  protected override readonly music = null;

  /** True while an ad is on screen; all buttons ignore taps (AGENTS.md §9.1). */
  private adShowing = false;
  /** True once a button has taken the player away, so a run is never banked twice. */
  private leaving = false;
  private doubled = false;

  constructor() {
    super(SCENE_KEYS.GAME_OVER);
  }

  protected build(services: AppServices): void {
    const { lastRun: run, simState } = this.payload;
    this.adShowing = false;
    this.leaving = false;
    this.doubled = false;
    if (!run || !simState) {
      this.scene.start(SCENE_KEYS.MENU, { services });
      return;
    }
    this.input.enabled = false;
    this.time.delayedCall(ARM_MS, () => (this.input.enabled = true));
    setScreenName(this, 'Game Over');
    const coinsText = this.buildSummary(services, run);
    this.buildOffers(services, run, simState, coinsText);

    button(this, 180, 853, 320, 84, { label: 'Run again', fill: PALETTE.UI_TEXT }, () =>
      this.leave(services, run, 'run'),
    );
    button(
      this,
      436,
      853,
      168,
      84,
      { label: 'Menu', fill: PALETTE.UI_TEXT, fontSize: 24, sfx: SFX_KEYS.UI_BACK },
      () => this.leave(services, run, 'results'),
    );
  }

  private buildSummary(services: AppServices, run: RunSummary): Phaser.GameObjects.Text {
    const { bestScore } = services.getSave();
    const newBest = run.score > bestScore;
    const { width, height } = this.scale;
    roadBackdrop(this);
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL, 0.5);
    this.add.image(94, 108, ASSET_KEYS.THIEF_JUMP);
    text(this, 176, 82, 'He got away!', TYPE.TITLE, CREAM_HEX, 0);
    flatText(this, 178, 128, `The gap hit ${TUNING.ESCAPE_GAP_M} m.`, TYPE.BODY, CREAM_HEX, 0);

    panel(this, 20, 196, 500, 286, { tape: true });
    flatText(this, 270, 239, 'Score', TYPE.BODY);
    const color = newBest ? GOLD_HEX : CREAM_HEX;
    flatText(this, 270, 292, formatNumber(run.score), TYPE.HERO, color, 0.5, 60);
    const best = `${newBest ? 'Old best' : 'Best'} ${formatNumber(bestScore)}`;
    flatText(this, 270, 345, best, TYPE.BODY);
    if (newBest) {
      panel(this, 366, 222, 132, 38, { fill: PALETTE.GO, radius: 10 }).setAngle(6);
      flatText(this, 432, 241, 'NEW BEST', TYPE.COST, INK_HEX).setAngle(6);
    }
    const tile = (x: number, value: string, label: string): Phaser.GameObjects.Text => {
      panel(this, x, 372, 150, 92, { fill: PALETTE.ROAD, radius: 20 });
      flatText(this, x + 75, 438, label, TYPE.SMALL);
      return flatText(this, x + 75, 406, value, TYPE.BUTTON);
    };
    tile(37, `${formatNumber(run.distanceM)} m`, 'Distance');
    tile(195, `${run.busts}`, 'Busts');
    return tile(353, formatNumber(run.coins), 'Coins');
  }

  private buildOffers(
    services: AppServices,
    run: RunSummary,
    simState: SimState,
    coinsText: Phaser.GameObjects.Text,
  ): void {
    const ads = services.adapter.capabilities.rewardedAds;
    const offers: UiButton[] = [];
    const hideAll = (): void => offers.forEach((offer) => offer.setVisible(false));

    if (ads && !simState.adReviveUsed) {
      const offer = button(
        this,
        270,
        552,
        488,
        92,
        {
          label: 'Revive',
          note: 'Watch an ad, free',
          icon: UI_KEYS.AD,
          iconSize: 52,
          fontSize: 34,
        },
        () => {
          this.rewarded(services, 'revive', (result) => {
            if (result === 'completed') this.revive(services, simState, 'ad');
            else if (result === 'unavailable') offer.setVisible(false);
          });
        },
      );
      offers.push(offer);
    }

    const { keys } = services.getSave();
    const cost = getReviveKeyCost(simState.keyRevivesUsed);
    const canPay = keys >= cost;
    offers.push(
      button(
        this,
        270,
        660,
        488,
        80,
        {
          label: `Revive: ${cost} ${cost === 1 ? 'key' : 'keys'}`,
          note: `You have ${keys} ${keys === 1 ? 'key' : 'keys'}`,
          icon: UI_KEYS.KEY,
          iconSize: 50,
          fontSize: 26,
          fill: canPay ? PALETTE.RUNNER_TEAL : PALETTE.ROAD,
          ...(canPay ? {} : { color: CREAM_HEX, sfx: SFX_KEYS.UI_BUZZ }),
        },
        () => {
          if (this.adShowing || this.leaving) return;
          const paid = payKeyRevive(services.getSave(), simState.keyRevivesUsed);
          if (!paid.ok) return;
          void services.updateSave(paid.save);
          this.revive(services, simState, 'key');
        },
      ),
    );

    if (ads && run.coins > 0) {
      const offer = button(
        this,
        270,
        754,
        488,
        76,
        {
          label: 'Double coins',
          note: `${formatNumber(run.coins)} becomes ${formatNumber(run.coins * 2)}`,
          icon: UI_KEYS.AD,
          iconSize: 44,
          fontSize: 26,
          fill: PALETTE.UI_TEXT,
        },
        () => {
          this.rewarded(services, 'double_coins', (result) => {
            if (result === 'completed') {
              // Doubling settles the run, so it can no longer be revived.
              this.doubled = true;
              coinsText.setText(formatNumber(run.coins * 2)).setColor(GOLD_HEX);
              this.sound.play(SFX_KEYS.COIN);
              hideAll();
            } else if (result === 'unavailable') {
              offer.setVisible(false);
            }
          });
        },
      );
      offers.push(offer);
    }
  }

  private revive(services: AppServices, simState: SimState, reviveSource: 'ad' | 'key'): void {
    this.leaving = true;
    this.scene.start(SCENE_KEYS.GAME, { services, resumeSimState: simState, reviveSource });
  }

  private rewarded(
    services: AppServices,
    reason: 'revive' | 'double_coins',
    done: (result: AdResult) => void,
  ): void {
    this.showAd(services, () => services.adapter.showRewarded(reason), done);
  }

  /** Silences audio and ignores taps during the ad. A rejected ad counts as unavailable. */
  private showAd(
    services: AppServices,
    show: () => Promise<AdResult>,
    done: (result: AdResult) => void,
  ): void {
    if (this.adShowing || this.leaving) return;
    this.adShowing = true;
    services.setAdShowing(true);
    void show()
      .catch((): AdResult => 'unavailable')
      .then((result) => {
        this.adShowing = false;
        services.setAdShowing(false);
        if (this.scene.isActive()) done(result);
      });
  }

  /** "Menu" goes through Results (with the paced interstitial); "Run again" goes straight on. */
  private leave(services: AppServices, run: RunSummary, then: 'run' | 'results'): void {
    if (this.adShowing || this.leaving) return;
    // Asked before banking: the first-session rule looks at runs finished so far.
    const interstitial =
      then === 'results' && services.canShowInterstitial(run.durationS, Date.now());
    const result = bankRun(services, run, { doubleCoins: this.doubled });
    const go = (): void => {
      this.leaving = true;
      if (result.completedMissionSets > 0) {
        const celebrate = { kind: 'set', then } as const;
        this.scene.start(SCENE_KEYS.CELEBRATE, { services, result, celebrate });
      } else if (then === 'run') {
        startRun(this, services);
      } else {
        this.scene.start(SCENE_KEYS.RESULTS, { services, result });
      }
    };
    if (!interstitial) {
      go();
      return;
    }
    this.showAd(
      services,
      () => services.adapter.showInterstitial(),
      (shown) => {
        // An ad that never appeared does not start the cooldown.
        if (shown !== 'unavailable') services.recordInterstitialShown(Date.now());
        go();
      },
    );
  }
}
