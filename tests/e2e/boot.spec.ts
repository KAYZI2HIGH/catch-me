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

test('places a barrier, ad-revives once, and reaches GameOver -> Results -> Menu', async ({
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

  await tapLogical(canvas, 270, 520);
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 850);
  await page.waitForTimeout(150);

  await tapLogical(canvas, 270, 608);
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 850);
  await page.waitForTimeout(150);

  await tapLogical(canvas, 270, 420);
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game');
  await tapLogical(canvas, 70, 44); // PAUSE
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 420); // RESUME
  await page.waitForTimeout(150);
  await page.waitForTimeout(1_200);
  await tapLogical(canvas, 90, 350); // Place a barrier in lane 0.
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 80_000 });
  await tapLogical(canvas, 270, 390); // REVIVE (AD): mock ad completes, the same run resumes.
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game');
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game Over', { timeout: 80_000 });
  await tapLogical(canvas, 270, 390); // CONTINUE: ad revive already used, so the button moved up.
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Results');
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 620); // MENU from Results
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Menu');
  await page.waitForTimeout(150);

  expect(errors).toEqual([]);
});
