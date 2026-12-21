import type { Equip } from '../../core/meta/runSetup';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea } from '../ui/columns';
import { backButton } from '../ui/header';
import { button, CREAM_HEX, panel, setScreenName, text } from '../ui/kit';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIGHT_COVER, MetaScene } from './MetaScene';

const PANEL_H = 268;
const ROAD_CX = 270;

/** Design boards "Ready / B, D, E": switch owned items on, then go. The panel stays on the road. */
export class PreRun extends MetaScene {
  private equip: Equip = { scoreBooster: false, safetyNet: false };

  constructor() {
    super(SCENE_KEYS.PRE_RUN);
  }

  protected override enter(): void {
    this.equip = { scoreBooster: false, safetyNet: false };
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const { inventory } = services.getSave();
    setScreenName(this, 'Ready');
    this.backdrop(frame, LIGHT_COVER);
    const safeTop = frame.top + frame.safeTop;
    backButton(this, columns(frame).leftX, safeTop + 56, () => this.goBack(services));
    text(this, ROAD_CX, safeTop + 180, 'READY?', TYPE.HERO);
    const y = contentArea(frame, 0).bottom - PANEL_H;
    this.add.image(ROAD_CX, y - 66, ASSET_KEYS.THIEF_RUN_01);

    panel(this, 16, y, 508, PANEL_H, { tape: true });
    this.item('scoreBooster', 'Booster', UI_KEYS.BOOSTER, inventory.scoreBoosters, 146, y + 90);
    this.item('safetyNet', 'Safety Net', UI_KEYS.SAFETY_NET, inventory.safetyNets, 394, y + 90);
    button(this, ROAD_CX, y + 208, 484, 84, { label: 'GO!', fontSize: 36, focusFirst: true }, () =>
      this.scene.start(SCENE_KEYS.GAME, { services, equip: this.equip }),
    );
  }

  protected override goBack(services: AppServices): void {
    this.scene.start(SCENE_KEYS.MENU, { services });
  }

  private item(
    key: keyof Equip,
    label: string,
    icon: string,
    owned: number,
    x: number,
    cy: number,
  ): void {
    const on = this.equip[key];
    button(
      this,
      x,
      cy,
      236,
      112,
      {
        label,
        note: owned === 0 ? 'None owned' : `${on ? 'On' : 'Off'}, ${owned}`,
        icon,
        iconSize: 52,
        fontSize: 21,
        fill: on ? PALETTE.VAN_YELLOW : PALETTE.ROAD,
        ...(on ? {} : { color: CREAM_HEX }),
      },
      () => {
        if (owned === 0) return;
        this.equip = { ...this.equip, [key]: !on };
        this.redraw();
      },
    );
  }
}
