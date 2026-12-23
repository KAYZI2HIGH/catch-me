import { expect, test } from '@playwright/test';
import { gameCanvas, pagePoint, tapLogical } from './helpers/canvas';

test('opens every menu screen, plays, ad-revives once, and reaches Game Over -> Results -> Menu', async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  await page.goto('/');

  const canvas = gameCanvas(page);
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Menu', { timeout: 15_000 });

  // The game fills the whole window: no bars on any side.
  const box = await canvas.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (box && viewport) {
    expect(box.width).toBeCloseTo(viewport.width, 0);
    expect(box.height).toBeCloseTo(viewport.height, 0);
  }

  await page.waitForTimeout(300);

  const open = async (x: number, y: number, screen: string, timeout = 5_000): Promise<void> => {
    await tapLogical(canvas, x, y);
    await expect(canvas).toHaveAttribute('aria-label', `Catch Me: ${screen}`, { timeout });
    await page.waitForTimeout(150);
  };
  await open(123, 846, 'Missions');
  await open(52, -48, 'Menu');
  await open(317, 846, 'Shop');
  await open(397, 99, 'Shop Upgrades');
  await open(52, -48, 'Menu');
  await open(464, 846, 'Settings');
  await open(52, -48, 'Menu');

  await open(270, 726, 'Game'); // PLAY
  await open(48, -56, 'Paused');
  await open(270, 326, 'Game'); // Resume
  // The first run keeps the thief until the first bust or 90 s of game time (tutorial), so his escape comes late.
  await expect(canvas).toHaveAttribute('data-run', 'running', { timeout: 15_000 });
  await tapLogical(canvas, 90, 350); // Place a barrier in lane 0.
  // 90 s of game time plus the gap's climb; a headless browser runs the sim slower than real time.
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 240_000 });
  await page.waitForTimeout(600); // Game Over ignores taps for its first moments.
  await open(270, 675, 'Game Over'); // Key revive without keys: nothing happens.
  await open(270, 551, 'Game'); // Ad revive: the mock ad completes, the same run resumes.
  // A finger still down when he escapes lands on "Run again", which must not react to it.
  const runAgain = await pagePoint(canvas, 179, 791);
  await page.mouse.move(runAgain.x, runAgain.y);
  await page.mouse.down();
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 120_000 });
  await page.waitForTimeout(600);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over');
  await open(435, 791, 'Results'); // Menu goes through Results.
  await open(456, 840, 'Menu');

  expect(errors).toEqual([]);
});
