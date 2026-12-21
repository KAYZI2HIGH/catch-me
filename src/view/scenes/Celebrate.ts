import type { ObstacleType } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { keyCount, OBSTACLE_INTRO, OBSTACLE_NAME } from '../copy';
import { startRun } from '../flow';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import { button, flatText, GOLD_HEX, icon, INK_HEX, panel, setScreenName, text } from '../ui/kit';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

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
  private leaving = false;

  constructor() {
    super(SCENE_KEYS.CELEBRATE);
  }

  protected override enter(services: AppServices): void {
    this.leaving = false;
    this.sound.play(SFX_KEYS.STAR);
    const card = this.payload.celebrate;
    if (card?.kind !== 'unlock') return;
    // Seen as soon as it is shown, so leaving early never repeats it.
    const save = services.getSave();
    void services.updateSave({ ...save, seenObstacles: [...save.seenObstacles, card.type] });
    this.time.delayedCall(INTRO_MS, () => this.toRun(services));
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const card = this.payload.celebrate;
    this.backdrop(frame, LIST_COVER);
    this.sunburst(frame);
    if (card?.kind === 'unlock') this.unlockCard(services, card.type, frame);
    else this.setCard(services, card?.then ?? 'results', frame);
  }

  private setCard(services: AppServices, then: 'run' | 'results', frame: ViewFrame): void {
    const { result } = this.payload;
    const { multiplier } = services.getSave();
    const atCap = result?.multiplierCapped ?? false;
    setScreenName(this, 'Set Complete');
    const title: Block = {
      h: 96,
      draw: (x, y) => {
        this.title('Set complete!', x + 250, y + 30);
        const line = atCap ? 'Your multiplier is maxed out.' : 'Your score multiplier went up.';
        flatText(this, x + 250, y + 80, line, TYPE.SMALL);
      },
    };
    const big: Block = {
      h: 190,
      draw: (x, y) => {
        panel(this, x + 110, y, 280, 190, { fill: PALETTE.RUNNER_TEAL, radius: 44 });
        const value = `x${multiplier}`;
        text(this, x + 250, y + 95, value, TYPE.HERO, undefined, 0.5, { fontSize: '96px' });
      },
    };
    const prize: Block = {
      h: 112,
      draw: (x, y) => {
        panel(this, x + 50, y, 400, 112);
        icon(this, x + 135, y + 56, UI_KEYS.KEY, 70);
        const keys = `+${keyCount(TUNING.MISSION_SET_KEYS)}`;
        const reward = atCap ? `${keys}, +${TUNING.MISSION_SET_MAXED_COINS}` : keys;
        flatText(this, x + 184, y + 56, reward, TYPE.BUTTON, undefined, 0, atCap ? 28 : 36);
      },
    };
    const cast: Block = {
      h: 172,
      draw: (x, y) => {
        this.add.image(x + 178, y + 90, ASSET_KEYS.THIEF_SPOOKED);
        this.add.image(x + 326, y + 86, ASSET_KEYS.CHASER_SATISFIED);
      },
    };
    const collect = this.wideButton('Collect', () => {
      if (then === 'run') startRun(this, services);
      else this.scene.start(SCENE_KEYS.RESULTS, { services, ...(result ? { result } : {}) });
    });
    const { two, leftX, rightX } = columns(frame);
    const { top, bottom } = contentArea(frame, 20);
    if (two) {
      drawStack([title, big], leftX, top, bottom, 32);
      drawStack([prize, cast, collect], rightX, top, bottom, 32);
    } else {
      drawStack([title, big, prize, cast, collect], leftX, top, bottom, 32);
    }
  }

  private unlockCard(services: AppServices, type: ObstacleType, frame: ViewFrame): void {
    setScreenName(this, 'New Obstacle');
    const title: Block = {
      h: 64,
      draw: (x, y) => this.title('New obstacle!', x + 250, y + 32),
    };
    const card: Block = {
      h: 460,
      draw: (x, y) => {
        panel(this, x + 40, y, 420, 460, { fill: PALETTE.UI_TEXT, radius: 36, tape: true });
        this.add.image(x + 250, y + 196, OBSTACLE_ART[type]);
        flatText(this, x + 250, y + 344, OBSTACLE_NAME[type], TYPE.LABEL, INK_HEX, 0.5, 22);
        flatText(this, x + 250, y + 392, OBSTACLE_INTRO[type], TYPE.BUTTON, INK_HEX, 0.5, 32);
      },
    };
    const { leftX } = columns({ ...frame, width: 0 });
    const { top, bottom } = contentArea(frame, 20);
    const gotIt = this.wideButton('Got it', () => this.toRun(services));
    drawStack([title, card, gotIt], leftX, top, bottom, 48);
  }

  private toRun(services: AppServices): void {
    if (this.leaving) return;
    this.leaving = true;
    startRun(this, services);
  }

  private title(value: string, x: number, y: number): void {
    text(this, x, y, value, TYPE.TITLE, GOLD_HEX, 0.5, { fontSize: '50px' });
  }

  private wideButton(label: string, onTap: () => void): Block {
    return {
      h: 104,
      draw: (x, y) =>
        button(this, x + 250, y + 52, 460, 104, { label, fontSize: 36, focusFirst: true }, onTap),
    };
  }

  private sunburst(frame: ViewFrame): void {
    const rays = this.add.graphics().fillStyle(PALETTE.LANE_MARK, 0.16);
    const reach = Math.hypot(frame.width, frame.height);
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
