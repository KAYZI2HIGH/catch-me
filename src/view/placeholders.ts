import type { ObstacleType, PowerUpType } from '../core/state';
import { PALETTE } from './keys';

/**
 * Flat-box placeholder looks (AGENTS §10.1) in GDD §13 palette colours, until batch C
 * (obstacles) and batch D (icons). The barrier already has its batch A art.
 */
export const OBSTACLE_LOOK: Record<ObstacleType, { color: number; label: string }> = {
  barrier: { color: PALETTE.LANE_MARK, label: 'BAR' },
  oil: { color: PALETTE.UI_PANEL, label: 'OIL' },
  van: { color: PALETTE.VAN_YELLOW, label: 'VAN' },
  dog: { color: PALETTE.CHASER_RED, label: 'DOG' },
  scooter: { color: PALETTE.RUNNER_TEAL, label: 'SCT' },
  barrel: { color: PALETTE.GO, label: 'BRL' },
};

export const POWER_UP_LOOK: Record<PowerUpType, { color: number; label: string; name: string }> = {
  double_score: { color: PALETTE.VAN_YELLOW, label: 'x2', name: 'Double Score' },
  chaos_surge: { color: PALETTE.CHAOS, label: 'CH', name: 'Chaos Surge' },
  sprint: { color: PALETTE.CHASER_RED, label: 'SP', name: 'Sprint' },
  radar: { color: PALETTE.RUNNER_TEAL, label: 'RD', name: 'Radar' },
};
