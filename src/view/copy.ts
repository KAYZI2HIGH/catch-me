import type { UpgradeId } from '../core/meta/economy';
import { parseMissionId } from '../core/meta/missions';
import type { MissionItemSave } from '../core/meta/save';
import type { ObstacleType } from '../core/state';
import { powerUpIconKey, trayIconKey, UI_KEYS } from './keys';

/** Player-facing words for the meta screens. Phaser-free so they can be unit tested. */
export const OBSTACLE_NAME: Record<ObstacleType, string> = {
  barrier: 'Barrier',
  oil: 'Oil slick',
  van: 'Delivery van',
  dog: 'Stray dog',
  scooter: 'Scooter',
  barrel: 'Rolling barrel',
};

/** GDD §9.3 intro card: three words per obstacle. */
export const OBSTACLE_INTRO: Record<ObstacleType, string> = {
  barrier: 'Blocks one lane',
  oil: 'Makes him slip',
  van: 'Blocks two lanes',
  dog: 'Scares him sideways',
  scooter: 'Crosses every lane',
  barrel: 'Rolls at him',
};

const STUMBLE_MISSION: Record<ObstacleType, (n: number) => string> = {
  barrier: (n) => `Trip him ${n} times with barriers`,
  oil: (n) => `Slip him ${n} times on oil`,
  van: (n) => `Trip him ${n} times with vans`,
  dog: (n) => `Trip him ${n} times with dogs`,
  scooter: (n) => `Trip him ${n} times with scooters`,
  barrel: (n) => `Trip him ${n} times with barrels`,
};

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "1 key", "2 keys". */
export function keyCount(keys: number): string {
  return `${keys} ${keys === 1 ? 'key' : 'keys'}`;
}

export function formatNumber(n: number): string {
  return Math.floor(n).toLocaleString('en-US');
}

export function missionText(mission: MissionItemSave): string {
  const info = parseMissionId(mission.id);
  const n = mission.target;
  switch (info?.kind) {
    case 'busts_in_run':
      return `Bust ${plural(n, 'thief', 'thieves')} in one run`;
    case 'distance_in_run':
      return `Chase for ${formatNumber(n)} m in one run`;
    case 'coins_in_run':
      return `Collect ${plural(n, 'coin')} in one run`;
    case 'powerups_in_run':
      return `Use ${plural(n, 'power-up')} in one run`;
    case 'heat_reach':
      return `Reach heat ${n}`;
    case 'trap_stumbles':
      return `Trip him ${n === 1 ? 'once' : `${n} times`} in a full trap`;
    case 'stumbles_by_type':
      return STUMBLE_MISSION[info.obstacle ?? 'barrier'](n);
    case 'clean_run_busts':
      return `Bust ${n} in one run, no net or revive`;
    default:
      return 'Mission';
  }
}

export function missionIcon(mission: MissionItemSave): string {
  const info = parseMissionId(mission.id);
  switch (info?.kind) {
    case 'busts_in_run':
    case 'clean_run_busts':
      return UI_KEYS.THIEF_HEAD;
    case 'distance_in_run':
      return powerUpIconKey('sprint');
    case 'coins_in_run':
      return UI_KEYS.COIN;
    case 'powerups_in_run':
      return powerUpIconKey('chaos_surge');
    case 'heat_reach':
      return UI_KEYS.HEAT;
    case 'stumbles_by_type':
      return trayIconKey(info.obstacle ?? 'barrier');
    default:
      return UI_KEYS.MISSION;
  }
}

/** Shop upgrade rows in the order of the design (board "4c"). */
export const UPGRADE_ROWS: readonly { id: UpgradeId; name: string; note: string; icon: string }[] =
  [
    {
      id: 'chaosRegen',
      name: 'Chaos Regen',
      note: 'Chaos refills faster',
      icon: UI_KEYS.CHAOS_REGEN,
    },
    { id: 'chaosCap', name: 'Chaos Cap', note: 'Hold more chaos', icon: UI_KEYS.CHAOS_CAP },
    {
      id: 'powerUp:double_score',
      name: 'Double Score',
      note: 'Lasts longer',
      icon: powerUpIconKey('double_score'),
    },
    {
      id: 'powerUp:chaos_surge',
      name: 'Chaos Surge',
      note: 'Lasts longer',
      icon: powerUpIconKey('chaos_surge'),
    },
    { id: 'powerUp:sprint', name: 'Sprint', note: 'Lasts longer', icon: powerUpIconKey('sprint') },
    { id: 'powerUp:radar', name: 'Radar', note: 'Lasts longer', icon: powerUpIconKey('radar') },
    {
      id: 'safetyNet',
      name: 'Net Strength',
      note: 'Pulls the gap back more',
      icon: UI_KEYS.SAFETY_NET,
    },
  ];
