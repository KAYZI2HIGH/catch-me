import {
  ASSET_KEYS,
  LARGE_KEYS,
  MUSIC_KEYS,
  SFX_KEYS,
  THIEF_POSE_SUFFIXES,
  THIEF_SKINS,
  thiefTextureKey,
  powerUpIconKey,
  trayIconKey,
  UI_KEYS,
  type MusicKey,
  type SfxKey,
  type ThiefPoseSuffix,
} from './keys';

/**
 * Batch A art (design handoff, 2026-12-18), loaded as individual SVG textures and rasterised
 * by Phaser at the frame size below. `no-inline` keeps every file a real URL rather than a
 * data URI. Boot then packs them into one shared texture (`spriteSheet.ts`).
 */
const SVG_URLS = import.meta.glob<string>('../../assets/svg/*.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

interface SvgAsset {
  key: string;
  /** File in assets/svg/ when it differs from the key (same art at another size). */
  source?: string;
  width: number;
  height: number;
}

const OWN_SIZE_KEYS: ReadonlySet<string> = new Set([
  UI_KEYS.CRATE,
  UI_KEYS.BOLT,
  UI_KEYS.CHASER_ARROW,
  UI_KEYS.TUTORIAL_HAND,
]);

/** Batch D 64 × 64 icons (board 15). */
const ICON_KEYS: readonly string[] = [
  ...Object.values(UI_KEYS).filter((key) => !OWN_SIZE_KEYS.has(key)),
  ...(['barrier', 'oil', 'van', 'dog', 'scooter', 'barrel'] as const).map(trayIconKey),
  ...(['double_score', 'chaos_surge', 'sprint', 'radar'] as const).map(powerUpIconKey),
];

/** Thief frames by pose (handoff board 21). Skins use larger frames for the hats (extract-design.py). */
const THIEF_FRAME: Record<ThiefPoseSuffix, readonly [number, number]> = {
  run_01: [128, 144],
  run_02: [128, 144],
  run_03: [128, 144],
  run_04: [128, 144],
  jump: [128, 144],
  switch: [128, 144],
  stumble: [128, 144],
  slip: [160, 160],
  spooked: [128, 144],
  busted: [220, 220],
};
const SKIN_FRAME: Partial<Record<ThiefPoseSuffix, readonly [number, number]>> = {
  slip: [204, 204],
  busted: [220, 236],
};
const SKIN_FRAME_DEFAULT = [160, 204] as const;

function thiefAssets(): SvgAsset[] {
  const out: SvgAsset[] = [];
  for (const skin of THIEF_SKINS) {
    for (const pose of THIEF_POSE_SUFFIXES) {
      const [width, height] =
        skin === 'classic' ? THIEF_FRAME[pose] : (SKIN_FRAME[pose] ?? SKIN_FRAME_DEFAULT);
      out.push({ key: thiefTextureKey(skin, pose), width, height });
    }
  }
  return out;
}

/** Frame sizes from the design handoff (board 21); every anchor is (0.5, 0.5) except the road tile. */
export const SVG_ASSETS: readonly SvgAsset[] = [
  ...thiefAssets(),
  // Chef Bruno: 120 x 172 instead of the handoff 112 x 160, which clips his outline and hat.
  { key: ASSET_KEYS.CHASER_RUN_01, width: 120, height: 172 },
  { key: ASSET_KEYS.CHASER_RUN_02, width: 120, height: 172 },
  { key: ASSET_KEYS.CHASER_RUN_03, width: 120, height: 172 },
  { key: ASSET_KEYS.CHASER_RUN_04, width: 120, height: 172 },
  { key: ASSET_KEYS.CHASER_GRAB, width: 120, height: 172 },
  { key: ASSET_KEYS.CHASER_SATISFIED, width: 120, height: 172 },
  { key: ASSET_KEYS.DOG_RUN_01, width: 80, height: 112 },
  { key: ASSET_KEYS.DOG_RUN_02, width: 80, height: 112 },
  { key: ASSET_KEYS.DOG_BARK, width: 96, height: 112 },
  { key: ASSET_KEYS.OBS_BARRIER, width: 168, height: 64 },
  { key: ASSET_KEYS.OBS_BARRIER_BREAK, width: 196, height: 88 },
  { key: ASSET_KEYS.OBS_OIL, width: 156, height: 116 },
  { key: ASSET_KEYS.OBS_OIL_DRY, width: 184, height: 140 },
  { key: ASSET_KEYS.OBS_VAN, width: 344, height: 232 },
  { key: ASSET_KEYS.OBS_SCOOTER, width: 144, height: 92 },
  { key: ASSET_KEYS.OBS_SCOOTER_WARN, width: 136, height: 80 },
  { key: ASSET_KEYS.OBS_SCOOTER_HORN, width: 72, height: 56 },
  { key: ASSET_KEYS.OBS_BARREL, width: 84, height: 84 },
  // 30 px wider than the road on each side: the kerb planting hangs over the pavement.
  { key: ASSET_KEYS.BG_DOWNTOWN, width: 600, height: 960 },
  { key: ASSET_KEYS.BG_HARBOR, width: 600, height: 960 },
  { key: ASSET_KEYS.BG_HIGHWAY, width: 600, height: 960 },
  { key: ASSET_KEYS.BG_DOWNTOWN_TO_HARBOR, width: 600, height: 960 },
  { key: ASSET_KEYS.BG_HARBOR_TO_HIGHWAY, width: 600, height: 960 },
  { key: ASSET_KEYS.BG_HIGHWAY_TO_DOWNTOWN, width: 600, height: 960 },
  { key: ASSET_KEYS.FX_DUST, width: 96, height: 64 },
  { key: ASSET_KEYS.FX_HIT_STAR, width: 128, height: 120 },
  { key: ASSET_KEYS.FX_BUST_BANNER, width: 490, height: 260 },
  { key: ASSET_KEYS.FX_SPARKLE, width: 48, height: 48 },
  { key: ASSET_KEYS.FX_DROP_SHADOW, width: 152, height: 64 },
  { key: LARGE_KEYS.THIEF, source: ASSET_KEYS.THIEF_RUN_01, width: 192, height: 216 },
  { key: LARGE_KEYS.CHASER, source: ASSET_KEYS.CHASER_GRAB, width: 174, height: 249 },
  ...ICON_KEYS.map((key) => ({ key, width: 64, height: 64 })),
  { key: UI_KEYS.CRATE, width: 44, height: 44 },
  { key: UI_KEYS.BOLT, width: 38, height: 38 },
  { key: UI_KEYS.CHASER_ARROW, width: 44, height: 44 },
  { key: UI_KEYS.TUTORIAL_HAND, width: 96, height: 144 },
];

/** Everything except the full-screen road tiles goes on the shared sprite sheet. */
export const SHEET_ASSETS: readonly SvgAsset[] = SVG_ASSETS.filter((a) => a.height < 960);

export function svgUrl(key: string): string {
  const url = SVG_URLS[`../../assets/svg/${key}.svg`];
  if (!url) {
    throw new Error(`Missing SVG source for ${key} in assets/svg/`);
  }
  return url;
}

const AUDIO_URLS = import.meta.glob<string>('../../assets/audio/*.mp3', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

export const SFX_ASSETS: readonly SfxKey[] = Object.values(SFX_KEYS);

export const MUSIC_ASSETS: readonly MusicKey[] = Object.values(MUSIC_KEYS);

export function audioUrl(key: SfxKey | MusicKey): string {
  const url = AUDIO_URLS[`../../assets/audio/${key}.mp3`];
  if (!url) {
    throw new Error(`Missing sound ${key} in assets/audio/ (run npm run sfx)`);
  }
  return url;
}
