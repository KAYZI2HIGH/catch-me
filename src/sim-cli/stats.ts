import type { BotName } from './bots/types';
import type { RunRecord } from './harness';
import { inRange, RUN_TARGETS, TRAPPER_BANDS, TRAPPER_LIMITS } from './targets';

export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? NaN;
  const b = sorted[hi] ?? NaN;
  return a + (b - a) * (pos - lo);
}

export interface Check {
  name: string;
  value: number;
  target: string;
  pass: boolean;
}

export interface BandStats {
  label: string;
  attempts: number;
  busts: number;
  medianBustS: number;
  escapeChance: number;
}

export interface BotStats {
  bot: BotName;
  runs: number;
  seedStart: number;
  runS: { p10: number; median: number; p90: number; max: number };
  heat: { median: number; p90: number; max: number };
  cappedRuns: number;
  meanStumbles: number;
  meanTrapStumbles: number;
  meanPowerUpsUsed: number;
  meanCrates: number;
  medianScore: number;
  bands: BandStats[];
  /** Same as `bands` but one row per heat level, for tuning diagnosis. */
  perHeat: BandStats[];
  checks: Check[];
}

const fmtRange = (min: number, max: number, unit = ''): string =>
  min === max ? `${min}${unit}` : `${min}–${max}${unit}`;

export function summarise(
  bot: BotName,
  seedStart: number,
  records: readonly RunRecord[],
): BotStats {
  const runS = records.map((r) => r.durationS);
  const heat = records.map((r) => r.heatMax);
  const mean = (pick: (r: RunRecord) => number): number =>
    records.reduce((sum, r) => sum + pick(r), 0) / Math.max(1, records.length);

  const allAttempts = records.flatMap((r) => r.attempts);
  const bandOf = (label: string, minHeat: number, maxHeat: number): BandStats => {
    const inBand = allAttempts.filter((a) => a.heat >= minHeat && a.heat <= maxHeat);
    const busted = inBand.filter((a) => !a.escaped);
    return {
      label,
      attempts: inBand.length,
      busts: busted.length,
      medianBustS: quantile(
        busted.map((a) => a.durationS),
        0.5,
      ),
      escapeChance: inBand.length === 0 ? NaN : (inBand.length - busted.length) / inBand.length,
    };
  };
  const bands = TRAPPER_BANDS.map((band) => bandOf(band.label, band.minHeat, band.maxHeat));
  const topHeat = Math.max(0, ...allAttempts.map((a) => a.heat));
  const perHeat: BandStats[] = [];
  for (let h = 0; h <= topHeat; h++) perHeat.push(bandOf(String(h), h, h));

  const stats: BotStats = {
    bot,
    runs: records.length,
    seedStart,
    runS: {
      p10: quantile(runS, 0.1),
      median: quantile(runS, 0.5),
      p90: quantile(runS, 0.9),
      max: Math.max(...runS),
    },
    heat: { median: quantile(heat, 0.5), p90: quantile(heat, 0.9), max: Math.max(...heat) },
    cappedRuns: records.filter((r) => r.capped).length,
    meanStumbles: mean((r) => r.stumbles),
    meanTrapStumbles: mean((r) => r.trapStumbles),
    meanPowerUpsUsed: mean((r) => r.powerUpsUsed),
    meanCrates: mean((r) => r.cratesDropped),
    medianScore: quantile(
      records.map((r) => r.score),
      0.5,
    ),
    bands,
    perHeat,
    checks: [],
  };
  stats.checks = buildChecks(stats, runS);
  return stats;
}

function buildChecks(stats: BotStats, runS: readonly number[]): Check[] {
  const target = RUN_TARGETS[stats.bot];
  const checks: Check[] = [
    {
      name: 'Median run length (s)',
      value: stats.runS.median,
      target: fmtRange(target.medianRunS.min, target.medianRunS.max, ' s'),
      pass: inRange(stats.runS.median, target.medianRunS),
    },
    {
      name: 'Median heat reached',
      value: stats.heat.median,
      target: fmtRange(target.medianHeat.min, target.medianHeat.max),
      pass: inRange(stats.heat.median, target.medianHeat),
    },
  ];
  if (stats.bot !== 'TrapperBot') return checks;

  TRAPPER_BANDS.forEach((band, i) => {
    const s = stats.bands[i];
    if (!s) return;
    checks.push({
      name: `Heat ${band.label}: median time per bust (s)`,
      value: s.medianBustS,
      target: fmtRange(band.medianBustS.min, band.medianBustS.max, ' s'),
      pass: inRange(s.medianBustS, band.medianBustS),
    });
    checks.push({
      name: `Heat ${band.label}: escape chance per attempt`,
      value: s.escapeChance,
      target: `${fmtRange(Math.round(band.escapeChance.min * 100), Math.round(band.escapeChance.max * 100))}%`,
      pass: inRange(s.escapeChance, band.escapeChance),
    });
  });
  const longShare =
    runS.filter((s) => s > TRAPPER_LIMITS.longRunS).length / Math.max(1, runS.length);
  checks.push({
    name: 'Share of runs over 12 min',
    value: longShare,
    target: `≤ ${TRAPPER_LIMITS.maxLongRunShare * 100}%`,
    pass: longShare <= TRAPPER_LIMITS.maxLongRunShare,
  });
  checks.push({
    name: 'p10 run length (s)',
    value: stats.runS.p10,
    target: `≥ ${TRAPPER_LIMITS.minP10RunS} s`,
    pass: stats.runS.p10 >= TRAPPER_LIMITS.minP10RunS,
  });
  return checks;
}
