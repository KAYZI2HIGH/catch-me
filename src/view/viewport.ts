import { TUNING } from '../core/tuning';

const ROAD_W = TUNING.LOGICAL_WIDTH_PX;
const PLAY_H = TUNING.LOGICAL_HEIGHT_PX;
/** Frame B of the design (540 × 1169): 45 below the play area, 60 for the notch above the HUD. */
const SAFE_BOTTOM = 45;
const SAFE_TOP = 60;
const FRAME_B_EXTRA = 209;
const MEDIUM_FROM_W = 720;
const WIDE_FROM_W = 840;

export type HudMode = 'tall' | 'medium' | 'wide';

/**
 * What the window shows, in road units: the road is always x 0 to 540 and the play area y 0 to 960,
 * whatever the window's shape. The camera is shifted to match (`stage.ts`). Phaser-free for tests.
 */
export interface ViewFrame {
  readonly width: number;
  readonly height: number;
  /** Space on each side of the road. */
  readonly side: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly safeTop: number;
  readonly safeBottom: number;
  readonly mode: HudMode;
}

/** `width` × `height` is the game size: at least 540 × 960, with one of them exact. */
export function viewFrame(width: number, height: number): ViewFrame {
  const extra = Math.max(0, height - PLAY_H);
  const safeBottom = Math.round(Math.min(SAFE_BOTTOM, (extra * SAFE_BOTTOM) / FRAME_B_EXTRA));
  const above = Math.round(extra) - safeBottom;
  const side = Math.max(0, Math.round((width - ROAD_W) / 2));
  return {
    width,
    height,
    side,
    left: 0 - side,
    right: ROAD_W + side,
    top: 0 - above,
    bottom: PLAY_H + safeBottom,
    safeTop: Math.min(SAFE_TOP, above),
    safeBottom,
    mode: width < MEDIUM_FROM_W ? 'tall' : width < WIDE_FROM_W ? 'medium' : 'wide',
  };
}
