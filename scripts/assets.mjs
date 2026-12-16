import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SVG_DIR = join(process.cwd(), 'assets', 'svg');

if (!existsSync(SVG_DIR)) {
  console.log('assets/svg/ does not exist yet. Nothing to pack.');
  process.exit(0);
}

const svgs = readdirSync(SVG_DIR).filter((name) => name.endsWith('.svg'));
console.log(`assets pipeline skeleton: found ${svgs.length} SVG source file(s) in assets/svg/.`);
