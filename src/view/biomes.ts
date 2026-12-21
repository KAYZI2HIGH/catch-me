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

export type RoadSide = 'left' | 'right';

/** Side scenery for a road strip: `bg_harbor_road` goes with `side_harbor_left` and `_right`. */
export function sideTexture(roadKey: string, side: RoadSide): string {
  return `${roadKey.replace(/^bg_/, 'side_').replace(/_road$/, '')}_${side}`;
}

/** Every side strip, for loading. */
export const SIDE_STRIP_KEYS: readonly string[] = [...BIOMES, ...GATES].flatMap((key) => [
  sideTexture(key, 'left'),
  sideTexture(key, 'right'),
]);

const PASSAGES = [
  { left: 'side_passage_downtown', right: 'side_passage_downtown' },
  { left: 'side_passage_harbor_left', right: 'side_passage_harbor_right' },
  { left: 'side_passage_highway', right: 'side_passage_highway' },
] as const;

/** The opening a scooter comes out of, in the district at `distanceM`. */
export function passageTexture(distanceM: number, side: RoadSide): string {
  const px = distanceM * TUNING.PIXELS_PER_METER + RUNNER_OFFSET_PX;
  const index = Math.floor(px / STRIP_PX);
  const nearest = Math.round((index * STRIP_PX) / BIOME_PX);
  const gate = nearest > 0 && gateStrip(nearest) === index;
  // A gate strip is half old district (below), half new one (above).
  const aboveGate = px - index * STRIP_PX > STRIP_PX / 2;
  const key = gate ? null : stripTexture(index);
  const biome = key ? BIOMES.findIndex((b) => b === key) : aboveGate ? nearest : nearest - 1;
  return (PASSAGES[biome % PASSAGES.length] ?? PASSAGES[0])[side];
}
