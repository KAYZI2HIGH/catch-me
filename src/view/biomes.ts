import { TUNING } from '../core/tuning';
import { ASSET_KEYS } from './keys';

/**
 * The road is a stack of 960 px strips (24 m each). Strip 0 fills the screen at 0 m. Biomes last
 * 1,000 m (GDD §13) and repeat; a strip with a kerb gate in its middle joins each pair.
 */
export const STRIP_PX = TUNING.LOGICAL_HEIGHT_PX;

const BIOMES = [ASSET_KEYS.BG_DOWNTOWN, ASSET_KEYS.BG_HARBOR, ASSET_KEYS.BG_HIGHWAY] as const;
/** Gate i leads out of biome i. */
const GATES = [
  ASSET_KEYS.BG_DOWNTOWN_TO_HARBOR,
  ASSET_KEYS.BG_HARBOR_TO_HIGHWAY,
  ASSET_KEYS.BG_HIGHWAY_TO_DOWNTOWN,
] as const;

const BIOME_PX = TUNING.BIOME_LENGTH_M * TUNING.PIXELS_PER_METER;
/** The Runner stands this far above the bottom of the screen. */
const RUNNER_OFFSET_PX = STRIP_PX - TUNING.RUNNER_SCREEN_Y;

/** Strip whose gate the Runner passes closest to n × 1,000 m. */
export function gateStrip(n: number): number {
  return Math.round((n * BIOME_PX + RUNNER_OFFSET_PX) / STRIP_PX - 0.5);
}

/** Texture for road strip `index` (0 = the start of the run). */
export function stripTexture(index: number): string {
  const nearest = Math.round((index * STRIP_PX) / BIOME_PX);
  if (nearest > 0 && gateStrip(nearest) === index) {
    return GATES[(nearest - 1) % GATES.length] ?? GATES[0];
  }
  const passed = nearest > 0 && gateStrip(nearest) > index ? nearest - 1 : nearest;
  return BIOMES[passed % BIOMES.length] ?? BIOMES[0];
}
