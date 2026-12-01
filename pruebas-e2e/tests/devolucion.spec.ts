import { test, expect } from '@playwright/test';
import { env } from '../helpers/env';
import { sql, sqlFila } from '../helpers/oracle';
import { crearAlquilerQa, crearPeliculaQa, limpiarDatosQa } from '../helpers/qa';
import { adjuntarOracle, iniciarSesion } from '../helpers/ui';

test.describe.configure({ mode: 'serial' });

let idAlquiler = 0;

test.describe('CU-03 Registrar devolución de VHS', () => {
  test.afterAll(async () => {
    await limpiarDatosQa();
  });

  test('CP-03-01 Devolución válida', async ({ page }, testInfo) => {
    const pelicula = await crearPeliculaQa('DEV', 2.5, 1);
    idAlquiler = await crearAlquilerQa(pelicula.id, env.clientA, 7);

    await iniciarSesion(page, env.employee);
    await page.goto('empleado-devolucion.jsp');
    await page.locator('.devolucion-search-panel input[name="cedula"]').fill(env.clientA);
    await page.getByRole('button', { name: 'BUSCAR' }).click();

    await page.locator(`input[name="id"][value="${idAlquiler}"]`).check();
    await page.getByRole('button', { name: 'SELECCIONAR' }).click();

    const panel = page.locator('.devolucion-process-panel');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(pelicula.titulo);
    await panel.locator('select[name="estado_vhs"]').selectOption('DISPONIBLE');
    await panel.getByRole('button', { name: /PROCESAR DEVOLUCIÓN/i }).click();

    await expect(
      page.getByText('Devolución registrada. El VHS quedó como DISPONIBLE.'),
    ).toBeVisible();

    const estado = await sqlFila(
      `SELECT a.estado_alquiler,
              TO_CHAR(a.fecha_devolucion,'YYYY-MM-DD') fecha_devolucion,
              v.estado_fisico_vhs
       FROM Alquiler a JOIN Vhs v ON v.id_vhs=a.id_vhs
       WHERE a.id_alquiler=${idAlquiler}`,
    );
    expect(estado!.estado_alquiler).toBe('DEVUELTO');
    expect(estado!.fecha_devolucion).not.toBeNull();
    expect(estado!.estado_fisico_vhs).toBe('DISPONIBLE');

    await adjuntarOracle(testInfo, 'oracle-devolucion', {
      alquiler: idAlquiler,
      ...estado,
    });
  });

  test('CP-03-03 Doble devolución', async ({ page, request }, testInfo) => {
    test.skip(idAlquiler === 0, 'Ejecutar junto con CP-03-01: npx playwright test -g "CP-03-0[13]"');

    await iniciarSesion(page, env.employee);

    const antes = await sqlFila(
      `SELECT a.estado_alquiler,
              TO_CHAR(a.fecha_devolucion,'YYYY-MM-DD') fecha_devolucion,
              v.estado_fisico_vhs
       FROM Alquiler a JOIN Vhs v ON v.id_vhs=a.id_vhs
       WHERE a.id_alquiler=${idAlquiler}`,
    );

    const respuesta = await page.request.post('empleado-devolucion.jsp', {
      form: {
        accion: 'devolver',
        id: String(idAlquiler),
        cedula: env.clientA,
        estado_vhs: 'DISPONIBLE',
      },
      maxRedirects: 0,
    });
    expect(respuesta.status()).toBe(200);
    const html = await respuesta.text();
    expect(html).toContain('El alquiler no existe o ya fue devuelto.');

    const despues = await sqlFila(
      `SELECT a.estado_alquiler,
              TO_CHAR(a.fecha_devolucion,'YYYY-MM-DD') fecha_devolucion,
              v.estado_fisico_vhs
       FROM Alquiler a JOIN Vhs v ON v.id_vhs=a.id_vhs
       WHERE a.id_alquiler=${idAlquiler}`,
    );
    expect(despues).toEqual(antes);

    await adjuntarOracle(testInfo, 'oracle-reversion', {
      antes,
      despues,
      iguales: JSON.stringify(antes) === JSON.stringify(despues),
    });
  });

  test('CP-03-02 Cliente sin alquileres', async ({ page }) => {
    await iniciarSesion(page, env.employee);
    await page.goto('empleado-devolucion.jsp');
    await page.locator('.devolucion-search-panel input[name="cedula"]').fill(env.empty);
    await page.getByRole('button', { name: 'BUSCAR' }).click();

    await expect(page.getByText('No tiene alquileres activos.')).toBeVisible();
    await expect(page.locator('input[name="id"][type="radio"]')).toHaveCount(0);
  });
});
