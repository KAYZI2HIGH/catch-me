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

test('boots through Boot -> Menu -> Missions/Shop -> Game -> Pause -> GameOver -> Results -> Menu', async ({
  page,
}) => {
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
    expect(box.width / box.height).toBeCloseTo(540 / 960, 2);
  }

  // Wait briefly for Boot -> Menu transition.
  await page.waitForTimeout(300);

  // Menu -> Missions -> Back to Menu.
  await tapLogical(canvas, 270, 520);
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 850);
  await page.waitForTimeout(150);

  // Menu -> Shop -> Back to Menu.
  await tapLogical(canvas, 270, 608);
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 850);
  await page.waitForTimeout(150);

  // Menu -> Game -> Pause -> Resume -> End Run -> Continue -> Results -> Menu.
  await tapLogical(canvas, 270, 420);
  await page.waitForTimeout(200);
  await tapLogical(canvas, 70, 44); // PAUSE
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 420); // RESUME
  await page.waitForTimeout(150);
  await tapLogical(canvas, 450, 700); // END RUN
  await page.waitForTimeout(150);
  // MockPlatformAdapter has rewardedAds: true, so CONTINUE is at y=474 (after REVIVE AD at y=390).
  await tapLogical(canvas, 270, 474);
  await page.waitForTimeout(150);
  await tapLogical(canvas, 270, 620); // MENU from Results
  await page.waitForTimeout(150);

  expect(errors).toEqual([]);
});
