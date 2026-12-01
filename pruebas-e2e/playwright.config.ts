import { defineConfig } from '@playwright/test';
import { env } from './helpers/env';

export default defineConfig({
  testDir: './tests',
  // Una sola sesión a la vez: los casos de mutación comparten datos QA.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: env.baseURL,
    headless: true,
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
    locale: 'es-ES',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
