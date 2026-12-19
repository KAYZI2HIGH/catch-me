import { getReviveKeyCost } from '../revive';
import type { PowerUpType } from '../state';
import { TUNING } from '../tuning';
import type { SaveData } from './save';

export type UpgradeId = 'chaosRegen' | 'chaosCap' | 'safetyNet' | `powerUp:${PowerUpType}`;
export type ShopItem = 'scoreBooster' | 'safetyNet';
export type BuyFailure = 'maxed' | 'coins' | 'keys';
export type BuyResult = { ok: true; save: SaveData } | { ok: false; reason: BuyFailure };

/** GDD §9.5: cost at level L (from 0) is round(100 × 1.6^L). */
export function upgradeCost(level: number): number {
  return Math.round(TUNING.UPGRADE_COST_BASE * Math.pow(TUNING.UPGRADE_COST_GROWTH, level));
}

export function upgradeMax(id: UpgradeId): number {
  if (id === 'chaosRegen') return TUNING.CHAOS_REGEN_MAX_LEVEL;
  if (id === 'chaosCap') return TUNING.CHAOS_CAP_MAX_LEVEL;
  if (id === 'safetyNet') return TUNING.SAFETY_NET_MAX_LEVEL;
  return TUNING.POWERUP_MAX_LEVEL;
}

export function upgradeLevel(save: SaveData, id: UpgradeId): number {
  if (id === 'chaosRegen' || id === 'chaosCap' || id === 'safetyNet') return save.upgrades[id];
  return save.upgrades.powerUpDuration[id.slice('powerUp:'.length) as PowerUpType];
}

function withLevel(save: SaveData, id: UpgradeId, level: number): SaveData {
  if (id === 'chaosRegen' || id === 'chaosCap' || id === 'safetyNet') {
    return { ...save, upgrades: { ...save.upgrades, [id]: level } };
  }
  const type = id.slice('powerUp:'.length) as PowerUpType;
  return {
    ...save,
    upgrades: {
      ...save.upgrades,
      powerUpDuration: { ...save.upgrades.powerUpDuration, [type]: level },
    },
  };
}

export function buyUpgrade(save: SaveData, id: UpgradeId): BuyResult {
  const level = upgradeLevel(save, id);
  if (level >= upgradeMax(id)) return { ok: false, reason: 'maxed' };
  const cost = upgradeCost(level);
  if (save.coins < cost) return { ok: false, reason: 'coins' };
  return { ok: true, save: withLevel({ ...save, coins: save.coins - cost }, id, level + 1) };
}

/** GDD §9.4 pre-run items, bought with coins into the inventory. */
export function itemCost(item: ShopItem): number {
  return item === 'scoreBooster' ? TUNING.SHOP_SCORE_BOOSTER_COST : TUNING.SHOP_SAFETY_NET_COST;
}

export function buyItem(save: SaveData, item: ShopItem): BuyResult {
  const cost = itemCost(item);
  if (save.coins < cost) return { ok: false, reason: 'coins' };
  const key = item === 'scoreBooster' ? 'scoreBoosters' : 'safetyNets';
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - cost,
      inventory: { ...save.inventory, [key]: save.inventory[key] + 1 },
    },
  };
}

/** GDD §7.12 key revive: 1, 2, 4, then 8 keys per further revive in the same run. */
export function payKeyRevive(save: SaveData, keyRevivesUsed: number): BuyResult {
  const cost = getReviveKeyCost(keyRevivesUsed);
  if (save.keys < cost) return { ok: false, reason: 'keys' };
  return { ok: true, save: { ...save, keys: save.keys - cost } };
}
