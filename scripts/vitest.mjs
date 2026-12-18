// Windows: a cwd with a lower-case drive letter (VS Code opens folders as `c:\...`) makes
// Vitest load its runner twice, as `file:///C:/...` and `file:///c:/...`, and every
// `describe` fails with "Cannot read properties of undefined (reading 'config')".
// Start Vitest from the upper-case spelling so only one module instance exists.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

let cwd = process.cwd();
if (process.platform === 'win32' && /^[a-z]:/.test(cwd)) {
  cwd = cwd[0].toUpperCase() + cwd.slice(1);
}
const cli = join(cwd, 'node_modules', 'vitest', 'vitest.mjs');
const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
