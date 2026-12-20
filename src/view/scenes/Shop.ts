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
import { PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import {
  button,
  CREAM_HEX,
  flatText,
  GOLD_HEX,
  icon,
  panel,
  roadBackdrop,
  screenHeader,
  setScreenName,
} from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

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

  protected build(services: AppServices): void {
    const save = services.getSave();
    const tab: Tab = this.payload.shopTab ?? 'boosters';
    setScreenName(this, tab === 'boosters' ? 'Shop' : 'Shop Upgrades');
    roadBackdrop(this);
    screenHeader(
      this,
      'Shop',
      () => this.scene.start(SCENE_KEYS.MENU, { services }),
      formatNumber(save.coins),
    );
    this.tabButton(services, tab, 'boosters', 'Boosters', 142);
    this.tabButton(services, tab, 'upgrades', 'Upgrades', 396);
    if (tab === 'boosters') this.buildItems(services, save);
    else this.buildUpgrades(services, save);
  }

  private tabButton(services: AppServices, tab: Tab, own: Tab, label: string, x: number): void {
    const fill = tab === own ? PALETTE.VAN_YELLOW : PALETTE.UI_TEXT;
    button(this, x, 149, 240, 74, { label, fill, fontSize: 26 }, () => {
      if (tab !== own) this.scene.restart({ services, shopTab: own });
    });
  }

  private buildItems(services: AppServices, save: SaveData): void {
    ITEMS.forEach(({ item, name, note, icon: key }, i) => {
      const y = 212 + i * 232;
      panel(this, 20, y, 500, 214, { tape: true });
      panel(this, 38, y + 36, 104, 104, { fill: PALETTE.ROAD, radius: 24 });
      icon(this, 90, y + 88, key, 76);
      flatText(this, 160, y + 54, name, TYPE.BUTTON, CREAM_HEX, 0);
      flatText(this, 160, y + 90, note, TYPE.SMALL, CREAM_HEX, 0);
      const owned =
        item === 'scoreBooster' ? save.inventory.scoreBoosters : save.inventory.safetyNets;
      flatText(this, 40, y + 170, `${owned} owned`, TYPE.LABEL, GOLD_HEX, 0);
      this.priceButton(services, 414, y + 158, 168, itemCost(item), save, 'boosters', () =>
        buyItem(services.getSave(), item),
      );
    });
    const hint = 'Use one of each per run.\nSwitch them on before you start.';
    flatText(this, 270, 718, hint, TYPE.BODY).setAlign('center');
  }

  private buildUpgrades(services: AppServices, save: SaveData): void {
    UPGRADE_ROWS.forEach(({ id, name, note, icon: key }, i) => {
      const y = 204 + i * 106;
      const level = upgradeLevel(save, id);
      const max = upgradeMax(id);
      panel(this, 20, y, 500, 98, { radius: 24 });
      panel(this, 32, y + 13, 72, 72, { fill: PALETTE.ROAD, radius: 18 });
      icon(this, 68, y + 49, key, 54);
      flatText(this, 116, y + 24, name, TYPE.LABEL, CREAM_HEX, 0);
      flatText(this, 116, y + 49, note, TYPE.SMALL, CREAM_HEX, 0);
      for (let pip = 0; pip < max; pip++) {
        this.add
          .rectangle(123 + pip * 20, y + 76, 13, 13, PALETTE.RUNNER_TEAL, pip < level ? 1 : 0)
          .setRounded(5)
          .setStrokeStyle(2, pip < level ? PALETTE.RUNNER_TEAL : PALETTE.UI_TEXT);
      }
      if (level >= max) {
        panel(this, 376, y + 16, 130, 66, { fill: PALETTE.ROAD, radius: 20, stroke: PALETTE.GO });
        icon(this, 410, y + 49, UI_KEYS.CHECK, 34);
        flatText(this, 462, y + 49, 'Max', TYPE.LABEL);
        return;
      }
      this.priceButton(services, 441, y + 49, 130, upgradeCost(level), save, 'upgrades', () =>
        buyUpgrade(services.getSave(), id),
      );
    });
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
    button(
      this,
      x,
      y,
      w,
      66,
      {
        label: formatNumber(cost),
        icon: UI_KEYS.COIN,
        iconSize: 30,
        fontSize: 22,
        fill: affordable ? PALETTE.VAN_YELLOW : PALETTE.ROAD,
        stroke: affordable ? PALETTE.UI_PANEL : PALETTE.WARNING,
        ...(affordable ? {} : { color: CREAM_HEX }),
        sfx: affordable ? SFX_KEYS.UPGRADE_BUY : SFX_KEYS.UI_BUZZ,
      },
      () => {
        const result = buy();
        if (!result.ok) return;
        void services.updateSave(result.save);
        this.scene.restart({ services, shopTab: tab });
      },
    );
  }
}
