import { expect, test } from '@playwright/test';

test('boots empty Phaser 4 portrait scene without console or page errors', async ({ page }) => {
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

  const canvas = page.locator('#game-container canvas');
  await expect(canvas).toBeVisible();

  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    // 540x960 portrait ratio = 0.5625
    expect(box.width / box.height).toBeCloseTo(540 / 960, 2);
  }

  expect(errors).toEqual([]);
});
