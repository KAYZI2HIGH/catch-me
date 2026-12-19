import { BOT_NAMES, isBotName } from './bots';
import type { BotName } from './bots/types';
import { runOne, type RunRecord } from './harness';
import { applyOverrides } from './overrides';
import { fullReport } from './report';
import { summarise, type BotStats } from './stats';

export interface SimRequest {
  bot: string;
  runs: number;
  seed: number;
  /** Play with every permanent upgrade bought. */
  upgraded?: boolean;
  /** Dev-only tuning experiments, `PATH=number` (see overrides.ts). */
  overrides?: readonly string[];
}

export interface SimOutput {
  stats: BotStats[];
  markdown: string;
  /** Every run, for the JSON report. */
  records: Record<string, RunRecord[]>;
}

/** Runs `runs` seeds per bot starting at `seed`. `bot` is a bot name or `all`. */
export function runSim(request: SimRequest, onProgress?: (line: string) => void): SimOutput {
  const bots: BotName[] =
    request.bot === 'all' ? [...BOT_NAMES] : isBotName(request.bot) ? [request.bot] : [];
  if (bots.length === 0) {
    throw new Error(`Unknown bot "${request.bot}". Use one of: ${BOT_NAMES.join(', ')}, all`);
  }

  const applied = applyOverrides(request.overrides ?? []);
  for (const line of applied) onProgress?.(`override ${line}`);

  const stats: BotStats[] = [];
  const records: Record<string, RunRecord[]> = {};
  for (const bot of bots) {
    const runs: RunRecord[] = [];
    for (let i = 0; i < request.runs; i++)
      runs.push(runOne(bot, request.seed + i, request.upgraded));
    records[bot] = runs;
    const summary = summarise(bot, request.seed, runs);
    stats.push(summary);
    onProgress?.(
      `${bot}: median run ${summary.runS.median.toFixed(1)} s, median heat ${summary.heat.median}, ` +
        `${summary.checks.filter((c) => c.pass).length}/${summary.checks.length} targets met`,
    );
  }

  const header =
    `Runs per bot: ${request.runs}. Seeds start at ${request.seed}. All obstacles unlocked, multiplier 1, no tutorial, no revive.` +
    (request.upgraded
      ? ' Every permanent upgrade at max level (GDD §16 targets assume none).'
      : '') +
    (applied.length > 0
      ? `\n\nTuning overrides (experiment, not in tuning.ts): ${applied.join('; ')}.`
      : '');
  return { stats, markdown: fullReport(stats, header), records };
}
