import type { Equip } from '../../core/meta/runSetup';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { button, CREAM_HEX, panel, setScreenName, text } from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Canvas board "5. Pre-run strip" (GDD §9.4): switch owned items on for this run. */
export class PreRun extends MetaScene {
  constructor() {
    super(SCENE_KEYS.PRE_RUN);
  }

  protected build(services: AppServices): void {
    const { width, height } = this.scale;
    const { inventory } = services.getSave();
    const equip: Equip = this.payload.equip ?? { scoreBooster: false, safetyNet: false };
    setScreenName(this, 'Ready');
    this.add.image(width / 2, height / 2, ASSET_KEYS.BG_DOWNTOWN);
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL, 0.4);
    text(this, width / 2, 180, 'READY?', TYPE.HERO);
    this.add.image(width / 2, 620, ASSET_KEYS.THIEF_RUN_01);

    panel(this, 16, 684, 508, 264, { tape: true });
    const item = (
      key: keyof Equip,
      label: string,
      iconKey: string,
      owned: number,
      x: number,
    ): void => {
      const on = equip[key];
      const state = owned === 0 ? 'None owned' : `${on ? 'On' : 'Off'}, ${owned} owned`;
      button(
        this,
        x,
        774,
        234,
        112,
        {
          label,
          note: state,
          icon: iconKey,
          iconSize: 56,
          fontSize: 20,
          fill: on ? PALETTE.VAN_YELLOW : PALETTE.ROAD,
          ...(on ? {} : { color: CREAM_HEX }),
        },
        () => {
          if (owned > 0) this.scene.restart({ services, equip: { ...equip, [key]: !on } });
        },
      );
    };
    item('scoreBooster', 'Booster', UI_KEYS.BOOSTER, inventory.scoreBoosters, 147);
    item('safetyNet', 'Safety Net', UI_KEYS.SAFETY_NET, inventory.safetyNets, 393);
    button(this, width / 2, 888, 476, 80, { label: 'GO!', fontSize: 34 }, () =>
      this.scene.start(SCENE_KEYS.GAME, { services, equip }),
    );
  }
}
