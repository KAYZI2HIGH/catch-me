import { ensureMissions } from '../../core/meta/applyRun';
import type { MissionItemSave, SaveData } from '../../core/meta/save';
import { TUNING } from '../../core/tuning';
import { formatNumber, keyCount, missionIcon, missionText } from '../copy';
import { PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import { CREAM_HEX, flatText, icon, INK_HEX, panel, progressBar, setScreenName } from '../ui/kit';
import { screenHeader } from '../ui/header';
import { popIn } from '../ui/motion';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

/** Design boards "Missions / B, D, E". */
export class Missions extends MetaScene {
  constructor() {
    super(SCENE_KEYS.MISSIONS);
  }

  protected override goBack(services: AppServices): void {
    this.scene.start(SCENE_KEYS.MENU, { services });
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const save = ensureMissions(services.getSave());
    setScreenName(this, 'Missions');
    this.backdrop(frame, LIST_COVER);
    const back = (): void => this.goBack(services);
    screenHeader(this, frame, 'Missions', back, formatNumber(save.coins));

    const multiplier: Block = { h: 150, draw: (x, y) => this.multiplierCard(save, x, y) };
    const setNumber: Block = {
      h: 23,
      draw: (x, y) =>
        flatText(this, x + 8, y + 11, `Set ${save.missionSetIndex + 1}`, TYPE.SMALL, CREAM_HEX, 0),
    };
    const reward: Block = { h: 100, draw: (x, y) => this.reward(save, x, y) };
    const missions: Block[] = save.missions.map((mission) => ({
      h: 132,
      draw: (x, y) => this.missionCard(mission, x, y),
    }));
    const { two, leftX, rightX } = columns(frame);
    const { top, bottom } = contentArea(frame, 104);
    if (two) {
      drawStack([multiplier, setNumber, reward], leftX, top, bottom, 24);
      drawStack(missions, rightX, top, bottom, 24);
    } else {
      drawStack([multiplier, setNumber, ...missions, reward], leftX, top, bottom, 24);
    }
  }

  private multiplierCard(save: SaveData, x: number, y: number): void {
    const cap = TUNING.PERMANENT_MULTIPLIER_CAP;
    const maxed = save.multiplier >= cap;
    panel(this, x, y, 500, 150, { tape: true });
    panel(this, x + 18, y + 40, 92, 84, { fill: PALETTE.RUNNER_TEAL, radius: 20 });
    flatText(this, x + 64, y + 82, `x${save.multiplier}`, TYPE.BUTTON_LG, INK_HEX);
    flatText(this, x + 126, y + 50, 'Score multiplier', TYPE.LABEL, CREAM_HEX, 0, 22);
    const from = this.opening ? 0 : undefined;
    progressBar(this, x + 124, y + 78, 290, 36, save.multiplier / cap, PALETTE.RUNNER_TEAL, from);
    flatText(this, x + 452, y + 96, maxed ? 'Max' : `x${cap}`, TYPE.LABEL, CREAM_HEX, 0.5, 24);
  }

  private missionCard(mission: MissionItemSave, x: number, y: number): void {
    const { completed, progress, target } = mission;
    panel(this, x, y, 500, 132);
    panel(this, x + 16, y + 18, 84, 84, {
      fill: completed ? PALETTE.GO : PALETTE.LANE_MARK,
      radius: 20,
    });
    icon(this, x + 58, y + 60, missionIcon(mission), 62);
    flatText(this, x + 116, y + 32, missionText(mission), TYPE.LABEL, CREAM_HEX, 0);
    const color = completed ? PALETTE.GO : PALETTE.VAN_YELLOW;
    progressBar(
      this,
      x + 114,
      y + 78,
      366,
      36,
      progress / target,
      color,
      this.opening ? 0 : undefined,
    );
    const status = completed ? 'Done' : `${formatNumber(progress)} / ${formatNumber(target)}`;
    flatText(this, x + 297, y + 96, status, TYPE.SMALL, CREAM_HEX).setStroke(INK_HEX, 5);
    if (completed) {
      const check = icon(this, x + 456, y + 32, UI_KEYS.CHECK, 48);
      // Ticks land once the bars have filled.
      if (this.opening) popIn(this, check, 520, 0);
    }
  }

  private reward(save: SaveData, x: number, y: number): void {
    const maxed = save.multiplier >= TUNING.PERMANENT_MULTIPLIER_CAP;
    panel(this, x, y, 500, 100, { fill: PALETTE.VAN_YELLOW });
    icon(this, x + 58, y + 50, UI_KEYS.KEY, 60);
    flatText(this, x + 106, y + 32, 'Finish the set to win', TYPE.SMALL, INK_HEX, 0);
    const prize = keyCount(TUNING.MISSION_SET_KEYS);
    const reward = maxed
      ? `${prize} and ${TUNING.MISSION_SET_MAXED_COINS} coins`
      : `${prize} and x${save.multiplier + 1}`;
    flatText(this, x + 106, y + 64, reward, TYPE.BUTTON, INK_HEX, 0, 26);
  }
}
