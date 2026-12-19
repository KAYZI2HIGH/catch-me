import { writeFileSync } from 'node:fs';
import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

/** Results go to docs/reports/perf-latest.json; the agent summarises them in a perf report. */
const OUT = 'docs/reports/perf-latest.json';
const MEMORY_MINUTES = Number(process.env.PERF_MEMORY_MIN ?? '15');
const results: Record<string, unknown> = { date: new Date().toISOString() };

async function tap(canvas: Locator, x: number, y: number): Promise<void> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas missing');
  await canvas.page().mouse.click(box.x + (x / 540) * box.width, box.y + (y / 960) * box.height);
}

async function openGame(page: Page): Promise<Locator> {
  await page.goto('/');
  const canvas = page.locator('#game-container canvas');
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Menu');
  await page.waitForTimeout(300);
  await tap(canvas, 270, 805); // PLAY
  await expect(canvas).toHaveAttribute('aria-label', 'Catch Me: Game');
  return canvas;
}

/**
 * Plays like a busy player (tray, road, hold slot) and restarts after each Game Over.
 * Returns how many Game Over screens it saw, counted on the screen change itself.
 */
async function playFor(canvas: Locator, ms: number): Promise<number> {
  const end = Date.now() + ms;
  let gameOvers = 0;
  let lastLabel = '';
  for (let i = 0; Date.now() < end; i++) {
    const label = (await canvas.getAttribute('aria-label')) ?? '';
    if (label !== lastLabel) {
      if (process.env.PERF_TRACE) console.log(new Date().toISOString().slice(11, 19), label);
      if (label === 'Catch Me: Game Over') gameOvers += 1;
      lastLabel = label;
    }
    if (label === 'Catch Me: Game Over') {
      await tap(canvas, 180, 853); // Run again
    } else if (label === 'Catch Me: Set Complete') {
      await tap(canvas, 270, 850); // Collect
    } else if (label === 'Catch Me: Game') {
      await tap(canvas, 10 + 88 * (i % 6) + 40, 830);
      await tap(canvas, [90, 270, 450][i % 3] ?? 270, 380);
      await tap(canvas, 484, 700); // hold slot
    }
    await canvas.page().waitForTimeout(350);
  }
  return gameOvers;
}

/** Frame intervals from requestAnimationFrame over `ms`, in the page. */
async function sampleFrames(
  page: Page,
  ms: number,
): Promise<{ fps: number; p95Ms: number; worstMs: number; frames: number }> {
  return page.evaluate(async (duration) => {
    const gaps: number[] = [];
    await new Promise<void>((resolve) => {
      const start = performance.now();
      let last = start;
      const tick = (t: number): void => {
        gaps.push(t - last);
        last = t;
        if (t - start < duration) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    gaps.shift();
    const sorted = [...gaps].sort((a, b) => a - b);
    const total = gaps.reduce((a, b) => a + b, 0);
    return {
      fps: (gaps.length / total) * 1000,
      p95Ms: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
      worstMs: sorted[sorted.length - 1] ?? 0,
      frames: gaps.length,
    };
  }, ms);
}

async function heapMb(cdp: CDPSession): Promise<number> {
  await cdp.send('HeapProfiler.collectGarbage');
  const usage = (await cdp.send('Runtime.getHeapUsage')) as { usedSize: number };
  return usage.usedSize / 1024 / 1024;
}

test('frame times, with and without 4x CPU throttle', async ({ page }) => {
  test.setTimeout(180_000);
  const canvas = await openGame(page);
  const cdp = await page.context().newCDPSession(page);
  for (const rate of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await page.waitForTimeout(1000);
    const [frames] = await Promise.all([sampleFrames(page, 20_000), playFor(canvas, 20_000)]);
    results[`frames_cpu${rate}x`] = frames;
    console.log(`cpu ${rate}x`, JSON.stringify(frames));
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  writeFileSync(OUT, JSON.stringify(results, null, 1));
});

test(`memory over ${MEMORY_MINUTES} minutes of back-to-back runs`, async ({ page }) => {
  test.setTimeout((MEMORY_MINUTES + 3) * 60_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const canvas = await openGame(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  const samples: { minute: number; heapMb: number }[] = [];
  let runsStarted = 1;
  samples.push({ minute: 0, heapMb: await heapMb(cdp) });
  for (let minute = 1; minute <= MEMORY_MINUTES; minute++) {
    const before = runsStarted;
    runsStarted += await playFor(canvas, 60_000);
    samples.push({ minute, heapMb: await heapMb(cdp) });
    console.log(
      `minute ${minute}: heap ${samples[samples.length - 1]?.heapMb.toFixed(2)} MB, runs ${runsStarted} (+${runsStarted - before})`,
    );
  }
  results.memory = { samples, runsStarted, errors };
  writeFileSync(OUT, JSON.stringify(results, null, 1));
  expect(errors).toEqual([]);
});
