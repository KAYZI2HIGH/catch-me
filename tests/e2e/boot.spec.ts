import { expect, test, type Locator } from '@playwright/test';

async function tapLogical(canvas: Locator, logicalX: number, logicalY: number): Promise<void> {
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('Canvas boundingBox was null');
  }
  const page = canvas.page();
  const clientX = box.x + (logicalX / 540) * box.width;
  const clientY = box.y + (logicalY / 960) * box.height;
  await page.mouse.click(clientX, clientY);
}

test('opens every menu screen, plays, ad-revives once, and reaches Game Over -> Results -> Menu', async ({
  page,
}) => {
  test.setTimeout(180_000);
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
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Menu');

  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    expect(box.width / box.height).toBeCloseTo(540 / 960, 2);
  }

  await page.waitForTimeout(300);

  const open = async (x: number, y: number, screen: string, timeout = 5_000): Promise<void> => {
    await tapLogical(canvas, x, y);
    await expect(canvas).toHaveAttribute('aria-label', `Catch Me: ${screen}`, { timeout });
    await page.waitForTimeout(150);
  };
  await open(125, 908, 'Missions');
  await open(48, 57, 'Menu');
  await open(317, 908, 'Shop');
  await open(396, 149, 'Shop Upgrades');
  await open(48, 57, 'Menu');
  await open(463, 908, 'Settings');
  await open(48, 57, 'Menu');

  await open(270, 805, 'Game'); // PLAY
  await open(48, 48, 'Paused');
  await open(270, 418, 'Game'); // Resume
  await page.waitForTimeout(1_200);
  await tapLogical(canvas, 90, 350); // Place a barrier in lane 0.
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 80_000 });
  await page.waitForTimeout(600); // Game Over ignores taps for its first moments.
  await open(270, 660, 'Game Over'); // Key revive without keys: nothing happens.
  await open(270, 552, 'Game'); // Ad revive: the mock ad completes, the same run resumes.
  // A finger still down when he escapes lands on "Run again", which must not react to it.
  if (box) {
    await page.mouse.move(box.x + box.width / 3, box.y + (853 / 960) * box.height);
    await page.mouse.down();
  }
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 80_000 });
  await page.waitForTimeout(600);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over');
  await open(436, 853, 'Results'); // Menu goes through Results.
  await open(444, 866, 'Menu');

  expect(errors).toEqual([]);
});
