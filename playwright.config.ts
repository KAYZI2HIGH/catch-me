import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // Each browser draws WebGL on the CPU, and runs last real time: two at once miss their limits.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile-portrait',
      testIgnore: /playgama/,
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      // The PLATFORM=playgama build, with a fake SDK served in place of the real script.
      name: 'playgama',
      testMatch: /playgama/,
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        baseURL: 'http://127.0.0.1:4174',
      },
    },
  ],
  webServer: [
    {
      command:
        'npx vite preview --config vite/config.prod.mjs --port 4173 --host 127.0.0.1 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command:
        'npx vite build --config vite/config.prod.mjs --outDir dist-playgama && npx vite preview --config vite/config.prod.mjs --outDir dist-playgama --port 4174 --host 127.0.0.1 --strictPort',
      env: { PLATFORM: 'playgama' },
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
