import { payKeyRevive } from '../../core/meta/economy';
import { getReviveKeyCost } from '../../core/revive';
import type { RunSummary, SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import type { AdResult } from '../../platform/PlatformAdapter';
import { formatNumber, keyCount } from '../copy';
import { bankRun, startRun } from '../flow';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import {
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  INK_HEX,
  panel,
  setScreenName,
  text,
  type ButtonOptions,
} from '../ui/kit';
import { drawKeyPrices } from '../ui/keyPrices';
import { fits, missionNudge } from '../ui/missionNudge';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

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
  /** An ad that could not be shown takes its offer away. */
  private noRevive = false;
  private noDouble = false;

  constructor() {
    super(SCENE_KEYS.GAME_OVER);
  }

  protected override enter(services: AppServices): boolean {
    const { lastRun, simState } = this.payload;
    this.adShowing = false;
    this.leaving = false;
    this.doubled = false;
    this.noRevive = false;
    this.noDouble = false;
    if (!lastRun || !simState) {
      this.scene.start(SCENE_KEYS.MENU, { services });
      return false;
    }
    this.input.enabled = false;
    this.time.delayedCall(ARM_MS, () => (this.input.enabled = true));
    return true;
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const { lastRun: run, simState } = this.payload;
    if (!run || !simState) return;
    setScreenName(this, 'Game Over');
    this.backdrop(frame, LIST_COVER);
    const summary: Block[] = [
      { h: 140, draw: (x, y) => this.title(x, y) },
      { h: 290, draw: (x, y) => this.scoreCard(services, run, x, y) },
    ];
    const adRevive = this.adReviveOffered(services, simState);
    const offers = [...this.offers(services, run, simState), this.exits(services, run, adRevive)];
    const { two, leftX, rightX } = columns(frame);
    const { top, bottom } = contentArea(frame, 20);
    // The mission line is a nudge, not an offer: it only goes where it fits without crowding.
    const nudge = missionNudge(this, services.getSave().missions, run);
    const column = two ? offers : [...summary, ...offers];
    if (nudge && fits([...column, nudge], top, bottom)) offers.splice(offers.length - 1, 0, nudge);
    if (two) {
      drawStack(summary, leftX, top, bottom, 24);
      drawStack(offers, rightX, top, bottom, 24);
    } else {
      drawStack([...summary, ...offers], leftX, top, bottom, 24);
    }
  }

  private title(x: number, y: number): void {
    this.add.image(x + 70, y + 70, ASSET_KEYS.THIEF_JUMP);
    text(this, x + 152, y + 54, 'He got away!', TYPE.TITLE, CREAM_HEX, 0);
    const line = `The gap hit ${TUNING.ESCAPE_GAP_M} m.`;
    flatText(this, x + 152, y + 94, line, TYPE.SMALL, CREAM_HEX, 0);
  }

  private scoreCard(services: AppServices, run: RunSummary, x: number, y: number): void {
    const { bestScore } = services.getSave();
    const newBest = run.score > bestScore;
    const cx = x + 250;
    panel(this, x, y, 500, 290, { tape: true });
    flatText(this, cx, y + 42, 'Score', TYPE.SMALL);
    const color = newBest ? GOLD_HEX : CREAM_HEX;
    flatText(this, cx, y + 98, formatNumber(run.score), TYPE.HERO, color);
    const best = `${newBest ? 'Old best' : 'Best'} ${formatNumber(bestScore)}`;
    flatText(this, cx, y + 150, best, TYPE.SMALL);
    if (newBest) {
      panel(this, x + 342, y + 28, 142, 42, { fill: PALETTE.GO, radius: 10 }).setAngle(6);
      flatText(this, x + 413, y + 49, 'NEW BEST', TYPE.LABEL, INK_HEX).setAngle(6);
    }
    const tile = (
      i: number,
      value: string,
      label: string,
      valueColor: string = CREAM_HEX,
    ): void => {
      const left = x + 16 + i * 159;
      panel(this, left, y + 178, 151, 96, { fill: PALETTE.ROAD, radius: 20 });
      flatText(this, left + 75, y + 212, value, TYPE.BUTTON, valueColor);
      flatText(this, left + 75, y + 246, label, TYPE.SMALL);
    };
    tile(0, `${formatNumber(run.distanceM)} m`, 'Distance');
    tile(1, `${run.busts}`, 'Busts');
    const coins = run.coins * (this.doubled ? 2 : 1);
    tile(2, formatNumber(coins), 'Coins', this.doubled ? GOLD_HEX : CREAM_HEX);
  }

  /** GDD §10.5 order. Offers that do not apply are left out, so the stack closes up. */
  private offers(services: AppServices, run: RunSummary, simState: SimState): Block[] {
    // Doubling settles the run, so it can no longer be revived.
    if (this.doubled) return [];
    const ads = services.adapter.capabilities.rewardedAds;
    const out: Block[] = [];
    if (this.adReviveOffered(services, simState)) {
      const look = {
        label: 'Revive',
        note: 'Watch an ad, free',
        icon: UI_KEYS.AD,
        iconSize: 56,
        fontSize: 34,
      };
      out.push(
        this.offer(104, look, () => {
          this.rewarded(services, 'revive', (result) => {
            if (result === 'completed') this.revive(services, simState, 'ad');
            else if (result === 'unavailable') this.noRevive = this.redrawn();
          });
        }),
      );
    }
    out.push(this.keyOffer(services, simState));
    if (ads && run.coins > 0 && !this.noDouble) {
      const look = {
        label: 'Double coins',
        note: `Watch an ad: ${formatNumber(run.coins)} becomes ${formatNumber(run.coins * 2)}`,
        icon: UI_KEYS.AD,
        iconSize: 46,
        fontSize: 26,
        fill: PALETTE.UI_TEXT,
      };
      out.push(
        this.offer(96, look, () => {
          this.rewarded(services, 'double_coins', (result) => {
            if (result === 'completed') {
              this.sound.play(SFX_KEYS.COIN);
              this.doubled = this.redrawn();
            } else if (result === 'unavailable') {
              this.noDouble = this.redrawn();
            }
          });
        }),
      );
    }
    return out;
  }

  private offer(h: number, look: ButtonOptions, onTap: () => void): Block {
    return { h, draw: (x, y) => button(this, x + 250, y + h / 2, 500, h, look, onTap) };
  }

  private adReviveOffered(services: AppServices, simState: SimState): boolean {
    if (this.doubled || this.noRevive || simState.adReviveUsed) return false;
    return services.adapter.capabilities.rewardedAds;
  }

  /** Revive with keys. Never the yellow button: Run again is the way on (DECISIONS 2026-12-23). */
  private keyOffer(services: AppServices, simState: SimState): Block {
    const { keys } = services.getSave();
    const used = simState.keyRevivesUsed;
    const cost = getReviveKeyCost(used);
    const canPay = keys >= cost;
    const color = canPay ? INK_HEX : CREAM_HEX;
    const h = 96;
    const offer = this.offer(
      h,
      {
        label: 'Revive',
        note: `You have ${keyCount(keys)}`,
        icon: UI_KEYS.KEY,
        iconSize: 48,
        fontSize: 28,
        fill: canPay ? PALETTE.RUNNER_TEAL : PALETTE.ROAD,
        alignLeft: true,
        color,
        ...(canPay ? {} : { sfx: SFX_KEYS.UI_BUZZ }),
      },
      () => {
        if (this.adShowing || this.leaving) return;
        const paid = payKeyRevive(services.getSave(), used);
        if (!paid.ok) return;
        void services.updateSave(paid.save);
        this.revive(services, simState, 'key');
      },
    );
    return {
      h,
      draw: (x, y) => {
        offer.draw(x, y);
        drawKeyPrices(this, used, color, x + 352, y + h / 2);
      },
    };
  }

  private exits(services: AppServices, run: RunSummary, adRevive: boolean): Block {
    return {
      h: 88,
      draw: (x, y) => {
        // Never an offer: a stray key must not start an ad or spend keys (GDD §10.6).
        // With no free revive on offer, one more run is the main way on (DECISIONS 2026-12-23).
        const again = {
          label: 'Run again',
          fill: adRevive ? PALETTE.UI_TEXT : PALETTE.VAN_YELLOW,
          fontSize: 29,
          focusFirst: true,
        };
        button(this, x + 159, y + 44, 318, 88, again, () => this.leave(services, run, 'run'));
        const menu = {
          label: 'Menu',
          fill: PALETTE.UI_TEXT,
          fontSize: 26,
          sfx: SFX_KEYS.UI_BACK,
        };
        button(this, x + 415, y + 44, 170, 88, menu, () => this.leave(services, run, 'results'));
      },
    };
  }

  /** Draws again on the next frame, once the caller has stored what changed. */
  private redrawn(): true {
    this.time.delayedCall(0, () => this.redraw());
    return true;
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
    const interstitial = then === 'results' && services.canShowInterstitial();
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
    this.showAd(services, () => services.adapter.showInterstitial(), go);
  }
}
