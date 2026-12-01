import { test, expect, Page } from '@playwright/test';
const base = process.env.BASE_URL, pass = process.env.PRA_PASSWORD;
const movies = [process.env.PRA_MOVIE_A || 'Back to the Future', process.env.PRA_MOVIE_B || 'Jurassic Park', process.env.PRA_MOVIE_C || 'Forrest Gump', process.env.PRA_MOVIE_D || 'The Lion King'];
test.beforeEach(() => { test.skip(!base, 'Definir BASE_URL'); });
async function login(page: Page, user: string, password: string) {
  await page.goto('login.jsp'); await page.locator('#usuario').fill(user);
  await page.locator('#password').fill(password); await page.getByRole('button', { name: 'ENTRAR' }).click();
}
test('CP-01-01 búsqueda y ficha', async ({ page }) => {
  await page.goto('catalogo.jsp'); await page.locator('[name=buscar]').fill('Terminator 2');
  await page.getByRole('button', { name: 'BUSCAR' }).click();
  const card = page.locator('article.release-card').filter({ hasText: 'Terminator 2' });
  await expect(card).toHaveCount(1); await expect(card.locator('.card-meta')).toContainText('1991');
  await expect(card.locator('.card-price')).toBeVisible();
  await card.getByRole('link', { name: /ALQUILAR PELÍCULA/i }).click();
  await expect(page.locator('h1')).toContainText('Terminator 2'); await expect(page.getByText('Copias disponibles:')).toBeVisible();
});
test('CP-01-02 búsqueda sin coincidencias', async ({ page }) => {
  await page.goto('catalogo.jsp'); await page.locator('[name=buscar]').fill('El padrino');
  await page.getByRole('button', { name: 'BUSCAR' }).click(); await expect(page.locator('.release-card')).toHaveCount(0);
  await expect(page.locator('.employee-empty')).toContainText('No se encontraron películas por ese nombre');
  await page.getByRole('link', { name: 'Limpiar' }).click(); await expect(page.locator('.release-card').first()).toBeVisible();
});
test('CP-01-03 película inexistente', async ({ page }) => {
  await page.goto('pelicula-detalle.jsp?id=-1'); await expect(page.locator('main')).toContainText('No se encontró la película solicitada');
  await expect(page.locator('form[action="cliente-carrito.jsp"]')).toHaveCount(0);
});
test('CP-07-01 acceso para los tres roles', async ({ browser }) => {
  test.skip(!pass || !process.env.PRA_CLIENT_A || !process.env.PRA_EMPLOYEE || !process.env.PRA_ADMIN, 'Definir credenciales de Práctica');
  for (const [user, destination] of [[process.env.PRA_CLIENT_A, 'index.jsp'], [process.env.PRA_EMPLOYEE, 'empleado-dashboard.jsp'], [process.env.PRA_ADMIN, 'administrador-usuarios.jsp']]) {
    const context = await browser.newContext({ baseURL: base }); const page = await context.newPage();
    await login(page, user!, pass!); await expect(page).toHaveURL(new RegExp(destination!.replace('.', '\\.') + '$')); await context.close();
  }
});
test('CP-07-02 contraseña incorrecta', async ({ page }) => {
  test.skip(!process.env.PRA_CLIENT_A, 'Definir PRA_CLIENT_A'); await login(page, process.env.PRA_CLIENT_A!, 'Incorrecta26!');
  await expect(page.locator('.login-alert')).toContainText('Cédula o contraseña incorrecta');
});
test('CP-07-03 cédula inexistente', async ({ page }) => {
  test.skip(!process.env.PRA_ABSENT, 'Definir PRA_ABSENT'); await login(page, process.env.PRA_ABSENT!, 'Incorrecta26!');
  await expect(page.locator('.login-alert')).toContainText('Cédula o contraseña incorrecta');
});
test('CP-06-01 historial con estados', async ({ page }) => {
  test.skip(!pass || !process.env.PRA_CLIENT_A, 'Definir credenciales'); await login(page, process.env.PRA_CLIENT_A!, pass!);
  await page.goto('cliente-historial.jsp'); for (const state of ['ACTIVO', 'VENCIDO', 'DEVUELTO']) await expect(page.locator('tbody')).toContainText(state);
});
test('CP-06-02 historial vacío', async ({ page }) => {
  test.skip(!pass || !process.env.PRA_EMPTY, 'Definir credenciales'); await login(page, process.env.PRA_EMPTY!, pass!);
  await page.goto('cliente-historial.jsp'); await expect(page.locator('tbody')).toContainText('Todavía no tienes alquileres registrados');
});
test('CP-06-03 aislamiento de historiales', async ({ browser }) => {
  test.skip(!pass || !process.env.PRA_CLIENT_A || !process.env.PRA_CLIENT_B, 'Definir credenciales');
  const a = await browser.newContext({ baseURL: base }); const b = await browser.newContext({ baseURL: base });
  const pa = await a.newPage(); const pb = await b.newPage();
  await login(pa, process.env.PRA_CLIENT_A!, pass!); await login(pb, process.env.PRA_CLIENT_B!, pass!);
  await pa.goto('cliente-historial.jsp'); await pb.goto('cliente-historial.jsp');
  await expect(pa.locator('tbody')).toContainText(movies[0]); await expect(pb.locator('tbody')).not.toContainText(movies[0]);
  await expect(pb.locator('tbody')).toContainText(movies[3]); await expect(pa.locator('tbody')).not.toContainText(movies[3]);
  await a.close(); await b.close();
});
test('CP-03-02 cliente sin alquileres activos', async ({ page }) => {
  test.skip(!pass || !process.env.PRA_EMPLOYEE || !process.env.PRA_EMPTY, 'Definir credenciales');
  await login(page, process.env.PRA_EMPLOYEE!, pass!);
  await page.goto('empleado-devolucion.jsp'); await page.locator('[name=cedula]').first().fill(process.env.PRA_EMPTY!);
  await page.getByRole('button', { name: 'BUSCAR' }).click();
  await expect(page.locator('main')).toContainText('No tiene alquileres activos.');
  await expect(page.locator('input[name=id]')).toHaveCount(0);
});
for (const [id, copies] of [['CP-05-02', '-1'], ['CP-05-03', '101']]) {
  test(`${id} validación de copias en servidor`, async ({ page }) => {
    test.skip(!pass || !process.env.PRA_EMPLOYEE, 'Definir credenciales');
    await login(page, process.env.PRA_EMPLOYEE!, pass!); await page.goto('empleado-inventario.jsp');
    const classification = await page.locator('select[name=clasificacion] option').nth(1).getAttribute('value');
    expect(classification).toBeTruthy();
    const response = await page.request.post('empleado-inventario.jsp', { form: { accion: 'crear', titulo: `QA_INVALID_${id}`, fechaEstreno: '1990-01-01', precio: '2', sinopsis: 'Prueba', clasificacion: classification!, copias: copies, estadoInicial: 'DISPONIBLE' } });
    expect(await response.text()).toContain('las copias deben estar entre 0 y 100');
  });
}
test('CP-02-02 contraseñas distintas en servidor', async ({ page }) => {
  test.skip(!process.env.PRA_ABSENT, 'Definir PRA_ABSENT');
  await page.goto('registro.jsp');
  const first = await page.request.post('registro.jsp', { form: { cedula: process.env.PRA_ABSENT!, primerNombre: 'QA', primerApellido: 'Prueba', correo: 'qa.automatizacion@example.invalid', celular: '' } });
  const html = await first.text();
  const token = html.match(/name="token" value="([^"]+)"/)?.[1];
  expect(token).toBeTruthy();
  const result = await page.request.post('registro.jsp', { form: { paso: 'acceso', token: token!, password: 'Prueba123', confirmPassword: 'Prueba124', numeroTarjeta: '4111111111111111', tipoTarjeta: 'CREDITO', vencimiento: '12/99' } });
  expect(await result.text()).toContain('Ingresa y confirma la misma contraseña');
});
test('CP-02-03 cédula duplicada', async ({ page }) => {
  test.skip(!process.env.PRA_CLIENT_A, 'Definir PRA_CLIENT_A');
  await page.goto('registro.jsp');
  const first = await page.request.post('registro.jsp', { form: { cedula: process.env.PRA_CLIENT_A!, primerNombre: 'QA', primerApellido: 'Prueba', correo: 'qa.automatizacion@example.invalid', celular: '' } });
  const token = (await first.text()).match(/name="token" value="([^"]+)"/)?.[1];
  expect(token).toBeTruthy();
  const result = await page.request.post('registro.jsp', { form: { paso: 'acceso', token: token!, password: 'Prueba123', confirmPassword: 'Prueba123', numeroTarjeta: '4111111111111111', tipoTarjeta: 'CREDITO', vencimiento: '12/99' } });
  expect(await result.text()).toContain('Ya existe una cuenta con esa cédula');
});
test('CP-04-02 límite de tres películas', async ({ page }) => {
  test.skip(!pass || !process.env.PRA_CLIENT_A, 'Definir credenciales');
  await login(page, process.env.PRA_CLIENT_A!, pass!);
  for (const title of movies) {
    await page.goto('catalogo.jsp?tipo=nombre&buscar=' + encodeURIComponent(title));
    const card = page.locator('article.release-card').filter({ has: page.locator('.card-title', { hasText: title }) });
    await expect(card).toHaveCount(1); await card.getByRole('link', { name: /ALQUILAR PELÍCULA/i }).click();
    await page.getByRole('button', { name: 'AGREGAR AL CARRITO' }).click();
  }
  await expect(page.locator('main')).toContainText('El carrito permite un maximo de 3 peliculas.');
  const rows = page.locator('tbody tr'); await expect(rows).toHaveCount(3);
  await expect(page.locator('tbody')).not.toContainText(movies[3]);
});
