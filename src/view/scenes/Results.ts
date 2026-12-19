import type { RunResult } from '../../core/meta/applyRun';
import { rankFor, rankProgress, unlockedObstaclesFor } from '../../core/meta/rank';
import type { SaveData } from '../../core/meta/save';
import type { ObstacleType } from '../../core/state';
import { OBSTACLE_NAME, formatNumber, missionText } from '../copy';
import { startRun } from '../flow';
import { PALETTE, SCENE_KEYS, SFX_KEYS, trayIconKey, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  icon,
  panel,
  progressBar,
  roadBackdrop,
  setScreenName,
  text,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

const COUNT_UP_MS = 700;

/** Canvas boards "9. Results". The run is already banked; this only shows it. */
export class Results extends MetaScene {
  constructor() {
    super(SCENE_KEYS.RESULTS);
  }

  protected build(services: AppServices): void {
    const { result } = this.payload;
    if (!result) {
      this.scene.start(SCENE_KEYS.MENU, { services });
      return;
    }
    const save = services.getSave();
    setScreenName(this, 'Results');
    roadBackdrop(this);
    text(this, 270, 56, 'Results', TYPE.TITLE);
    this.buildCoins(result.coinsEarned);
    this.buildMissions(result);
    this.buildRank(save, result);
    button(this, 188, 866, 336, 104, { label: 'Run again', icon: UI_KEYS.PLAY, fontSize: 32 }, () =>
      startRun(this, services),
    );
    button(
      this,
      444,
      866,
      150,
      104,
      { label: 'Menu', fill: PALETTE.UI_TEXT, fontSize: 24, sfx: SFX_KEYS.UI_BACK },
      () => this.scene.start(SCENE_KEYS.MENU, { services }),
    );
  }

  private buildCoins(earned: number): void {
    panel(this, 20, 104, 500, 160, { tape: true });
    icon(this, 99, 190, UI_KEYS.COIN, 96);
    flatText(this, 170, 152, 'Coins earned', TYPE.BODY, CREAM_HEX, 0);
    const amount = flatText(this, 170, 206, '+0', TYPE.HERO, GOLD_HEX, 0, 56);
    // GDD §10.3: count up at Results.
    this.tweens.addCounter({
      from: 0,
      to: earned,
      duration: earned > 0 ? COUNT_UP_MS : 1,
      onUpdate: (tween) => amount.setText(`+${formatNumber(tween.getValue() ?? earned)}`),
      onComplete: () => amount.setText(`+${formatNumber(earned)}`),
    });
  }

  private buildMissions(result: RunResult): void {
    panel(this, 20, 280, 500, 232);
    flatText(this, 40, 310, 'Missions', TYPE.LABEL, CREAM_HEX, 0);
    result.missionsAfterRun.forEach((mission, i) => {
      const y = 334 + i * 56;
      panel(this, 36, y, 468, 50, { fill: PALETTE.ROAD, radius: 16 });
      if (mission.completed) icon(this, 66, y + 25, UI_KEYS.CHECK, 30);
      else this.add.circle(66, y + 25, 9).setStrokeStyle(3, PALETTE.UI_TEXT);
      flatText(this, 94, y + 25, missionText(mission), TYPE.SMALL, CREAM_HEX, 0);
      const progress = `${formatNumber(mission.progress)} / ${formatNumber(mission.target)}`;
      flatText(this, 488, y + 25, progress, TYPE.COST, CREAM_HEX, 1);
    });
  }

  private buildRank(save: SaveData, result: RunResult): void {
    const rankUp = result.rankAfter > result.rankBefore;
    const ratio = rankUp ? 1 : rankProgress(save.lifetimeBusts);
    panel(this, 20, 528, 500, 120);
    flatText(this, 40, 558, `Rank ${result.rankAfter}`, TYPE.LABEL, CREAM_HEX, 0);
    const status = rankUp ? 'Rank up!' : `${Math.floor(ratio * 100)}%`;
    flatText(this, 498, 558, status, TYPE.LABEL, rankUp ? PALETTE.GO_HEX : CREAM_HEX, 1);
    progressBar(this, 38, 586, 464, 40, ratio, rankUp ? PALETTE.GO : PALETTE.RUNNER_TEAL);

    panel(this, 20, 664, 500, 124);
    const fresh = result.newlyUnlocked;
    const next = this.nextUnlock(save.lifetimeBusts);
    const shown = fresh[fresh.length - 1] ?? next;
    if (!shown) {
      flatText(this, 270, 726, 'All obstacles unlocked', TYPE.LABEL);
      return;
    }
    panel(this, 36, 680, 92, 92, { fill: PALETTE.UI_TEXT, radius: 20 });
    icon(this, 82, 726, trayIconKey(shown), 70);
    const heading =
      fresh.length > 0 ? 'Unlocked now' : `Next unlock at Rank ${result.rankAfter + 1}`;
    flatText(this, 146, 706, heading, TYPE.BODY, CREAM_HEX, 0);
    const names = fresh.length > 0 ? fresh : [shown];
    flatText(
      this,
      146,
      742,
      names.map((t) => OBSTACLE_NAME[t]).join(' + '),
      TYPE.LABEL,
      CREAM_HEX,
      0,
    );
  }

  private nextUnlock(lifetimeBusts: number): ObstacleType | undefined {
    const rank = rankFor(lifetimeBusts);
    const now = unlockedObstaclesFor(rank);
    return unlockedObstaclesFor(rank + 1).find((type) => !now.includes(type));
  }
}
