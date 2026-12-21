import type Phaser from 'phaser';
import { PALETTE } from '../keys';

/**
 * Bundled UI fonts (owner decision 2026-12-18). Loader keys double as CSS family names.
 * "CatchMeDisplay" is a subset of Titan One renamed per OFL §3 (Reserved Font Name "Titan").
 */
export const FONT_FAMILIES = {
  DISPLAY: 'CatchMeDisplay',
  BODY: 'FigtreeSemiBold',
  BODY_BOLD: 'FigtreeBold',
} as const;

export const FONT_FILES = [
  { key: FONT_FAMILIES.DISPLAY, url: 'fonts/catchme-display.woff2', weight: '400' },
  { key: FONT_FAMILIES.BODY, url: 'fonts/figtree-600.woff2', weight: '600' },
  { key: FONT_FAMILIES.BODY_BOLD, url: 'fonts/figtree-700.woff2', weight: '700' },
] as const;

const FALLBACK = 'system-ui, -apple-system, sans-serif';

/** Family stacks for text that keeps a scene-specific size. */
export const FONT_STACK = {
  DISPLAY: `${FONT_FAMILIES.DISPLAY}, ${FALLBACK}`,
  BODY: `${FONT_FAMILIES.BODY}, ${FALLBACK}`,
} as const;

interface TypeToken {
  family: string;
  size: number;
  /** Outline width drawn with Phaser's text stroke in ink. */
  stroke: number;
}

/**
 * Type scale from the design handoff (board "2. Design tokens"). Nothing a player must read is
 * under 20 units, which is 12 px on the smallest phone (DECISIONS 2026-12-20).
 */
export const TYPE = {
  BANNER: { family: FONT_FAMILIES.DISPLAY, size: 88, stroke: 8 },
  HERO: { family: FONT_FAMILIES.DISPLAY, size: 72, stroke: 8 },
  SCORE: { family: FONT_FAMILIES.DISPLAY, size: 50, stroke: 10 },
  TITLE: { family: FONT_FAMILIES.DISPLAY, size: 38, stroke: 8 },
  BUTTON_LG: { family: FONT_FAMILIES.DISPLAY, size: 34, stroke: 0 },
  BUTTON: { family: FONT_FAMILIES.DISPLAY, size: 28, stroke: 0 },
  LABEL: { family: FONT_FAMILIES.DISPLAY, size: 20, stroke: 0 },
  COST: { family: FONT_FAMILIES.DISPLAY, size: 16, stroke: 0 },
  BODY: { family: FONT_FAMILIES.BODY, size: 20, stroke: 0 },
  SMALL: { family: FONT_FAMILIES.BODY_BOLD, size: 20, stroke: 0 },
} as const satisfies Record<string, TypeToken>;

export function textStyle(
  token: TypeToken,
  color: string = PALETTE.UI_TEXT_HEX,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: `${token.family}, ${FALLBACK}`,
    fontSize: `${token.size}px`,
    color,
    ...(token.stroke > 0 ? { stroke: PALETTE.UI_PANEL_HEX, strokeThickness: token.stroke } : {}),
    ...extra,
  };
}

/** Display type without an outline, for text on chips, tiles and buttons. */
export function displayStyle(
  size: number,
  color: string = PALETTE.UI_TEXT_HEX,
): Phaser.Types.GameObjects.Text.TextStyle {
  return textStyle({ family: FONT_FAMILIES.DISPLAY, size, stroke: 0 }, color);
}
