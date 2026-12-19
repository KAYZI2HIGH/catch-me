// Headless balance harness (AGENTS §5, GDD §16).
// Usage: npm run sim -- --bot <NullBot|RandomBot|NoviceBot|TrapperBot|all> --runs <k> --seed <s> [--per-run] [--upgraded]
// Bundles src/sim-cli/run.ts with Vite's SSR build (no extra dependency), then runs it in Node.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

function readFlag(flag, envKey, fallback) {
  const index = args.indexOf(flag);
  if (index !== -1 && index + 1 < args.length) return args[index + 1];
  const envVal = process.env[envKey];
  if (envVal !== undefined && envVal !== '' && envVal !== 'true') return envVal;
  return fallback;
}

const bot = readFlag('--bot', 'npm_config_bot', 'all');
const runs = Number(readFlag('--runs', 'npm_config_runs', '2000'));
const seed = Number(readFlag('--seed', 'npm_config_seed', '1'));
if (!Number.isInteger(runs) || runs < 1 || !Number.isInteger(seed)) {
  console.error('--runs must be a positive integer and --seed an integer.');
  process.exit(1);
}

const outDir = join(root, 'node_modules', '.cache', 'catch-me-sim');
await build({
  root,
  configFile: false,
  logLevel: 'warn',
  build: {
    ssr: join(root, 'src', 'sim-cli', 'run.ts'),
    outDir,
    emptyOutDir: true,
    minify: false,
    rollupOptions: { output: { entryFileNames: 'run.mjs', format: 'es' } },
  },
});

const { runSim } = await import(pathToFileURL(join(outDir, 'run.mjs')).href);
const started = process.hrtime.bigint();
// Repeatable: --set TUNING.CHAOS_REGEN_PER_S=24 --set OBSTACLES.barrier.stunDurationS=1.3
const overrides = args.flatMap((arg, i) => (arg === '--set' && args[i + 1] ? [args[i + 1]] : []));
const upgraded = args.includes('--upgraded');
const output = runSim({ bot, runs, seed, overrides, upgraded }, (line) => console.log(line));
const seconds = Number(process.hrtime.bigint() - started) / 1e9;

const reportsDir = join(root, 'docs', 'reports');
mkdirSync(reportsDir, { recursive: true });
const stem = `sim-${bot}-${runs}runs-seed${seed}${upgraded ? '-upgraded' : ''}${overrides.length > 0 ? '-experiment' : ''}`;
// Per-run rows are large; every run is reproducible from its seed, so they are opt-in.
const perRun = args.includes('--per-run');
const runsByBot = perRun
  ? Object.fromEntries(
      Object.entries(output.records).map(([name, records]) => [
        name,
        records.map((r) => ({
          seed: r.seed,
          durationS: Math.round(r.durationS * 100) / 100,
          heatMax: r.heatMax,
          busts: r.busts,
          capped: r.capped,
          stumbles: r.stumbles,
          trapStumbles: r.trapStumbles,
          powerUpsUsed: r.powerUpsUsed,
          score: r.score,
        })),
      ]),
    )
  : undefined;
writeFileSync(
  join(reportsDir, `${stem}.json`),
  JSON.stringify({ bot, runs, seed, stats: output.stats, runsByBot }, null, 1),
);
writeFileSync(join(reportsDir, `${stem}.md`), output.markdown + '\n');
console.log(`Wrote docs/reports/${stem}.md and .json (${seconds.toFixed(1)} s of simulation).`);
