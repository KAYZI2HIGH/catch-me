import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/core/state';
import { TUNING } from '../../src/core/tuning';
import {
  isDogBarking,
  obstacleX,
  OBSTACLE_FRAME_PX,
  scooterWarnX,
  worldY,
} from '../../src/view/worldLayout';
import { makeObstacle } from './helpers/obstacle';

describe('world layout (view)', () => {
  it('maps metres ahead to screen y at 40 px per metre', () => {
    expect(worldY(0)).toBe(TUNING.RUNNER_SCREEN_Y);
    expect(worldY(TUNING.OBSTACLE_DEPLOY_DISTANCE_M)).toBe(120);
  });

  it('centres a van between its two lanes and a dog on its sideways position', () => {
    expect(obstacleX(makeObstacle({ type: 'van', lane: 0, lane2: 1 }))).toBe(180);
    expect(obstacleX(makeObstacle({ type: 'dog', lane: 0, lanePos: 0.5 }))).toBe(180);
    expect(obstacleX(makeObstacle({ type: 'barrel', lane: 2 }))).toBe(450);
  });

  it('crosses the scooter from its entry edge to past the far edge', () => {
    const w = OBSTACLE_FRAME_PX.scooter.w;
    expect(obstacleX(makeObstacle({ type: 'scooter', side: -1, progress: 0 }))).toBe(-w / 2);
    expect(obstacleX(makeObstacle({ type: 'scooter', side: -1, progress: 1 }))).toBe(540 + w / 2);
    expect(obstacleX(makeObstacle({ type: 'scooter', side: 1, progress: 0 }))).toBe(540 + w / 2);
    expect(scooterWarnX(-1)).toBeLessThan(270);
    expect(scooterWarnX(1)).toBeGreaterThan(270);
  });

  it('barks at 3 m, before the 2 m spook', () => {
    const runner = createInitialState(1).runner;
    const near = makeObstacle({ type: 'dog', lane: 1, lanePos: 1, distanceM: 2.9 });
    const far = makeObstacle({ type: 'dog', lane: 1, lanePos: 1, distanceM: 3.2 });
    expect(isDogBarking(near, runner, 0)).toBe(true);
    expect(isDogBarking(far, runner, 0)).toBe(false);
  });
});
