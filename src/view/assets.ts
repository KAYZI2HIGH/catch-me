import { ASSET_KEYS, SFX_KEYS, type SfxKey } from './keys';

/**
 * Batch A art (design handoff, 2026-12-18), loaded as individual SVG textures and rasterised
 * by Phaser at the frame size below. `no-inline` keeps every file a real URL rather than a
 * data URI. Texture atlases replace this once an atlas packer is approved (AGENTS.md §2.10).
 */
const SVG_URLS = import.meta.glob<string>('../../assets/svg/*.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

interface SvgAsset {
  key: string;
  width: number;
  height: number;
}

/** Frame sizes from the design handoff (board 21); anchors are all (0.5, 0.5) except the road tile. */
export const SVG_ASSETS: readonly SvgAsset[] = [
  { key: ASSET_KEYS.THIEF_RUN_01, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_RUN_02, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_RUN_03, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_RUN_04, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_JUMP, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_SWITCH, width: 128, height: 144 },
  { key: ASSET_KEYS.THIEF_STUMBLE, width: 128, height: 144 },
  { key: ASSET_KEYS.OBS_BARRIER, width: 168, height: 64 },
  { key: ASSET_KEYS.BG_DOWNTOWN, width: 540, height: 960 },
];

export function svgUrl(key: string): string {
  const url = SVG_URLS[`../../assets/svg/${key}.svg`];
  if (!url) {
    throw new Error(`Missing SVG source for ${key} in assets/svg/`);
  }
  return url;
}

const SFX_URLS = import.meta.glob<string>('../../assets/audio/*.wav', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

export const SFX_ASSETS: readonly SfxKey[] = Object.values(SFX_KEYS);

export function sfxUrl(key: SfxKey): string {
  const url = SFX_URLS[`../../assets/audio/${key}.wav`];
  if (!url) {
    throw new Error(`Missing sound ${key} in assets/audio/ (run npm run sfx)`);
  }
  return url;
}
