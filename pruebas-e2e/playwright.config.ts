import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests', testMatch: ['catalogo-auth.spec.ts', 'mutaciones.spec.ts'], workers: 1, fullyParallel: false, timeout: 60000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: process.env.BASE_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure', browserName: 'chromium' } });
