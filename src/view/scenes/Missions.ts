import { ensureMissions } from '../../core/meta/applyRun';
import { TUNING } from '../../core/tuning';
import { formatNumber, keyCount, missionIcon, missionText } from '../copy';
import { PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  CREAM_HEX,
  flatText,
  icon,
  INK_HEX,
  panel,
  progressBar,
  roadBackdrop,
  screenHeader,
  setScreenName,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Canvas board "3. Missions". */
export class Missions extends MetaScene {
  constructor() {
    super(SCENE_KEYS.MISSIONS);
  }

  protected build(services: AppServices): void {
    const save = ensureMissions(services.getSave());
    const cap = TUNING.PERMANENT_MULTIPLIER_CAP;
    const maxed = save.multiplier >= cap;
    setScreenName(this, 'Missions');
    roadBackdrop(this);
    screenHeader(
      this,
      'Missions',
      () => this.scene.start(SCENE_KEYS.MENU, { services }),
      formatNumber(save.coins),
    );

    panel(this, 20, 120, 500, 150, { tape: true });
    panel(this, 38, 160, 92, 84, { fill: PALETTE.RUNNER_TEAL, radius: 20 });
    flatText(this, 84, 202, `x${save.multiplier}`, TYPE.BUTTON_LG, INK_HEX);
    flatText(this, 146, 172, 'Score multiplier', TYPE.LABEL, CREAM_HEX, 0, 22);
    progressBar(this, 144, 198, 290, 36, save.multiplier / cap, PALETTE.RUNNER_TEAL);
    flatText(this, 472, 216, maxed ? 'Max' : `x${cap}`, TYPE.LABEL, CREAM_HEX);

    flatText(this, 28, 302, `Set ${save.missionSetIndex + 1}`, TYPE.BODY, CREAM_HEX, 0);
    save.missions.forEach((mission, i) => {
      const y = 330 + i * 144;
      panel(this, 20, y, 500, 132);
      panel(this, 36, y + 24, 84, 84, {
        fill: mission.completed ? PALETTE.GO : PALETTE.LANE_MARK,
        radius: 20,
      });
      icon(this, 78, y + 66, missionIcon(mission), 60);
      flatText(this, 136, y + 38, missionText(mission), TYPE.LABEL, CREAM_HEX, 0);
      progressBar(
        this,
        134,
        y + 70,
        366,
        36,
        mission.progress / mission.target,
        mission.completed ? PALETTE.GO : PALETTE.VAN_YELLOW,
      );
      const status = mission.completed
        ? 'Done'
        : `${formatNumber(mission.progress)} / ${formatNumber(mission.target)}`;
      flatText(this, 317, y + 88, status, TYPE.SMALL, CREAM_HEX).setStroke(INK_HEX, 5);
      if (mission.completed) icon(this, 486, y + 36, UI_KEYS.CHECK, 44);
    });

    panel(this, 20, 776, 500, 96, { fill: PALETTE.VAN_YELLOW, stroke: PALETTE.UI_PANEL });
    icon(this, 80, 824, UI_KEYS.KEY, 60);
    flatText(this, 128, 806, 'Finish the set to win', TYPE.SMALL, INK_HEX, 0);
    const prize = keyCount(TUNING.MISSION_SET_KEYS);
    const reward = maxed
      ? `${prize} and ${TUNING.MISSION_SET_MAXED_COINS} coins`
      : `${prize} and x${save.multiplier + 1}`;
    flatText(this, 128, 838, reward, TYPE.BUTTON, INK_HEX, 0);
  }
}
