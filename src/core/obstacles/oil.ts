import { NO_LANES, SINGLE_LANE, staticAdvance, type ObstacleBehaviour } from './types';

/**
 * Oil slick: static, low, 1 lane. Slip: speed ×0.6 for 0.8 s and no lane changes.
 * A slip counts as a stumble and the oil dries (DECISIONS 2026-12-18).
 */
export const oil: ObstacleBehaviour = {
  forwardSpeedMps: 0,
  lanesAt: (obs) => SINGLE_LANE[obs.lane] ?? NO_LANES,
  advance: staticAdvance,
};
