import { toggleSound } from '../flow';
import { LARGE_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import { drawAllControls, SETTINGS_CONTROLS_H } from '../ui/ControlsList';
import { button, CREAM_HEX, flatText, icon, INK_HEX, panel, setScreenName } from '../ui/kit';
import { screenHeader } from '../ui/header';
import { prefersReducedMotion } from '../ui/motion';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

const ONE_COLUMN_X = 20;

/** Design boards "Settings / B, D, E". */
export class Settings extends MetaScene {
  /** Set by a tap on the switch, so only that redraw slides the knob. */
  private switched = false;

  constructor() {
    super(SCENE_KEYS.SETTINGS);
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    setScreenName(this, 'Settings');
    this.backdrop(frame, LIST_COVER);
    screenHeader(this, frame, 'Settings', () => this.goBack(services));
    const sound: Block = { h: 164, draw: (x, y) => this.soundRow(services, x, y) };
    const pip: Block = {
      h: 240,
      draw: (x, y) => this.add.image(x + 250, y + 120, LARGE_KEYS.THIEF),
    };
    const { two, leftX, rightX } = columns(frame);
    const { top, bottom } = contentArea(frame, 104);
    // Keys are listed on computers only, where the wide window has a second column for them.
    const keys = two && services.adapter.deviceType === 'desktop';
    drawStack([sound, pip], keys ? leftX : ONE_COLUMN_X, top, bottom, 64);
    if (keys) {
      const draw = (x: number, y: number): void => drawAllControls(this, x, y);
      drawStack([{ h: SETTINGS_CONTROLS_H, draw }], rightX, top, bottom);
    }
  }

  protected override goBack(services: AppServices): void {
    this.scene.start(SCENE_KEYS.MENU, { services });
  }

  private soundRow(services: AppServices, x: number, y: number): void {
    const muted = services.isAudioMuted();
    const cy = y + 82;
    panel(this, x, y, 500, 164);
    icon(this, x + 59, cy, muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON, 70);
    flatText(this, x + 112, cy, 'Sound', TYPE.BUTTON, CREAM_HEX, 0, 30);
    button(
      this,
      x + 399,
      cy,
      154,
      84,
      {
        fill: muted ? PALETTE.ROAD : PALETTE.GO,
        stroke: PALETTE.UI_TEXT,
        radius: 42,
        focusFirst: true,
      },
      () => {
        toggleSound(services);
        this.switched = true;
        this.redraw();
      },
    );
    // A switch: the knob sits on the side it was pushed to, the word on the other.
    const side = muted ? -1 : 1;
    const knob = this.add
      .circle(x + 399 + side * 35, cy, 27, PALETTE.UI_TEXT)
      .setStrokeStyle(6, PALETTE.UI_PANEL);
    if (this.switched && !prefersReducedMotion()) {
      // Slides over from where it was.
      const to = knob.x;
      knob.setX(x + 399 - side * 35);
      this.tweens.add({ targets: knob, x: to, duration: 180, ease: 'Back.easeOut' });
    }
    this.switched = false;
    const word = muted ? 'Off' : 'On';
    flatText(this, x + 399 - side * 26, cy, word, TYPE.LABEL, muted ? CREAM_HEX : INK_HEX, 0.5, 22);
  }
}
