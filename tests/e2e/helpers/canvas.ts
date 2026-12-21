import { expect, type Locator, type Page } from '@playwright/test';
import { viewFrame } from '../../../src/view/viewport';

export function gameCanvas(page: Page): Locator {
  return page.locator('#game-container canvas');
}

/** Page position of a point in road units (road x 0 to 540, play area y 0 to 960), any window shape. */
export async function pagePoint(
  canvas: Locator,
  x: number,
  y: number,
): Promise<{ x: number; y: number }> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Canvas boundingBox was null');
  // The game grows on its long side and keeps 540 × 960 on the other (Scale.EXPAND).
  const gameW = Math.max(540, (960 * box.width) / box.height);
  const gameH = Math.max(960, (540 * box.height) / box.width);
  const frame = viewFrame(gameW, gameH);
  const scale = box.width / gameW;
  return { x: box.x + (x - frame.left) * scale, y: box.y + (y - frame.top) * scale };
}

/** Clicks a point given in road units. */
export async function tapLogical(canvas: Locator, x: number, y: number): Promise<void> {
  const point = await pagePoint(canvas, x, y);
  await canvas.page().mouse.click(point.x, point.y);
}

export async function expectScreen(canvas: Locator, name: string, timeout = 5_000): Promise<void> {
  await expect(canvas).toHaveAttribute('aria-label', `Catch Me: ${name}`, { timeout });
}
