import { test, expect } from '@playwright/test';
import { env } from '../helpers/env';
import { iniciarSesion } from '../helpers/ui';

test.describe('CU-06 Consultar historial', () => {
  test('CP-06-01 Estados del historial', async ({ page }) => {
    await iniciarSesion(page, env.clientA);
    await page.goto('cliente-historial.jsp');

    await expect(page.locator('h1')).toHaveText('Mi historial');
    await expect(page.locator('table.employee-table')).toContainText('E.T. the Extra-Terrestrial');
    await expect(page.locator('table.employee-table')).toContainText('ACTIVO');
    await expect(page.locator('table.employee-table')).toContainText('VENCIDO');
    await expect(page.locator('table.employee-table')).toContainText('DEVUELTO');
  });

  test('CP-06-02 Historial vacío', async ({ page }) => {
    await iniciarSesion(page, env.empty);
    await page.goto('cliente-historial.jsp');

    await expect(
      page.getByText('Todavía no tienes alquileres registrados.'),
    ).toBeVisible();
  });

  test('CP-06-03 Aislamiento entre clientes', async ({ browser }) => {
    const contextoA = await browser.newContext({ baseURL: env.baseURL });
    const contextoB = await browser.newContext({ baseURL: env.baseURL });

    const paginaA = await contextoA.newPage();
    await iniciarSesion(paginaA, env.clientA);
    await paginaA.goto('cliente-historial.jsp');
    const tablaA = paginaA.locator('table.employee-table');
    await expect(tablaA).toContainText('E.T. the Extra-Terrestrial');
    await expect(tablaA).not.toContainText(env.movieD);

    const paginaB = await contextoB.newPage();
    await iniciarSesion(paginaB, env.clientB);
    await paginaB.goto('cliente-historial.jsp');
    const tablaB = paginaB.locator('table.employee-table');
    await expect(tablaB).toContainText(env.movieD);
    await expect(tablaB).not.toContainText(env.movieA);

    await contextoA.close();
    await contextoB.close();
  });
});
