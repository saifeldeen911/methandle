import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: '.',
  testMatch: ['demo/tests/**/*.spec.ts'],
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
  },
  webServer: {
    command: 'npm run demo:server',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
