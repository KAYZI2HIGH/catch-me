import type Phaser from 'phaser';
import { ensureMissions } from '../../core/meta/applyRun';
import { rankFor } from '../../core/meta/rank';
import type { SaveData } from '../../core/meta/save';
import { formatNumber } from '../copy';
import { startRun, toggleSound } from '../flow';
import { LARGE_KEYS, PALETTE, SCENE_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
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
import { bob, popIn } from '../ui/motion';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { MetaScene } from './MetaScene';

/** Design boards "Menu / B, D, E". The logo is live text until the batch H logo. */
export class Menu extends MetaScene {
  /** A slow stroll down the street behind the title. */
  protected override readonly streetDrift = 2.5;

  constructor() {
    super(SCENE_KEYS.MENU);
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const save = ensureMissions(services.getSave());
    setScreenName(this, 'Menu');
    this.backdrop(frame, 0);
    const { two, leftX, rightX, endX } = columns(frame);

    const barY = frame.top + frame.safeTop + 41;
    const right = balanceChip(this, leftX, barY, UI_KEYS.COIN, formatNumber(save.coins), 'left');
    balanceChip(this, right + 8, barY, UI_KEYS.KEY, formatNumber(save.keys), 'left');
    this.soundButton(services, endX - 32, barY);

    const art: Block[] = [
      { h: 250, draw: (x, y) => this.logo(x + 250, y + 125) },
      {
        h: 250,
        draw: (x, y) => {
          // Idle loops out of step, so the two never bob together.
          bob(this, this.add.image(x + 138, y + 125, LARGE_KEYS.CHASER), 5, 1100);
          const thief = this.add.image(x + 356, y + 131, LARGE_KEYS.THIEF);
          bob(this, thief, 8, 700);
          this.tweens.add({
            targets: thief,
            angle: { from: -3, to: 3 },
            duration: 1400,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
          });
        },
      },
    ];
    const actions: Block[] = [
      { h: 56, draw: (x, y) => this.rankStrip(save, x, y) },
      {
        h: 104,
        draw: (x, y) =>
          button(
            this,
            x + 250,
            y + 52,
            500,
            104,
            {
              label: 'PLAY',
              icon: UI_KEYS.PLAY,
              iconSize: 50,
              fontSize: 46,
              focusFirst: true,
              attention: true,
            },
            () => startRun(this, services),
          ),
      },
      { h: 80, draw: (x, y) => this.links(services, x, y + 40) },
    ];
    const { top, bottom } = contentArea(frame, 84);
    if (two) {
      drawStack(art, leftX, top, bottom);
      drawStack(actions, rightX, top, bottom);
    } else {
      drawStack([...art, ...actions], leftX, top, bottom);
    }
  }

  private soundButton(services: AppServices, x: number, y: number): void {
    const sound = button(
      this,
      x,
      y,
      64,
      64,
      { icon: UI_KEYS.SOUND_ON, iconSize: 44, fill: PALETTE.UI_PANEL },
      () => setIcon(toggleSound(services)),
    );
    const glyph = sound.face.list[sound.face.list.length - 1] as Phaser.GameObjects.Image;
    const setIcon = (muted: boolean): void => {
      glyph.setTexture(muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON).setDisplaySize(44, 44);
    };
    setIcon(services.isAudioMuted());
  }

  private rankStrip(save: SaveData, x: number, y: number): void {
    const cy = y + 28;
    panel(this, x, y, 500, 56, { radius: 28 });
    flatText(this, x + 20, cy, `Rank ${rankFor(save.lifetimeBusts)}`, TYPE.LABEL, CREAM_HEX, 0, 22);
    panel(this, x + 216, y + 10, 68, 36, { fill: PALETTE.RUNNER_TEAL, radius: 12 });
    flatText(this, x + 250, cy, `x${save.multiplier}`, TYPE.LABEL, INK_HEX, 0.5, 22);
    flatText(this, x + 480, cy, `Best ${formatNumber(save.bestScore)}`, TYPE.SMALL, CREAM_HEX, 1);
  }

  private links(services: AppServices, x: number, cy: number): void {
    button(
      this,
      x + 103,
      cy,
      206,
      80,
      { label: 'Missions', icon: UI_KEYS.MISSION, fill: PALETTE.UI_TEXT, fontSize: 22 },
      () => this.scene.start(SCENE_KEYS.MISSIONS, { services }),
    );
    button(
      this,
      x + 297,
      cy,
      166,
      80,
      { label: 'Shop', icon: UI_KEYS.COIN, fill: PALETTE.RUNNER_TEAL, fontSize: 22 },
      () => this.scene.start(SCENE_KEYS.SHOP, { services }),
    );
    button(
      this,
      x + 444,
      cy,
      112,
      80,
      { icon: UI_KEYS.SETTINGS, iconSize: 46, fill: PALETTE.UI_TEXT },
      () => this.scene.start(SCENE_KEYS.SETTINGS, { services }),
    );
  }

  private logo(cx: number, cy: number): void {
    this.word('CATCH', cx, cy - 52, GOLD_HEX);
    this.word('ME', cx, cy + 46, CREAM_HEX);
  }

  /** One word of the logo, each letter tipped a little. */
  private word(letters: string, cx: number, y: number, color: string): void {
    const parts = [...letters].map((letter, i) =>
      text(this, 0, y + (i % 2 === 0 ? 4 : -4), letter, TYPE.HERO, color, 0.5, {
        fontSize: '92px',
        strokeThickness: 16,
      }).setAngle(i % 2 === 0 ? -5 : 4),
    );
    // Letters overlap by their outlines.
    const total = parts.reduce((sum, part) => sum + part.width - 18, 0);
    let x = cx - total / 2;
    const first = color === GOLD_HEX ? 0 : 5;
    parts.forEach((part, i) => {
      part.setX(x + (part.width - 18) / 2);
      x += part.width - 18;
      // Letters bounce in one after another, then float in a slow wave.
      if (this.opening) popIn(this, part, (first + i) * 35, 0.2);
      bob(this, part, 4, 1000, 400 + (first + i) * 90);
    });
  }
}
