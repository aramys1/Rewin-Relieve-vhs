import { test, expect } from '@playwright/test';
import { env } from '../helpers/env';

test.describe('CU-07 Iniciar sesión', () => {
  test('CP-07-01 Acceso por rol', async ({ browser }) => {
    const casos = [
      { cedula: env.clientA, ruta: /\/index\.jsp$/, nombre: 'cliente' },
      { cedula: env.employee, ruta: /\/empleado-dashboard\.jsp$/, nombre: 'empleado' },
      { cedula: env.admin, ruta: /\/administrador-usuarios\.jsp$/, nombre: 'administrador' },
    ];

    for (const caso of casos) {
      const contexto = await browser.newContext({ baseURL: env.baseURL });
      const pagina = await contexto.newPage();
      await pagina.goto('login.jsp');
      await pagina.fill('#usuario', caso.cedula);
      await pagina.fill('#password', env.password);
      await Promise.all([
        pagina.waitForURL(caso.ruta),
        pagina.getByRole('button', { name: 'ENTRAR' }).click(),
      ]);
      await expect(pagina).toHaveURL(caso.ruta);
      await expect(pagina.locator('nav.navbar')).toBeVisible();
      await contexto.close();
    }
  });

  test('CP-07-02 Contraseña incorrecta', async ({ page }) => {
    await page.goto('login.jsp');
    await page.fill('#usuario', env.clientA);
    await page.fill('#password', 'ClaveIncorrecta!');
    await page.getByRole('button', { name: 'ENTRAR' }).click();

    await expect(page.getByText('Cédula o contraseña incorrecta.')).toBeVisible();
    await expect(page).toHaveURL(/login\.jsp$/);
    await expect(page.getByRole('link', { name: 'Mi historial' })).toHaveCount(0);
  });

  test('CP-07-03 Cédula inexistente', async ({ page }) => {
    const usuario = await page.request.get(
      `${env.baseURL}login.jsp?usuario=${encodeURIComponent(env.absent)}`,
    );
    expect(usuario.status()).toBe(200);

    await page.goto('login.jsp');
    await page.fill('#usuario', env.absent);
    await page.fill('#password', env.password);
    await page.getByRole('button', { name: 'ENTRAR' }).click();

    await expect(page.getByText('Cédula o contraseña incorrecta.')).toBeVisible();
    await expect(page).toHaveURL(/login\.jsp$/);
  });
});
