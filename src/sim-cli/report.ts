import type { BandStats, BotStats, Check } from './stats';

const num = (v: number, digits = 1): string => (Number.isFinite(v) ? v.toFixed(digits) : 'n/a');

function checkValue(check: Check): string {
  if (check.name.includes('chance') || check.name.includes('Share')) {
    return Number.isFinite(check.value) ? `${(check.value * 100).toFixed(1)}%` : 'n/a';
  }
  return num(check.value);
}

function bandRow(b: BandStats): string {
  const escape = Number.isFinite(b.escapeChance) ? `${(b.escapeChance * 100).toFixed(1)}%` : 'n/a';
  return `| ${b.label} | ${b.attempts} | ${b.busts} | ${num(b.medianBustS)} | ${escape} |`;
}

export function botSection(stats: BotStats): string {
  const lines = [
    `## ${stats.bot}`,
    '',
    `Runs: ${stats.runs} (seeds ${stats.seedStart}–${stats.seedStart + stats.runs - 1}). ` +
      `Runs stopped at the 30 min cap: ${stats.cappedRuns}.`,
    '',
    '| Check | Result | Target | Pass |',
    '|---|---|---|---|',
    ...stats.checks.map(
      (c) => `| ${c.name} | ${checkValue(c)} | ${c.target} | ${c.pass ? 'yes' : '**no**'} |`,
    ),
    '',
    '| Metric | Value |',
    '|---|---|',
    `| Run length p10 / median / p90 / max (s) | ${num(stats.runS.p10)} / ${num(stats.runS.median)} / ${num(stats.runS.p90)} / ${num(stats.runS.max)} |`,
    `| Heat median / p90 / max | ${num(stats.heat.median, 0)} / ${num(stats.heat.p90, 0)} / ${num(stats.heat.max, 0)} |`,
    `| Stumbles per run (trap stumbles) | ${num(stats.meanStumbles)} (${num(stats.meanTrapStumbles)}) |`,
    `| Crates per run, power-ups used per run | ${num(stats.meanCrates, 2)}, ${num(stats.meanPowerUpsUsed, 2)} |`,
    `| Median score | ${num(stats.medianScore, 0)} |`,
    '',
    '| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |',
    '|---|---|---|---|---|',
    ...stats.bands.map(bandRow),
    '',
    '<details><summary>Per heat level</summary>',
    '',
    '| Heat | Attempts | Busts | Median time per bust (s) | Escape chance |',
    '|---|---|---|---|---|',
    ...stats.perHeat.map(bandRow),
    '',
    '</details>',
    '',
  ];
  return lines.join('\n');
}

export function fullReport(all: readonly BotStats[], header: string): string {
  const failing = all.flatMap((s) =>
    s.checks.filter((c) => !c.pass).map((c) => `${s.bot}: ${c.name}`),
  );
  return [
    '# Balance sim report',
    '',
    header,
    '',
    failing.length === 0
      ? 'All GDD §16 targets met.'
      : `GDD §16 targets missed (${failing.length}):\n\n${failing.map((f) => `- ${f}`).join('\n')}`,
    '',
    ...all.map(botSection),
  ].join('\n');
}
