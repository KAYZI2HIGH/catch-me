import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE_DIR = join(process.cwd(), 'src', 'core');

function collectTsFiles(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectTsFiles(full, out);
    } else if (entry.endsWith('.ts')) {
      out.push(full);
    }
  }
}

const FORBIDDEN_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Phaser import', regex: /from\s+['"]phaser/ },
  { label: 'Vendor SDK import', regex: /from\s+['"]@playgama\// },
  { label: 'Math.random()', regex: /\bMath\.random\s*\(/ },
  { label: 'Date.now()', regex: /\bDate\.now\s*\(/ },
  { label: 'performance.now()', regex: /\bperformance\.now\s*\(/ },
  { label: 'window global', regex: /\bwindow\b/ },
  { label: 'document global', regex: /\bdocument\b/ },
  { label: 'localStorage global', regex: /\blocalStorage\b/ },
];

describe('src/core purity', () => {
  it('contains zero Phaser, DOM, SDK, or non-deterministic time/random calls', () => {
    const files: string[] = [];
    collectTsFiles(CORE_DIR, files);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const pattern of FORBIDDEN_PATTERNS) {
        expect(source, `${file} matched forbidden ${pattern.label}`).not.toMatch(pattern.regex);
      }
    }
  });
});
