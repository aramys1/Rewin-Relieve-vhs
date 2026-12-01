import { test, expect, type Page } from '@playwright/test';
import { env } from '../helpers/env';
import { sql } from '../helpers/oracle';
import { crearClienteQa, crearPeliculaQa, limpiarDatosQa } from '../helpers/qa';
import { adjuntarOracle, iniciarSesion } from '../helpers/ui';

test.describe.configure({ mode: 'serial' });

async function agregarAlCarrito(page: Page, idPelicula: number): Promise<void> {
  await page.goto(`pelicula-detalle.jsp?id=${idPelicula}`);
  await page.getByRole('button', { name: /AGREGAR AL CARRITO/i }).click();
}

test.describe('CU-04 Procesar alquiler desde carrito', () => {
  test.afterAll(async () => {
    await limpiarDatosQa();
  });

  test('CP-04-01 Alquiler válido', async ({ page }, testInfo) => {
    const cliente = await crearClienteQa('C1');
    const peliculaA = await crearPeliculaQa('CART-A', 2.5, 2);
    const peliculaB = await crearPeliculaQa('CART-B', 3, 2);

    await iniciarSesion(page, cliente.cedula, env.qaPassword);
    await agregarAlCarrito(page, peliculaA.id);
    await agregarAlCarrito(page, peliculaB.id);

    await page.goto('cliente-carrito.jsp');
    await expect(page.locator('.account-limit')).toContainText('Total por día: $5.50');

    await page.fill('#rentalDays', '5');
    await expect(page.locator('#rentalTotal')).toHaveText('27.50');

    await page.getByRole('button', { name: 'ALQUILAR' }).click();
    await expect(page.getByText(/Alquiler confirmado por 5 día\(s\)\. Películas alquiladas: 2\./)).toBeVisible();
    await expect(page.getByText('El carrito esta vacio.')).toBeVisible();

    const [alquileres] = await sql(
      `SELECT p.titulo, a.estado_alquiler
       FROM Alquiler a
       JOIN Vhs v ON v.id_vhs=a.id_vhs
       JOIN Peliculas p ON p.id_pelicula=v.id_pelicula
       WHERE a.id_usuario_cliente=${cliente.id}
       ORDER BY p.titulo`,
    );
    expect(alquileres).toHaveLength(2);

    const [copias] = await sql(
      `SELECT COUNT(*) total FROM Vhs v
       WHERE v.id_pelicula IN (${peliculaA.id},${peliculaB.id}) AND UPPER(v.estado_fisico_vhs)='ALQUILADO'`,
    );
    expect(Number(copias[0].total)).toBe(2);

    await adjuntarOracle(testInfo, 'oracle-alquiler', {
      cliente: cliente.cedula,
      alquileres,
      copiasOcupadas: Number(copias[0].total),
      totalEsperado: 27.5,
    });
  });

  test('CP-04-02 Límite de tres películas', async ({ page }) => {
    const cliente = await crearClienteQa('C2');
    const peliculas = [];
    for (const sufijo of ['LIM-1', 'LIM-2', 'LIM-3', 'LIM-4']) {
      peliculas.push(await crearPeliculaQa(sufijo, 1, 2));
    }

    await iniciarSesion(page, cliente.cedula, env.qaPassword);
    for (const pelicula of peliculas.slice(0, 3)) {
      await agregarAlCarrito(page, pelicula.id);
    }

    await page.goto(`pelicula-detalle.jsp?id=${peliculas[3].id}`);
    await page.getByRole('button', { name: /AGREGAR AL CARRITO/i }).click();

    await expect(
      page.getByText('El carrito permite un maximo de 3 peliculas.'),
    ).toBeVisible();
    await expect(page.locator('table.employee-table tbody tr')).toHaveCount(3);
    await expect(page.locator('.account-limit')).toContainText('Espacios disponibles: 0 / 3');
  });

  test('CP-04-03 Última copia agotada', async ({ browser }, testInfo) => {
    const clienteA = await crearClienteQa('C3A');
    const clienteB = await crearClienteQa('C3B');
    const peliculaX = await crearPeliculaQa('ULT-X', 2, 2);
    const peliculaY = await crearPeliculaQa('ULT-Y', 2, 1);

    const contextoA = await browser.newContext({ baseURL: env.baseURL });
    const contextoB = await browser.newContext({ baseURL: env.baseURL });

    const paginaA = await contextoA.newPage();
    await iniciarSesion(paginaA, clienteA.cedula, env.qaPassword);
    await agregarAlCarrito(paginaA, peliculaX.id);
    await agregarAlCarrito(paginaA, peliculaY.id);

    const paginaB = await contextoB.newPage();
    await iniciarSesion(paginaB, clienteB.cedula, env.qaPassword);
    await agregarAlCarrito(paginaB, peliculaY.id);
    await paginaB.goto('cliente-carrito.jsp');
    await paginaB.fill('#rentalDays', '1');
    await paginaB.getByRole('button', { name: 'ALQUILAR' }).click();
    await expect(paginaB.getByText(/Alquiler confirmado por 1 día\(s\)/)).toBeVisible();

    await paginaA.goto('cliente-carrito.jsp');
    await paginaA.getByRole('button', { name: 'ALQUILAR' }).click();
    await expect(
      paginaA.getByText(/Una de las películas ya no tiene copias disponibles\./),
    ).toBeVisible();
    await expect(paginaA.locator('table.employee-table tbody tr')).toHaveCount(2);

    const [alquileresA] = await sql(
      `SELECT COUNT(*) total FROM Alquiler WHERE id_usuario_cliente=${clienteA.id}`,
    );
    expect(Number(alquileresA[0].total)).toBe(0);

    const [disponiblesX] = await sql(
      `SELECT COUNT(*) total FROM Vhs v
       WHERE v.id_pelicula=${peliculaX.id} AND UPPER(v.estado_fisico_vhs)='DISPONIBLE'
         AND NOT EXISTS (SELECT 1 FROM Alquiler a WHERE a.id_vhs=v.id_vhs AND a.fecha_devolucion IS NULL)`,
    );
    expect(Number(disponiblesX[0].total)).toBe(2);

    const [duenioY] = await sql(
      `SELECT u.ced_usuario FROM Alquiler a
       JOIN Usuario u ON u.id_usuario=a.id_usuario_cliente
       JOIN Vhs v ON v.id_vhs=a.id_vhs
       WHERE v.id_pelicula=${peliculaY.id} AND a.fecha_devolucion IS NULL`,
    );
    expect(duenioY[0].ced_usuario).toBe(clienteB.cedula);

    await adjuntarOracle(testInfo, 'oracle-ultima-copia', {
      alquileresClienteA: Number(alquileresA[0].total),
      copiasDisponiblesX: Number(disponiblesX[0].total),
      duenioUltimaCopiaY: duenioY[0].ced_usuario,
    });

    await contextoA.close();
    await contextoB.close();
  });
});
