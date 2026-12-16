const args = process.argv.slice(2);
const positionals = args.filter((arg) => !arg.startsWith('-'));

function readFlag(flag, envKey, positionalIndex, fallback) {
  const index = args.indexOf(flag);
  if (index !== -1 && index + 1 < args.length) {
    return args[index + 1] ?? fallback;
  }
  const positional = positionals[positionalIndex];
  if (positional !== undefined && positional !== '') {
    return positional;
  }
  const envVal = process.env[envKey];
  if (envVal !== undefined && envVal !== '' && envVal !== 'true') {
    return envVal;
  }
  return fallback;
}

const bot = readFlag('--bot', 'npm_config_bot', 0, 'NullBot');
const runs = readFlag('--runs', 'npm_config_runs', 1, '1');
const seed = readFlag('--seed', 'npm_config_seed', 2, '1');

console.log(
  `sim skeleton: bot=${bot} runs=${runs} seed=${seed} (headless core/sim-cli harness lands in Phase 2/4).`,
);
