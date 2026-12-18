import type { ObstacleEntity } from '../../../src/core/state';

/** A landed, already-seen obstacle with neutral defaults for type-specific fields. */
export function makeObstacle(
  fields: Partial<ObstacleEntity> & Pick<ObstacleEntity, 'type'>,
): ObstacleEntity {
  const lane = fields.lane ?? 1;
  return {
    id: 1,
    lane,
    lane2: null,
    lanePos: lane,
    side: 0,
    progress: 0,
    distanceM: 10,
    dropRemainingS: 0,
    landed: true,
    firstSeenAtS: 0,
    ...fields,
  };
}
