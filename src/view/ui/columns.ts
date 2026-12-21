import type { ViewFrame } from '../viewport';

/** Design board "Menu anchors": content sits in 500-wide columns, two of them from 1,088 units. */
export const COLUMN_W = 500;
const COLUMN_GAP = 48;
const TWO_COLUMNS_FROM_W = 1088;
const ROAD_CX = 270;
const EDGE = 20;
const MIN_GAP = 8;
const MAX_GAP = 28;

export interface Columns {
  readonly two: boolean;
  /** Left edges. With one column both are the same. */
  readonly leftX: number;
  readonly rightX: number;
  /** Right edge of the last column, for the header. */
  readonly endX: number;
}

export function columns(frame: ViewFrame): Columns {
  const two = frame.width >= TWO_COLUMNS_FROM_W;
  const leftX = two ? ROAD_CX - COLUMN_GAP / 2 - COLUMN_W : ROAD_CX - COLUMN_W / 2;
  const rightX = two ? ROAD_CX + COLUMN_GAP / 2 : leftX;
  return { two, leftX, rightX, endX: rightX + COLUMN_W };
}

/** One piece of a screen; `draw` gets its column's left edge and its own top. */
export interface Block {
  readonly h: number;
  draw(x: number, y: number): void;
}

/**
 * Tops for blocks stacked between `top` and `bottom`: the gaps share the free space up to a limit,
 * and what is left goes above and below, so a taller window gets air rather than stretched cards.
 */
export function stackTops(
  heights: readonly number[],
  top: number,
  bottom: number,
  maxGap = MAX_GAP,
): number[] {
  const total = heights.reduce((sum, h) => sum + h, 0);
  const gaps = Math.max(1, heights.length - 1);
  const gap = Math.max(MIN_GAP, Math.min(maxGap, (bottom - top - total) / gaps));
  let y = top + Math.max(0, (bottom - top - total - gap * (heights.length - 1)) / 2);
  return heights.map((h) => {
    const at = Math.round(y);
    y += h + gap;
    return at;
  });
}

export function drawStack(
  blocks: readonly Block[],
  x: number,
  top: number,
  bottom: number,
  maxGap?: number,
): void {
  const tops = stackTops(
    blocks.map((b) => b.h),
    top,
    bottom,
    maxGap,
  );
  blocks.forEach((block, i) => block.draw(x, tops[i] ?? top));
}

/** Where content may go: below `headerH` of header, above the safe area. */
export function contentArea(frame: ViewFrame, headerH: number): { top: number; bottom: number } {
  return {
    top: frame.top + frame.safeTop + headerH,
    bottom: frame.bottom - frame.safeBottom - EDGE,
  };
}
