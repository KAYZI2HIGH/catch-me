import { TUNING } from '../../core/tuning';
import {
  buyItem,
  buyUpgrade,
  itemCost,
  upgradeCost,
  upgradeLevel,
  upgradeMax,
  type BuyResult,
  type ShopItem,
} from '../../core/meta/economy';
import type { SaveData } from '../../core/meta/save';
import { formatNumber, UPGRADE_ROWS } from '../copy';
import { ASSET_KEYS, PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { columns, contentArea, drawStack, type Block } from '../ui/columns';
import { frameScene } from '../stage';
import { button, CREAM_HEX, flatText, GOLD_HEX, icon, panel, setScreenName } from '../ui/kit';
import { screenHeader } from '../ui/header';
import { flyTo, shake } from '../ui/motion';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { LIST_COVER, MetaScene } from './MetaScene';

const HINT = 'Use one of each per run.\nSwitch them on before you start.';

type Tab = 'boosters' | 'upgrades';

const ITEMS: readonly { item: ShopItem; name: string; note: string; icon: string }[] = [
  {
    item: 'scoreBooster',
    name: 'Score Booster',
    note: `Start the run with +${TUNING.SCORE_BOOSTER_BONUS} on your multiplier.`,
    icon: UI_KEYS.BOOSTER,
  },
  {
    item: 'safetyNet',
    name: 'Safety Net',
    note: 'Stops the first escape of the run.',
    icon: UI_KEYS.SAFETY_NET,
  },
];

/** Canvas boards "4. Shop". Prices come from core/tuning.ts (GDD §9.4, §9.5), not the mockup. */
export class Shop extends MetaScene {
  constructor() {
    super(SCENE_KEYS.SHOP);
  }

  protected override goBack(services: AppServices): void {
    this.scene.start(SCENE_KEYS.MENU, { services });
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    const save = services.getSave();
    const tab: Tab = this.payload.shopTab ?? 'boosters';
    setScreenName(this, tab === 'boosters' ? 'Shop' : 'Shop Upgrades');
    this.backdrop(frame, LIST_COVER);
    const back = (): void => this.goBack(services);
    screenHeader(this, frame, 'Shop', back, formatNumber(save.coins));

    const { two, leftX, rightX } = columns(frame);
    const { top, bottom } = contentArea(frame, 104);
    const tabs: Block = { h: 80, draw: (x, y) => this.tabs(services, tab, x, y + 40) };
    if (tab === 'boosters') {
      const items: Block[] = ITEMS.map((item) => ({
        h: 220,
        draw: (x, y) => this.itemCard(services, save, item, x, y),
      }));
      const hint: Block = {
        h: 56,
        draw: (x, y) =>
          flatText(this, x + 250, y + 28, HINT, TYPE.BODY)
            .setAlign('center')
            .setLineSpacing(4),
      };
      const pip: Block = {
        h: 150,
        draw: (x, y) => this.add.image(x + 250, y + 75, ASSET_KEYS.THIEF_RUN_01),
      };
      if (two) {
        drawStack([tabs, hint, pip], leftX, top, bottom, 24);
        drawStack(items, rightX, top, bottom, 24);
      } else {
        drawStack([tabs, ...items, hint, pip], leftX, top, bottom, 24);
      }
      return;
    }
    const rows: Block[] = UPGRADE_ROWS.map((row) => ({
      h: 100,
      draw: (x, y) => this.upgradeRow(services, save, row, x, y),
    }));
    if (two) {
      tabs.draw(20, top + 8);
      drawStack(rows.slice(0, 4), leftX, top + 104, bottom, 12);
      drawStack(rows.slice(4), rightX, top + 104, bottom - 112, 12);
    } else {
      drawStack([tabs, ...rows], leftX, top, bottom, 16);
    }
  }

  private tabs(services: AppServices, tab: Tab, x: number, cy: number): void {
    const add = (own: Tab, label: string, cx: number): void => {
      const fill = tab === own ? PALETTE.VAN_YELLOW : PALETTE.UI_TEXT;
      button(this, cx, cy, 246, 80, { label, fill, fontSize: 25 }, () => {
        if (tab !== own) this.scene.restart({ services, shopTab: own });
      });
    };
    add('boosters', 'Boosters', x + 123);
    add('upgrades', 'Upgrades', x + 377);
  }

  private itemCard(
    services: AppServices,
    save: SaveData,
    { item, name, note, icon: key }: (typeof ITEMS)[number],
    x: number,
    y: number,
  ): void {
    panel(this, x, y, 500, 220, { tape: true });
    panel(this, x + 18, y + 36, 104, 104, { fill: PALETTE.ROAD, radius: 24 });
    icon(this, x + 70, y + 88, key, 80);
    flatText(this, x + 140, y + 52, name, TYPE.BUTTON, CREAM_HEX, 0);
    flatText(this, x + 140, y + 74, note, TYPE.BODY, CREAM_HEX, 0)
      .setOrigin(0, 0)
      .setWordWrapWidth(340);
    const owned =
      item === 'scoreBooster' ? save.inventory.scoreBoosters : save.inventory.safetyNets;
    flatText(this, x + 20, y + 172, `${owned} owned`, TYPE.LABEL, GOLD_HEX, 0);
    this.priceButton(services, x + 394, y + 162, 176, itemCost(item), save, 'boosters', () =>
      buyItem(services.getSave(), item),
    );
  }

  private upgradeRow(
    services: AppServices,
    save: SaveData,
    { id, name, note, icon: key }: (typeof UPGRADE_ROWS)[number],
    x: number,
    y: number,
  ): void {
    const level = upgradeLevel(save, id);
    const max = upgradeMax(id);
    panel(this, x, y, 500, 100, { radius: 24 });
    panel(this, x + 10, y + 14, 72, 72, { fill: PALETTE.ROAD, radius: 18 });
    icon(this, x + 46, y + 50, key, 56);
    flatText(this, x + 94, y + 23, name, TYPE.LABEL, CREAM_HEX, 0, 21);
    flatText(this, x + 94, y + 50, note, TYPE.BODY, CREAM_HEX, 0);
    for (let pip = 0; pip < max; pip++) {
      this.add
        .rectangle(x + 101 + pip * 20, y + 77, 13, 13, PALETTE.RUNNER_TEAL, pip < level ? 1 : 0)
        .setRounded(5)
        .setStrokeStyle(2, pip < level ? PALETTE.RUNNER_TEAL : PALETTE.UI_TEXT);
    }
    if (level >= max) {
      panel(this, x + 354, y + 12, 134, 76, { fill: PALETTE.UI_PANEL, radius: 18 }).setStrokeStyle(
        4,
        PALETTE.GO,
      );
      icon(this, x + 396, y + 50, UI_KEYS.CHECK, 30);
      flatText(this, x + 440, y + 50, 'Max', TYPE.LABEL);
      return;
    }
    this.priceButton(services, x + 421, y + 50, 138, upgradeCost(level), save, 'upgrades', () =>
      buyUpgrade(services.getSave(), id),
    );
  }

  /** Yellow when affordable; dark with a red edge, and a buzz on tap, when not. */
  private priceButton(
    services: AppServices,
    x: number,
    y: number,
    w: number,
    cost: number,
    save: SaveData,
    tab: Tab,
    buy: () => BuyResult,
  ): void {
    const affordable = save.coins >= cost;
    const price = button(
      this,
      x,
      y,
      w,
      80,
      {
        label: formatNumber(cost),
        icon: UI_KEYS.COIN,
        iconSize: 30,
        fontSize: 20,
        radius: 20,
        fill: affordable ? PALETTE.VAN_YELLOW : PALETTE.ROAD,
        stroke: affordable ? PALETTE.UI_PANEL : PALETTE.WARNING,
        ...(affordable ? {} : { color: CREAM_HEX }),
        sfx: affordable ? SFX_KEYS.UPGRADE_BUY : SFX_KEYS.UI_BUZZ,
      },
      () => {
        const result = buy();
        if (!result.ok) {
          shake(this, price.root);
          return;
        }
        void services.updateSave(result.save);
        // Drawn again in place, so only the coin moves: a coin leaves the balance for what was bought.
        this.payload = { ...this.payload, shopTab: tab };
        this.redraw();
        const frame = frameScene(this);
        const balance = { x: columns(frame).endX - 40, y: frame.top + frame.safeTop + 56 };
        const coin = this.add.image(balance.x, balance.y, UI_KEYS.COIN).setDisplaySize(36, 36);
        flyTo(this, coin, { x, y });
      },
    );
  }
}
