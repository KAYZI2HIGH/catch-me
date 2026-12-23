import type { RunResult } from '../../core/meta/applyRun';
import { rankFor, rankProgress, unlockedObstaclesFor } from '../../core/meta/rank';
import type { SaveData } from '../../core/meta/save';
import type { ObstacleType } from '../../core/state';
import { OBSTACLE_NAME, formatNumber, missionText } from '../copy';
import { startRun } from '../flow';
import { PALETTE, SCENE_KEYS, SFX_KEYS, trayIconKey, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import {
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  icon,
  panel,
  progressBar,
  setScreenName,
  text,
} from '../ui/kit';
import { flipIn, popIn } from '../ui/motion';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

const COUNT_UP_MS = 700;

/** Canvas boards "9. Results". The run is already banked; this only shows it. */
export class Results extends MetaScene {
  private counted = false;

  constructor() {
    super(SCENE_KEYS.RESULTS);
  }

  protected override enter(services: AppServices): boolean {
    this.counted = false;
    if (this.payload.result) return true;
    this.scene.start(SCENE_KEYS.MENU, { services });
    return false;
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const { result } = this.payload;
    if (!result) return;
    const save = services.getSave();
    setScreenName(this, 'Results');
    this.backdrop(frame, LIST_COVER);
    const { two, leftX, rightX } = columns(frame);
    const safeTop = frame.top + frame.safeTop;
    text(this, 270, safeTop + 56, 'Results', TYPE.TITLE);

    const coins: Block = { h: 160, draw: (x, y) => this.coins(result.coinsEarned, x, y) };
    const missions: Block = { h: 236, draw: (x, y) => this.missions(result, x, y) };
    const rank: Block = { h: 124, draw: (x, y) => this.rank(save, result, x, y) };
    const unlock: Block = { h: 124, draw: (x, y) => this.unlock(save, result, x, y) };
    const buttons: Block = { h: 112, draw: (x, y) => this.buttons(services, x, y + 56) };
    const { top, bottom } = contentArea(frame, 104);
    if (two) {
      drawStack([coins, rank, unlock], leftX, top, bottom, 24);
      // Level with the left column, which is the taller one.
      drawStack([missions, buttons], rightX, top, bottom - 84, 24);
    } else {
      drawStack([coins, missions, rank, unlock, buttons], leftX, top, bottom, 24);
    }
  }

  protected override goBack(services: AppServices): void {
    this.scene.start(SCENE_KEYS.MENU, { services });
  }

  private buttons(services: AppServices, x: number, cy: number): void {
    button(
      this,
      x + 180,
      cy,
      360,
      112,
      { label: 'Run again', icon: UI_KEYS.PLAY, iconSize: 44, fontSize: 34, focusFirst: true },
      () => startRun(this, services),
    );
    button(
      this,
      x + 436,
      cy,
      128,
      112,
      { label: 'Menu', fill: PALETTE.UI_TEXT, fontSize: 24, sfx: SFX_KEYS.UI_BACK },
      () => this.scene.start(SCENE_KEYS.MENU, { services }),
    );
  }

  private coins(earned: number, x: number, y: number): void {
    panel(this, x, y, 500, 160, { tape: true });
    const coin = icon(this, x + 79, y + 85, UI_KEYS.COIN, 100);
    if (!this.counted) popIn(this, coin, 60);
    flatText(this, x + 150, y + 48, 'Coins earned', TYPE.SMALL, CREAM_HEX, 0, 22);
    const amount = flatText(this, x + 150, y + 100, '+0', TYPE.HERO, GOLD_HEX, 0, 62);
    const show = (value: number): void => {
      amount.setText(`+${formatNumber(Math.round(value))}`);
    };
    if (this.counted) {
      show(earned);
      return;
    }
    // GDD §10.3: count up at Results, once.
    this.counted = true;
    this.tweens.addCounter({
      from: 0,
      to: earned,
      duration: earned > 0 ? COUNT_UP_MS : 1,
      onUpdate: (tween) => show(tween.getValue() ?? earned),
      onComplete: () => show(earned),
    });
  }

  private missions(result: RunResult, x: number, y: number): void {
    panel(this, x, y, 500, 236);
    flatText(this, x + 20, y + 30, 'Missions', TYPE.LABEL, CREAM_HEX, 0, 22);
    result.missionsAfterRun.forEach((mission, i) => {
      const rowY = y + 56 + i * 56;
      const cy = rowY + 25;
      panel(this, x + 16, rowY, 468, 50, { fill: PALETTE.ROAD, radius: 16 });
      // Rows tick in one by one through the screen's entry; each tick lands after its row.
      if (mission.completed) {
        const check = icon(this, x + 47, cy, UI_KEYS.CHECK, 34);
        if (this.opening) popIn(this, check, 260 + i * 110, 0);
      } else this.add.circle(x + 47, cy, 10).setStrokeStyle(3, PALETTE.UI_TEXT);
      flatText(this, x + 76, cy, missionText(mission), TYPE.SMALL, CREAM_HEX, 0);
      const progress = `${formatNumber(mission.progress)} / ${formatNumber(mission.target)}`;
      flatText(this, x + 470, cy, progress, TYPE.LABEL, CREAM_HEX, 1);
    });
  }

  private rank(save: SaveData, result: RunResult, x: number, y: number): void {
    const rankUp = result.rankAfter > result.rankBefore;
    const ratio = rankUp ? 1 : rankProgress(save.lifetimeBusts);
    panel(this, x, y, 500, 124);
    flatText(this, x + 20, y + 30, `Rank ${result.rankAfter}`, TYPE.LABEL, CREAM_HEX, 0, 22);
    const status = rankUp ? 'Rank up!' : `${Math.floor(ratio * 100)}%`;
    const color = rankUp ? PALETTE.GO_HEX : CREAM_HEX;
    flatText(this, x + 480, y + 30, status, TYPE.LABEL, color, 1, 22);
    const bar = rankUp ? PALETTE.GO : PALETTE.RUNNER_TEAL;
    progressBar(this, x + 18, y + 62, 464, 40, ratio, bar, this.opening ? 0 : undefined);
  }

  private unlock(save: SaveData, result: RunResult, x: number, y: number): void {
    panel(this, x, y, 500, 124);
    const fresh = result.newlyUnlocked;
    const shown = fresh[fresh.length - 1] ?? this.nextUnlock(save.lifetimeBusts);
    if (!shown) {
      flatText(this, x + 250, y + 62, 'All obstacles unlocked', TYPE.LABEL);
      return;
    }
    const card = this.add.container(x + 62, y + 62, [
      panel(this, -46, -46, 92, 92, { fill: PALETTE.UI_TEXT, radius: 20 }),
      icon(this, 0, 0, trayIconKey(shown), 70),
    ]);
    if (this.opening) flipIn(this, card, 420);
    const heading =
      fresh.length > 0 ? 'Unlocked now' : `Next unlock at Rank ${result.rankAfter + 1}`;
    flatText(this, x + 126, y + 36, heading, TYPE.SMALL, CREAM_HEX, 0);
    const names = (fresh.length > 0 ? fresh : [shown]).map((t) => OBSTACLE_NAME[t]).join(' + ');
    const size = names.length > 18 ? 20 : 26;
    flatText(this, x + 126, y + 68, names, TYPE.LABEL, CREAM_HEX, 0, size);
  }

  private nextUnlock(lifetimeBusts: number): ObstacleType | undefined {
    const rank = rankFor(lifetimeBusts);
    const now = unlockedObstaclesFor(rank);
    return unlockedObstaclesFor(rank + 1).find((type) => !now.includes(type));
  }
}
