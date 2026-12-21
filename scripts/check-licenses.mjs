import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const LICENSES_FILE = join(ROOT, 'LICENSES.md');
const ASSET_ROOTS = [
  join(ROOT, 'public'),
  join(ROOT, 'assets', 'svg'),
  join(ROOT, 'assets', 'audio'),
  join(ROOT, 'assets', 'build'),
  // Store covers: not in the game bundle, but still need a licence entry.
  join(ROOT, 'assets', 'store'),
];
const IGNORED_FILES = new Set(['.gitkeep', 'style.css']);

function collectFiles(dir, out) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (entry.isFile() && !IGNORED_FILES.has(entry.name)) {
      out.push(relative(ROOT, fullPath).replaceAll('\\', '/'));
    }
  }
}

if (!existsSync(LICENSES_FILE)) {
  console.error('FAIL: LICENSES.md is missing.');
  process.exit(1);
}

const licensesContent = readFileSync(LICENSES_FILE, 'utf8');
const assetFiles = [];
for (const root of ASSET_ROOTS) {
  collectFiles(root, assetFiles);
}

const missing = assetFiles.filter((file) => !licensesContent.includes(file));
if (missing.length > 0) {
  console.error('FAIL: the following asset files are missing LICENSES.md entries:');
  for (const file of missing) {
    console.error(`  - ${file}`);
  }
  process.exit(1);
}

console.log(`License check passed (${assetFiles.length} asset(s) verified in LICENSES.md).`);
