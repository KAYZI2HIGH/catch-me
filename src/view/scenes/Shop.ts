import Phaser from 'phaser';
import { PALETTE, SCENE_KEYS, SFX_KEYS } from '../keys';
import { FONT_STACK } from '../ui/theme';
import type { AppServices, ScenePayload } from '../services';
import { createTextButton } from '../ui/button';

export class Shop extends Phaser.Scene {
  private services: AppServices | null = null;

  constructor() {
    super(SCENE_KEYS.SHOP);
  }

  init(data?: ScenePayload): void {
    this.services = data?.services ?? null;
  }

  create(): void {
    const services = this.services;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }

    const { width, height } = this.scale;
    const save = services.getSave();

    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL);
    this.add
      .text(width / 2, 110, 'SHOP & UPGRADES', {
        fontFamily: FONT_STACK.DISPLAY,
        fontSize: '36px',
        color: PALETTE.LANE_MARK_HEX,
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        240,
        `Coins: ${save.coins}\nScore Boosters: ${save.inventory.scoreBoosters}\nSafety Nets: ${save.inventory.safetyNets}\n\n(Purchases arrive in Phase 5)`,
        {
          fontFamily: FONT_STACK.BODY,
          fontSize: '20px',
          color: PALETTE.UI_TEXT_HEX,
          align: 'center',
        },
      )
      .setOrigin(0.5);

    createTextButton(
      this,
      width / 2,
      height - 110,
      240,
      64,
      'BACK',
      PALETTE.ROAD,
      () => {
        this.scene.start(SCENE_KEYS.MENU, { services });
      },
      SFX_KEYS.UI_BACK,
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.services = null;
    });
  }
}
