import { expect, test, type Locator, type Page } from '@playwright/test';
import { createDefaultSave, type SaveData } from '../../src/core/meta/save';
import { expectScreen, gameCanvas, tapLogical } from './helpers/canvas';

const SDK_URL = 'https://bridge.playgama.com/v2/stable/playgama-bridge.js';

interface FakeSdk {
  log: string[];
  saves: SaveData[];
  rewarded: string[];
  interstitial: string[];
  /** `bridge.analytics.send` calls, and the version set before `initialize`. */
  events: Array<{ name: string; data: Record<string, unknown> }>;
  versionAtInit: unknown;
  emit(event: string, value: unknown): void;
}

/** Runs in the page in place of the SDK. Ads are lists of states, played one per 50 ms. */
function installFakeSdk(initialSave: unknown): void {
  const listeners: Record<string, (value: unknown) => void> = {};
  const fake: FakeSdk = {
    log: [document.querySelector('canvas') ? 'game drawn before the SDK' : 'clean start'],
    saves: [],
    rewarded: ['loading', 'opened', 'rewarded', 'closed'],
    interstitial: ['loading', 'opened', 'closed'],
    events: [],
    versionAtInit: undefined,
    emit: (event, value) => listeners[event]?.(value),
  };
  const on = (event: string, cb: (value: unknown) => void): void => {
    listeners[event] = cb;
  };
  const play = (kind: 'rewarded' | 'interstitial', placement: string): void => {
    fake.log.push(`${kind} ${placement}`);
    fake[kind].forEach((state, i) =>
      setTimeout(() => fake.emit(`${kind}_state_changed`, state), i * 50),
    );
  };
  const bridge = {
    gameVersion: undefined as unknown,
    initialize: () => {
      fake.versionAtInit = bridge.gameVersion;
      fake.log.push('initialize');
      return Promise.resolve();
    },
    setGameLoadingProgress: (percent: number) => {
      if (percent === 100) fake.log.push('loaded');
    },
    device: { type: 'mobile' },
    platform: {
      isAudioEnabled: true,
      isPaused: false,
      on,
      sendMessage: (message: string) => {
        const screen = document.querySelector('canvas')?.getAttribute('aria-label');
        fake.log.push(`${message} on ${screen}`);
        return Promise.resolve();
      },
    },
    advertisement: {
      isInterstitialSupported: true,
      isRewardedSupported: true,
      on,
      showInterstitial: (placement: string) => play('interstitial', placement),
      showRewarded: (placement: string) => play('rewarded', placement),
    },
    analytics: {
      send: (name: string, data: Record<string, unknown>) => fake.events.push({ name, data }),
    },
    storage: {
      get: () => {
        fake.log.push('load');
        return Promise.resolve([initialSave]);
      },
      set: (_keys: string[], values: string[]) => {
        fake.saves.push(JSON.parse(values[0] ?? 'null') as SaveData);
        return Promise.resolve();
      },
    },
  };
  Object.assign(window, { bridge, fake });
}

async function open(page: Page, save: SaveData | null): Promise<Locator> {
  await page.route(SDK_URL, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `(${installFakeSdk.toString()})(${JSON.stringify(save)})`,
    }),
  );
  await page.goto('/');
  const canvas = gameCanvas(page);
  await expectScreen(canvas, 'Menu', 15_000);
  await page.waitForTimeout(300);
  return canvas;
}

function readFake<T>(page: Page, read: (fake: FakeSdk) => T): Promise<T> {
  return page.evaluate<T>(`(${read.toString()})(window.fake)`);
}

const returning: SaveData = { ...createDefaultSave(), tutorialComplete: true, coins: 50 };

async function playUntilEscape(canvas: Locator): Promise<void> {
  await tapLogical(canvas, 270, 726);
  await expectScreen(canvas, 'Game');
  await expectScreen(canvas, 'Game Over', 150_000);
  await canvas.page().waitForTimeout(600);
}

test('starts in the order Playgama requires and ships its config', async ({ page }) => {
  await open(page, null);
  expect(await readFake(page, (fake) => fake.log)).toEqual([
    'clean start',
    'initialize',
    'loaded',
    'load',
    'game_ready on Catch Me: Menu',
  ]);
  const html = await (await page.request.get('/')).text();
  expect(html.indexOf(SDK_URL)).toBeGreaterThan(0);
  expect(html.indexOf('<script')).toBe(html.indexOf(`<script src="${SDK_URL}"`));
  const config = await page.request.get('/playgama-bridge-config.json');
  expect(config.ok()).toBe(true);
  expect(await config.json()).toHaveProperty('advertisement');
});

test('is playable when the SDK script is blocked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(SDK_URL, (route) => route.abort());
  await page.goto('/');
  const canvas = gameCanvas(page);
  await expectScreen(canvas, 'Menu', 15_000);
  await page.waitForTimeout(300);
  await tapLogical(canvas, 270, 726);
  await expectScreen(canvas, 'Game');
  expect(errors).toEqual([]);
});

test('Game Over survives every ad outcome and banks the run once', async ({ page }) => {
  test.setTimeout(420_000);
  const canvas = await open(page, returning);
  await playUntilEscape(canvas);

  // Closed early: no revive, the offer stays.
  await page.evaluate("window.fake.rewarded = ['loading', 'opened', 'closed']");
  await tapLogical(canvas, 270, 551);
  await page.waitForTimeout(800);
  await expectScreen(canvas, 'Game Over');

  // Watched to the end: the same run goes on.
  await page.evaluate("window.fake.rewarded = ['loading', 'opened', 'rewarded', 'closed']");
  await tapLogical(canvas, 270, 551);
  await expectScreen(canvas, 'Game');
  await expectScreen(canvas, 'Game Over', 150_000);
  await page.waitForTimeout(600);

  // No ad to show: the game moves on to Results by itself, with the run saved once.
  const before = await readFake(page, (fake) => fake.saves.length);
  await page.evaluate("window.fake.interstitial = ['loading', 'failed']");
  await tapLogical(canvas, 435, 791);
  await expectScreen(canvas, 'Results');
  expect(await readFake(page, (fake) => fake.saves.length)).toBe(before + 1);
  expect(await readFake(page, (fake) => fake.log.slice(5))).toEqual([
    'rewarded revive',
    'rewarded revive',
    'interstitial game_over',
  ]);
  // One run, revived once by the ad, reported through the Bridge (DECISIONS 2026-12-23).
  const events = await readFake(page, (fake) => fake.events);
  const runEvents = events.filter((e) => e.name.startsWith('run_'));
  expect(runEvents.map((e) => e.name)).toEqual(['run_started', 'run_ended']);
  expect(runEvents[1]?.data).toMatchObject({ outcome: 'escaped', revived: true, run_number: 1 });
  // Frame-rate samples come every 30 s of play, in the Playgama guide format.
  const sample = events.find((e) => e.name === 'performance_sample');
  expect(sample?.data).toMatchObject({ target_fps: 60, game_version: expect.any(String) });
  expect(sample?.data.active_ms).toBeGreaterThanOrEqual(30_000);
  expect(await readFake(page, (fake) => fake.versionAtInit)).toMatch(/^\d+\.\d+\.\d+$/);
});

test("offers the interstitial on Run again after a new player's first run", async ({ page }) => {
  test.setTimeout(330_000);
  const canvas = await open(page, null);
  await tapLogical(canvas, 270, 726);
  await expectScreen(canvas, 'Game');
  // The first run keeps the thief until a bust or 90 s of game time; headless runs the sim slower.
  await expectScreen(canvas, 'Game Over', 240_000);
  await page.waitForTimeout(600);
  await tapLogical(canvas, 179, 791); // Run again
  await expect
    .poll(() => readFake(page, (fake) => fake.log.includes('interstitial game_over')))
    .toBe(true);
});

test('holds still while the portal pauses it, and Quit banks the run once', async ({ page }) => {
  test.setTimeout(120_000);
  const canvas = await open(page, returning);
  await tapLogical(canvas, 270, 726);
  await expectScreen(canvas, 'Game');
  await page.waitForTimeout(1_500);

  await page.evaluate("window.fake.emit('pause_state_changed', true)");
  await page.waitForTimeout(200);
  const held = await canvas.screenshot();
  await page.waitForTimeout(700);
  expect((await canvas.screenshot()).equals(held)).toBe(true);
  await page.evaluate("window.fake.emit('pause_state_changed', false)");
  await page.waitForTimeout(300);
  expect((await canvas.screenshot()).equals(held)).toBe(false);

  await tapLogical(canvas, 48, -56);
  await expectScreen(canvas, 'Paused');
  await page.waitForTimeout(200);
  const before = await readFake(page, (fake) => fake.saves.length);
  await tapLogical(canvas, 270, 636);
  await tapLogical(canvas, 270, 636);
  await page.waitForTimeout(500);
  await expectScreen(canvas, 'Menu');
  expect(await readFake(page, (fake) => fake.saves.length)).toBe(before + 1);
  const ended = await readFake(page, (fake) => fake.events.filter((e) => e.name === 'run_ended'));
  expect(ended).toHaveLength(1);
  expect(ended[0]?.data).toMatchObject({ outcome: 'quit', revived: false });
});
