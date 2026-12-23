import type { ObstacleType, RunSummary } from '../state';
import { MISSION_BASES, OBSTACLES, TUNING } from '../tuning';
import type { MissionItemSave } from './save';

export type MissionKind = keyof typeof MISSION_BASES;

/**
 * Rotation through the GDD §9.2 pool. Set n takes three consecutive kinds starting at 3n, so the
 * first sets teach the basics (busts, distance, coins, power-ups, heat) and later ones test skill.
 */
const ROTATION: readonly MissionKind[] = [
  'busts_in_run',
  'distance_in_run',
  'coins_in_run',
  'powerups_in_run',
  'heat_reach',
  'stumbles_by_type',
  'trap_stumbles',
  'clean_run_busts',
];

/** "In one run" missions keep the best single run; the others add up across runs (GDD §9.2). */
const ONE_RUN: ReadonlySet<MissionKind> = new Set<MissionKind>([
  'busts_in_run',
  'distance_in_run',
  'coins_in_run',
  'powerups_in_run',
  'heat_reach',
  'clean_run_busts',
]);

export interface MissionInfo {
  kind: MissionKind;
  /** stumbles_by_type only. */
  obstacle: ObstacleType | null;
}

/** Ids are `kind` or `kind:obstacle`, so the save keeps its v1 shape. */
export function parseMissionId(id: string): MissionInfo | null {
  const [kind, obstacle] = id.split(':');
  if (!kind || !(kind in MISSION_BASES)) return null;
  if (obstacle !== undefined && !(obstacle in OBSTACLES)) return null;
  return { kind: kind as MissionKind, obstacle: (obstacle as ObstacleType | undefined) ?? null };
}

export function missionTarget(kind: MissionKind, setIndex: number): number {
  return Math.round(MISSION_BASES[kind] * (1 + TUNING.MISSION_SCALE_PER_SET * setIndex));
}

/**
 * The three missions of set `setIndex`. The obstacle for "stumble with a type" rotates through
 * the types already unlocked, so every mission can be done with what the player has.
 */
export function createMissionSet(
  setIndex: number,
  unlocked: readonly ObstacleType[],
): MissionItemSave[] {
  // The dog only spooks, never stumbles him (GDD §7.8), so it would be impossible to finish.
  const tripping = unlocked.filter((type) => type !== 'dog');
  const missions: MissionItemSave[] = [];
  for (let i = 0; i < TUNING.MISSION_SET_SIZE; i++) {
    const kind =
      ROTATION[(setIndex * TUNING.MISSION_SET_SIZE + i) % ROTATION.length] ?? 'busts_in_run';
    const obstacle =
      kind === 'stumbles_by_type'
        ? (tripping[setIndex % Math.max(1, tripping.length)] ?? 'barrier')
        : null;
    missions.push({
      id: obstacle ? `${kind}:${obstacle}` : kind,
      progress: 0,
      target: missionTarget(kind, setIndex),
      completed: false,
    });
  }
  return missions;
}

/** This run's value for a mission. */
function runValue(info: MissionInfo, run: RunSummary): number {
  switch (info.kind) {
    case 'busts_in_run':
      return run.busts;
    case 'distance_in_run':
      return Math.floor(run.distanceM);
    case 'coins_in_run':
      return run.coins;
    case 'powerups_in_run':
      return run.powerUpsUsed;
    case 'heat_reach':
      return run.heatMax;
    case 'trap_stumbles':
      return run.trapStumbles;
    case 'stumbles_by_type':
      return info.obstacle ? run.stumblesByType[info.obstacle] : 0;
    case 'clean_run_busts':
      return run.usedSafetyNetOrRevive ? 0 : run.busts;
  }
}

/** Progress after one run. Completed missions stay completed. */
export function progressMissions(
  missions: readonly MissionItemSave[],
  run: RunSummary,
): MissionItemSave[] {
  return missions.map((mission) => {
    const info = parseMissionId(mission.id);
    if (!info || mission.completed) return mission;
    const value = runValue(info, run);
    const progress = ONE_RUN.has(info.kind)
      ? Math.max(mission.progress, value)
      : mission.progress + value;
    const capped = Math.min(progress, mission.target);
    return { ...mission, progress: capped, completed: capped >= mission.target };
  });
}

export function isSetComplete(missions: readonly MissionItemSave[]): boolean {
  return missions.length > 0 && missions.every((m) => m.completed);
}

/**
 * The unfinished mission nearest to done, by share of its target; the first on a tie. Game Over
 * shows it as a reason for one more run (DECISIONS 2026-12-23). Null when all are done.
 */
export function closestMission(missions: readonly MissionItemSave[]): MissionItemSave | null {
  let best: MissionItemSave | null = null;
  let bestShare = -1;
  for (const mission of missions) {
    if (mission.completed || mission.target <= 0) continue;
    const share = mission.progress / mission.target;
    if (share > bestShare) {
      best = mission;
      bestShare = share;
    }
  }
  return best;
}
