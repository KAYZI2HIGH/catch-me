import type { Lane, ObstacleEntity } from '../state';

/** Shared lane arrays so per-step lane queries do not allocate. */
export const NO_LANES: readonly Lane[] = [];
export const SINGLE_LANE: readonly (readonly Lane[])[] = [[0], [1], [2]];
const LANE_PAIRS: Record<string, readonly Lane[]> = {
  '0,1': [0, 1],
  '1,2': [1, 2],
  '0,2': [0, 2],
};

export function lanePair(a: Lane, b: Lane): readonly Lane[] {
  if (a === b) return SINGLE_LANE[a] ?? NO_LANES;
  return LANE_PAIRS[a < b ? `${a},${b}` : `${b},${a}`] ?? NO_LANES;
}

/** Behaviour of one obstacle type after it has landed (GDD §7.8). */
export interface ObstacleBehaviour {
  /** Lanes it blocks `inS` seconds from now; 0 = now. The AI uses this to predict. */
  lanesAt(obs: ObstacleEntity, inS: number): readonly Lane[];
  /** Speed along the road in m/s: positive moves with the Runner, negative toward him. */
  readonly forwardSpeedMps: number;
  /** One landed step. Returns null when the obstacle leaves the road. */
  advance(obs: ObstacleEntity, dt: number, runnerLane: Lane): ObstacleEntity | null;
}

export function staticAdvance(obs: ObstacleEntity): ObstacleEntity {
  return obs;
}
