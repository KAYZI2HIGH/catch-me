import { expect, type Locator, type Page } from '@playwright/test';

export function gameCanvas(page: Page): Locator {
  return page.locator('#game-container canvas');
}

/** Clicks a point given in the game's own 540 × 960 units. */
export async function tapLogical(canvas: Locator, x: number, y: number): Promise<void> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Canvas boundingBox was null');
  await canvas.page().mouse.click(box.x + (x / 540) * box.width, box.y + (y / 960) * box.height);
}

export async function expectScreen(canvas: Locator, name: string, timeout = 5_000): Promise<void> {
  await expect(canvas).toHaveAttribute('aria-label', `Catch Me: ${name}`, { timeout });
}
