import type { ObstacleType } from '../state';
import { barrel } from './barrel';
import { barrier } from './barrier';
import { dog } from './dog';
import { oil } from './oil';
import { scooter } from './scooter';
import type { ObstacleBehaviour } from './types';
import { van } from './van';

export const OBSTACLE_BEHAVIOURS: Record<ObstacleType, ObstacleBehaviour> = {
  barrier,
  oil,
  van,
  dog,
  scooter,
  barrel,
};
