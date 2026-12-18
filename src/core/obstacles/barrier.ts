import { NO_LANES, SINGLE_LANE, staticAdvance, type ObstacleBehaviour } from './types';

/** Barrier: static, low, 1 lane. Stumble 1.0 s (GDD §7.8). */
export const barrier: ObstacleBehaviour = {
  forwardSpeedMps: 0,
  lanesAt: (obs) => SINGLE_LANE[obs.lane] ?? NO_LANES,
  advance: staticAdvance,
};
