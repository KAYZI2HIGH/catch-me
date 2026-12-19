import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** `npm run perf`: frame-time and memory measurements (AGENTS §8, §11). Not part of `npm run e2e`. */
export default defineConfig({
  ...base,
  testDir: './tests/perf',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    ...base.use,
    // Use the machine's GPU: headless Chromium otherwise renders WebGL on the CPU.
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] },
  },
});
