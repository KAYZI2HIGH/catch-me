import { readFileSync } from 'node:fs';

/** Playgama's recommended address: it always serves the current 2.x release. */
const SDK_URL = 'https://bridge.playgama.com/v2/stable/playgama-bridge.js';
const CONFIG_NAME = 'playgama-bridge-config.json';

/**
 * Build step for PLATFORM=playgama. Playgama requires the SDK to be a plain script tag, first in
 * <head>, so it cannot be added from game code; keeping the step here keeps the vendor in one place.
 */
export function playgamaBuild() {
  return {
    name: 'catch-me-playgama',
    transformIndexHtml: () => [
      { tag: 'script', attrs: { src: SDK_URL }, injectTo: 'head-prepend' },
    ],
    generateBundle() {
      const source = readFileSync(new URL(`./${CONFIG_NAME}`, import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: CONFIG_NAME, source });
    },
  };
}
