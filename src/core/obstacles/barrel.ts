import { OBSTACLES } from '../tuning';
import { NO_LANES, SINGLE_LANE, type ObstacleBehaviour } from './types';

/** Rolling barrel: medium, 1 lane, rolls toward the Runner at 5 m/s. Stumble 1.2 s. */
export const barrel: ObstacleBehaviour = {
  forwardSpeedMps: -OBSTACLES.barrel.speedMps,
  lanesAt: (obs) => SINGLE_LANE[obs.lane] ?? NO_LANES,
  advance: (obs, dt) => ({ ...obs, distanceM: obs.distanceM - OBSTACLES.barrel.speedMps * dt }),
};
