import { ensureMissions } from '../../core/meta/applyRun';
import { rankFor } from '../../core/meta/rank';
import { formatNumber } from '../copy';
import { startRun, toggleSound } from '../flow';
import { ASSET_KEYS, LARGE_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  balanceChip,
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  INK_HEX,
  panel,
  setScreenName,
  text,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Canvas board "2. Main menu". The logo is live text until the batch H logo. */
export class Menu extends MetaScene {
  constructor() {
    super(SCENE_KEYS.MENU);
  }

  protected build(services: AppServices): void {
    const { width, height } = this.scale;
    const save = ensureMissions(services.getSave());
    setScreenName(this, 'Menu');
    this.add.image(width / 2, height / 2, ASSET_KEYS.BG_DOWNTOWN);

    const right = balanceChip(this, 12, 45, UI_KEYS.COIN, formatNumber(save.coins), 'left');
    balanceChip(this, right + 8, 45, UI_KEYS.KEY, formatNumber(save.keys), 'left');
    const sound = button(
      this,
      492,
      47,
      64,
      64,
      { icon: UI_KEYS.SOUND_ON, iconSize: 44, fill: PALETTE.UI_PANEL },
      () => setSoundIcon(toggleSound(services)),
    );
    const soundIcon = sound.root.list[1] as Phaser.GameObjects.Image;
    const setSoundIcon = (muted: boolean): void => {
      soundIcon.setTexture(muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON).setDisplaySize(44, 44);
    };
    setSoundIcon(services.isAudioMuted());

    this.word('CATCH', 168, 92, GOLD_HEX);
    this.word('ME', 266, 92, CREAM_HEX);

    this.add.image(158, 560, LARGE_KEYS.CHASER);
    this.add.image(376, 566, LARGE_KEYS.THIEF);

    panel(this, 20, 690, 500, 50, { radius: 25 });
    flatText(this, 42, 715, `Rank ${rankFor(save.lifetimeBusts)}`, TYPE.LABEL, CREAM_HEX, 0);
    panel(this, 240, 699, 60, 32, { fill: PALETTE.RUNNER_TEAL, radius: 12 });
    flatText(this, 270, 715, `x${save.multiplier}`, TYPE.LABEL, INK_HEX);
    flatText(this, 498, 715, `Best ${formatNumber(save.bestScore)}`, TYPE.SMALL, CREAM_HEX, 1);

    button(
      this,
      270,
      805,
      496,
      96,
      { label: 'PLAY', icon: UI_KEYS.PLAY, iconSize: 52, fontSize: 44 },
      () => startRun(this, services),
    );
    button(
      this,
      125,
      908,
      206,
      72,
      { label: 'Missions', icon: UI_KEYS.MISSION, fill: PALETTE.UI_TEXT, fontSize: 24 },
      () => this.scene.start(SCENE_KEYS.MISSIONS, { services }),
    );
    button(
      this,
      317,
      908,
      160,
      72,
      { label: 'Shop', icon: UI_KEYS.COIN, fill: PALETTE.RUNNER_TEAL, fontSize: 24 },
      () => this.scene.start(SCENE_KEYS.SHOP, { services }),
    );
    button(
      this,
      463,
      908,
      108,
      72,
      { icon: UI_KEYS.SETTINGS, iconSize: 46, fill: PALETTE.ROAD },
      () => this.scene.start(SCENE_KEYS.SETTINGS, { services }),
    );
  }

  /** One word of the logo, each letter tipped a little. */
  private word(letters: string, y: number, size: number, color: string): void {
    const parts = [...letters].map((letter, i) =>
      text(this, 0, y + (i % 2 === 0 ? 4 : -4), letter, TYPE.HERO, color, 0.5, {
        fontSize: `${size}px`,
        strokeThickness: 16,
      }).setAngle(i % 2 === 0 ? -5 : 4),
    );
    // Letters overlap by their outlines.
    const total = parts.reduce((sum, part) => sum + part.width - 18, 0);
    let x = this.scale.width / 2 - total / 2;
    for (const part of parts) {
      part.setX(x + (part.width - 18) / 2);
      x += part.width - 18;
    }
  }
}
