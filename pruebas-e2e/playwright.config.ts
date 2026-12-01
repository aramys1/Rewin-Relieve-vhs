import { defineConfig } from '@playwright/test';
import { env } from './helpers/env';

export default defineConfig({
  testDir: './tests',
  // Una sola sesión a la vez: los casos de mutación comparten datos QA.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // La aplicación consulta Oracle en cada JSP (~1 s por página en reposo) y los
  // casos de mutación encadenan varias páginas. Con 90 s algunos casos lentos
  // (CP-03-01 llegó a 68 s) se cortaban a mitad.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: env.baseURL,
    headless: true,
    // Si Tomcat está atendiendo otra cosa (otra suite, k6), una página puede
    // tardar más de 20 s: el clic o el POST se abortaba con el servidor aún
    // respondiendo. Estos valores dejan margen sin volver la suite eterna.
    actionTimeout: 60_000,
    navigationTimeout: 120_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
    locale: 'es-ES',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
