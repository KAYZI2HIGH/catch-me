import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Source file of an asset in assets/svg. */
export function svgPath(root, asset) {
  return join(root, 'assets', 'svg', `${asset.source ?? asset.key}.svg`);
}

/**
 * Fingerprint of everything the prebuilt images depend on: each asset's key, source and size,
 * and the bytes of its SVG. A test compares it with assets/build/atlas.json to catch a stale build.
 */
export function assetHash(root, groups) {
  const hash = createHash('sha256');
  for (const [name, assets] of Object.entries(groups)) {
    hash.update(`#${name}\n`);
    for (const asset of assets) {
      hash.update(`${asset.key}|${asset.source ?? ''}|${asset.width}|${asset.height}\n`);
      // Line endings vary with git settings; the drawing does not.
      hash.update(readFileSync(svgPath(root, asset), 'utf8').replaceAll('\r\n', '\n'));
    }
  }
  return hash.digest('hex').slice(0, 16);
}
