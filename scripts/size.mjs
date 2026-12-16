import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST_DIR = join(process.cwd(), 'dist');
const WARN_BYTES = 6 * 1024 * 1024;
const HARD_CAP_BYTES = 15 * 1024 * 1024;

function walkBytes(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      total += walkBytes(fullPath);
    } else if (entry.isFile()) {
      total += statSync(fullPath).size;
    }
  }
  return total;
}

if (!existsSync(DIST_DIR)) {
  console.error('size check failed: dist/ does not exist. Run "npm run build" first.');
  process.exit(1);
}

const totalBytes = walkBytes(DIST_DIR);
const mib = (totalBytes / (1024 * 1024)).toFixed(2);

console.log(
  `Bundle size: ${mib} MiB (${totalBytes} bytes) [goal <= 6.00 MiB, hard cap <= 15.00 MiB]`,
);

if (totalBytes > HARD_CAP_BYTES) {
  console.error(`FAIL: bundle size ${mib} MiB exceeds hard cap of 15.00 MiB.`);
  process.exit(1);
}

if (totalBytes > WARN_BYTES) {
  console.warn(`WARN: bundle size ${mib} MiB exceeds 6.00 MiB goal.`);
}
