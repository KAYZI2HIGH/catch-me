import type { ObstacleType } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { keyCount, OBSTACLE_INTRO, OBSTACLE_NAME } from '../copy';
import { startRun } from '../flow';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  button,
  flatText,
  GOLD_HEX,
  icon,
  INK_HEX,
  panel,
  roadBackdrop,
  setScreenName,
  text,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** GDD §9.3: the intro card shows for 2 seconds; a tap skips it. */
const INTRO_MS = 2000;
const RAYS = 12;

const OBSTACLE_ART: Record<ObstacleType, string> = {
  barrier: ASSET_KEYS.OBS_BARRIER,
  oil: ASSET_KEYS.OBS_OIL,
  van: ASSET_KEYS.OBS_VAN,
  dog: ASSET_KEYS.DOG_RUN_01,
  scooter: ASSET_KEYS.OBS_SCOOTER,
  barrel: ASSET_KEYS.OBS_BARREL,
};

/** Canvas boards "3c. Set complete" and "10. New obstacle unlocked". */
export class Celebrate extends MetaScene {
  constructor() {
    super(SCENE_KEYS.CELEBRATE);
  }

  protected build(services: AppServices): void {
    const card = this.payload.celebrate;
    roadBackdrop(this);
    this.sunburst();
    this.sound.play(SFX_KEYS.STAR);
    if (card?.kind === 'unlock') this.unlockCard(services, card.type);
    else this.setCard(services, card?.then ?? 'results');
  }

  private setCard(services: AppServices, then: 'run' | 'results'): void {
    const { result } = this.payload;
    const { multiplier } = services.getSave();
    const atCap = result?.multiplierCapped ?? false;
    setScreenName(this, 'Set Complete');
    text(this, 270, 127, 'Set complete!', TYPE.TITLE, GOLD_HEX, 0.5, { fontSize: '46px' });
    const line = atCap ? 'Your multiplier is maxed out.' : 'Your score multiplier went up.';
    flatText(this, 270, 178, line, TYPE.BODY);
    panel(this, 140, 290, 260, 170, {
      fill: PALETTE.RUNNER_TEAL,
      radius: 44,
      stroke: PALETTE.UI_PANEL,
    });
    text(this, 270, 375, `x${multiplier}`, TYPE.HERO, undefined, 0.5, { fontSize: '88px' });
    panel(this, 90, 500, 360, 110);
    icon(this, 170, 555, UI_KEYS.KEY, 60);
    const prize = `+${keyCount(TUNING.MISSION_SET_KEYS)}`;
    const reward = atCap ? `${prize}, +${TUNING.MISSION_SET_MAXED_COINS}` : prize;
    flatText(this, 212, 555, reward, TYPE.BUTTON, undefined, 0);
    this.add.image(200, 700, ASSET_KEYS.THIEF_SPOOKED);
    this.add.image(346, 694, ASSET_KEYS.CHASER_SATISFIED);
    button(this, 270, 850, 452, 96, { label: 'Collect', fontSize: 34 }, () => {
      if (then === 'run') startRun(this, services);
      else this.scene.start(SCENE_KEYS.RESULTS, { services, ...(result ? { result } : {}) });
    });
  }

  private unlockCard(services: AppServices, type: ObstacleType): void {
    setScreenName(this, 'New Obstacle');
    // Seen as soon as it is shown, so leaving early never repeats it.
    const save = services.getSave();
    void services.updateSave({ ...save, seenObstacles: [...save.seenObstacles, type] });
    text(this, 270, 127, 'New obstacle!', TYPE.TITLE, GOLD_HEX, 0.5, { fontSize: '46px' });
    panel(this, 64, 204, 412, 450, {
      fill: PALETTE.UI_TEXT,
      radius: 32,
      tape: true,
      stroke: PALETTE.UI_PANEL,
    });
    this.add.image(270, 394, OBSTACLE_ART[type]);
    flatText(this, 270, 550, OBSTACLE_NAME[type], TYPE.LABEL, INK_HEX);
    flatText(this, 270, 592, OBSTACLE_INTRO[type], TYPE.BUTTON, INK_HEX);
    let left = false;
    const next = (): void => {
      if (left) return;
      left = true;
      startRun(this, services);
    };
    button(this, 270, 780, 452, 96, { label: 'Got it', fontSize: 34 }, next);
    this.time.delayedCall(INTRO_MS, next);
  }

  private sunburst(): void {
    const rays = this.add.graphics().fillStyle(PALETTE.LANE_MARK, 0.16);
    const reach = 900;
    const arc = Math.PI / RAYS;
    for (let i = 0; i < RAYS; i++) {
      const from = i * arc * 2;
      rays.fillTriangle(
        270,
        375,
        270 + Math.cos(from) * reach,
        375 + Math.sin(from) * reach,
        270 + Math.cos(from + arc) * reach,
        375 + Math.sin(from + arc) * reach,
      );
    }
  }
}
