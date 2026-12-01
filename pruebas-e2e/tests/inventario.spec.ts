import { test, expect } from '@playwright/test';
import { env } from '../helpers/env';
import { sql, sqlFila } from '../helpers/oracle';
import { limpiarDatosQa } from '../helpers/qa';
import { adjuntarOracle, iniciarSesion } from '../helpers/ui';

async function borrarPeliculaQa(idPelicula: number): Promise<void> {
  await sql(
    `DELETE FROM Alquiler WHERE id_vhs IN (SELECT id_vhs FROM Vhs WHERE id_pelicula=${idPelicula});
     DELETE FROM Vhs WHERE id_pelicula=${idPelicula};
     DELETE FROM PeliculasGeneros WHERE id_pelicula=${idPelicula};
     DELETE FROM Publicacion WHERE id_pelicula=${idPelicula};
     DELETE FROM Peliculas WHERE id_pelicula=${idPelicula}`,
  );
}

test.describe('CU-05 Gestionar inventario', () => {
  test.afterAll(async () => {
    await limpiarDatosQa();
  });

  test('CP-05-01 Crear película', async ({ page }, testInfo) => {
    const titulo = `${env.qaPrefix}-INV`;
    await iniciarSesion(page, env.employee);
    await page.goto('empleado-inventario.jsp');

    await page.locator('button[data-add-movie-toggle]').first().click();
    const panel = page.locator('[data-add-movie-panel]');
    await expect(panel).toBeVisible();

    await panel.locator('input[name="titulo"]').fill(titulo);
    await panel.locator('input[name="fechaEstreno"]').fill('2024-05-01');
    await panel.locator('input[name="precio"]').fill('2.75');
    await panel.locator('select[name="clasificacion"]').selectOption('2');
    await panel.locator('input[name="copias"]').fill('2');
    await panel.locator('input[name="estadoInicial"]').fill('DISPONIBLE');
    await panel.locator('input[name="imagenUrl"]').fill('posters/scary.jpg');
    await panel.locator('input[name="generos"][value="6"]').check();
    await panel.locator('textarea[name="sinopsis"]').fill('Pelicula temporal creada por Playwright.');

    await Promise.all([
      page.waitForURL(/empleado-pelicula-editar\.jsp\?id=\d+&creada=1$/),
      panel.getByRole('button', { name: 'GUARDAR PELÍCULA' }).click(),
    ]);

    await expect(
      page.getByText('La película y sus copias se crearon correctamente.'),
    ).toBeVisible();

    const registro = await sqlFila(
      `SELECT p.id_pelicula,
              (SELECT COUNT(*) FROM Vhs v WHERE v.id_pelicula=p.id_pelicula) copias,
              (SELECT COUNT(*) FROM PeliculasGeneros pg WHERE pg.id_pelicula=p.id_pelicula) generos,
              (SELECT COUNT(*) FROM Publicacion pu WHERE pu.id_pelicula=p.id_pelicula) publicaciones
       FROM Peliculas p WHERE p.titulo='${titulo}'`,
    );

    expect(registro, 'La película debe existir en Oracle').not.toBeNull();
    expect(Number(registro!.copias)).toBe(2);
    expect(Number(registro!.generos)).toBe(1);
    expect(Number(registro!.publicaciones)).toBe(1);

    await adjuntarOracle(testInfo, 'oracle-pelicula', {
      titulo,
      copias: Number(registro!.copias),
      generos: Number(registro!.generos),
      publicaciones: Number(registro!.publicaciones),
    });

    await borrarPeliculaQa(Number(registro!.id_pelicula));
  });

  test('CP-05-02 Cantidad negativa', async ({ page }) => {
    const titulo = `${env.qaPrefix}-NEG`;
    await iniciarSesion(page, env.employee);

    const respuesta = await page.request.post('empleado-inventario.jsp', {
      form: {
        accion: 'crear',
        titulo,
        fechaEstreno: '2024-05-01',
        precio: '2.50',
        clasificacion: '2',
        copias: '-1',
        estadoInicial: 'DISPONIBLE',
        imagenUrl: '',
        sinopsis: 'Validacion del servidor para copias negativas.',
        generos: '6',
      },
      maxRedirects: 0,
    });

    expect(respuesta.status()).toBe(200);
    expect(await respuesta.text()).toContain('las copias deben estar entre 0 y 100');

    const creada = await sqlFila(`SELECT id_pelicula FROM Peliculas WHERE titulo='${titulo}'`);
    expect(creada).toBeNull();
  });

  test('CP-05-03 Cantidad mayor que 100', async ({ page }) => {
    const titulo = `${env.qaPrefix}-MAX`;
    await iniciarSesion(page, env.employee);

    const respuesta = await page.request.post('empleado-inventario.jsp', {
      form: {
        accion: 'crear',
        titulo,
        fechaEstreno: '2024-05-01',
        precio: '2.50',
        clasificacion: '2',
        copias: '101',
        estadoInicial: 'DISPONIBLE',
        imagenUrl: '',
        sinopsis: 'Validacion del servidor para demasiadas copias.',
        generos: '6',
      },
      maxRedirects: 0,
    });

    expect(respuesta.status()).toBe(200);
    expect(await respuesta.text()).toContain('las copias deben estar entre 0 y 100');

    const creada = await sqlFila(`SELECT id_pelicula FROM Peliculas WHERE titulo='${titulo}'`);
    expect(creada).toBeNull();
  });
});
