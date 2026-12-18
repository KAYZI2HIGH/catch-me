import type { BotName } from './bots/types';

/** GDD §16 acceptance targets. Ranges are inclusive. */
export interface Range {
  min: number;
  max: number;
}

export const RUN_TARGETS: Record<BotName, { medianRunS: Range; medianHeat: Range }> = {
  NullBot: { medianRunS: { min: 35, max: 37 }, medianHeat: { min: 0, max: 0 } },
  RandomBot: { medianRunS: { min: 45, max: 90 }, medianHeat: { min: 0, max: 2 } },
  NoviceBot: { medianRunS: { min: 90, max: 180 }, medianHeat: { min: 3, max: 6 } },
  TrapperBot: { medianRunS: { min: 180, max: 300 }, medianHeat: { min: 10, max: 16 } },
};

export interface HeatBand {
  label: string;
  minHeat: number;
  maxHeat: number;
  medianBustS: Range;
  escapeChance: Range;
}

/** TrapperBot per-bust targets. */
export const TRAPPER_BANDS: readonly HeatBand[] = [
  {
    label: '0–5',
    minHeat: 0,
    maxHeat: 5,
    medianBustS: { min: 8, max: 14 },
    escapeChance: { min: 0, max: 0.02 },
  },
  {
    label: '6–9',
    minHeat: 6,
    maxHeat: 9,
    medianBustS: { min: 10, max: 20 },
    escapeChance: { min: 0.04, max: 0.07 },
  },
  {
    label: '10–14',
    minHeat: 10,
    maxHeat: 14,
    medianBustS: { min: 12, max: 24 },
    escapeChance: { min: 0.1, max: 0.18 },
  },
  {
    label: '15+',
    minHeat: 15,
    maxHeat: Infinity,
    medianBustS: { min: 15, max: 28 },
    escapeChance: { min: 0.25, max: 0.4 },
  },
];

/** Hard limits: P(run > 12 min) ≤ 2%, p10 run ≥ 60 s. */
export const TRAPPER_LIMITS = { longRunS: 12 * 60, maxLongRunShare: 0.02, minP10RunS: 60 };

export function inRange(value: number, range: Range): boolean {
  return value >= range.min && value <= range.max;
}
