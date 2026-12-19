import { toggleSound } from '../flow';
import { LARGE_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  button,
  CREAM_HEX,
  flatText,
  icon,
  panel,
  roadBackdrop,
  screenHeader,
  setScreenName,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Canvas board "11. Settings". */
export class Settings extends MetaScene {
  constructor() {
    super(SCENE_KEYS.SETTINGS);
  }

  protected build(services: AppServices): void {
    const muted = services.isAudioMuted();
    setScreenName(this, 'Settings');
    roadBackdrop(this);
    screenHeader(this, 'Settings', () => this.scene.start(SCENE_KEYS.MENU, { services }));
    panel(this, 20, 130, 500, 162);
    icon(this, 80, 211, muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON, 60);
    flatText(this, 130, 211, 'Sound', TYPE.BUTTON, CREAM_HEX, 0);
    button(
      this,
      420,
      211,
      150,
      80,
      {
        label: muted ? 'Off' : 'On',
        fill: muted ? PALETTE.ROAD : PALETTE.GO,
        stroke: PALETTE.UI_TEXT,
        radius: 40,
        ...(muted ? { color: CREAM_HEX } : {}),
      },
      () => {
        toggleSound(services);
        this.scene.restart({ services });
      },
    );
    this.add.image(270, 660, LARGE_KEYS.THIEF);
  }
}
