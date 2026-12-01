import { test, expect, Page, TestInfo } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const run = process.env.QA_RUN || '', password = process.env.QA_PASSWORD || '';
const cp = process.env.ORACLE_TEST_CLASSPATH || '', base = process.env.BASE_URL || '';
const employee = process.env.PRA_EMPLOYEE || '', employeePassword = process.env.PRA_PASSWORD || '';
const user = (s: string) => `QA${run}${s}`;
const movie = (s: string) => `QA_${run}_${s}`;
const source = path.resolve(__dirname, '../oracle/Fixtures.java');
let created = false, rentalId = '', returned = '';
function db(action: string, ...args: string[]) {
  return execFileSync('java', ['--class-path', cp, source, run, action, ...args], { encoding: 'utf8', timeout: 90000 }).trim();
}
async function evidence(info: TestInfo, label: string, text: string) {
  await info.attach(label, { body: text, contentType: 'text/plain' });
}
async function login(page: Page, cedula: string, secret: string) {
  await page.goto('login.jsp'); await page.locator('#usuario').fill(cedula); await page.locator('#password').fill(secret);
  await page.getByRole('button', { name: 'ENTRAR' }).click();
}
async function add(page: Page, suffix: string) {
  const id = db('ids', suffix).split('|')[0];
  await page.goto(`pelicula-detalle.jsp?id=${id}`);
  await page.getByRole('button', { name: 'AGREGAR AL CARRITO' }).click();
  await expect(page.locator('main')).toContainText('Película agregada al carrito');
}
test.describe('Mutaciones con datos exclusivos', () => {
  test.setTimeout(180000);
  test.beforeAll(() => {
    if (!/^\d{8}$/.test(run) || !password || !cp || !employee || !employeePassword || !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(base))
      throw new Error('Defina QA_RUN, QA_PASSWORD, ORACLE_TEST_CLASSPATH, credenciales de empleado y BASE_URL local');
    expect(db('setup')).toContain('SETUP_OK'); created = true;
  });
  test.afterAll(async ({}, info) => { if (created) {
    const result = db('cleanup'), remaining = db('verify');
    await evidence(info, 'oracle-limpieza', `${result}\nUsuarios|Películas|Correo restante: ${remaining}`);
    expect(result).toContain('CLEANUP_OK'); expect(remaining).toBe('0|0|0');
  } });

  test('CP-02-01 crear cuenta válida y verificar registros', async ({ page }, info) => {
    await page.goto('registro.jsp');
    await page.locator('#cedula').fill(user('R')); await page.locator('#primerNombre').fill('QA');
    await page.locator('#primerApellido').fill('Automatizacion'); await page.locator('#correo').fill(`qa.${run}@example.invalid`);
    await page.getByRole('button', { name: 'CONTINUAR' }).click();
    await page.locator('#password').fill(password); await page.locator('#confirmPassword').fill(password);
    await page.locator('#numeroTarjeta').fill('0000000000000000'); await page.locator('#tipoTarjeta').selectOption('CREDITO');
    await page.locator('#vencimiento').fill('12/99'); await page.getByRole('button', { name: 'CREAR CUENTA' }).click();
    await expect(page).toHaveURL(/login\.jsp/); await login(page, user('R'), password); await expect(page).toHaveURL(/index\.jsp/);
    const persisted = db('registration'); await evidence(info, 'oracle-registro', persisted); expect(persisted).toBe('1|1|1');
  });

  test('CP-03-01 devolución válida', async ({ page }, info) => {
    rentalId = db('rental', 'RETURN').split('|')[0]; expect(rentalId).toMatch(/^\d+$/);
    await login(page, employee, employeePassword); await page.goto('empleado-devolucion.jsp');
    await page.locator('input[name=cedula]').first().fill(user('A')); await page.getByRole('button', { name: 'BUSCAR' }).click();
    await page.locator(`input[type=radio][value="${rentalId}"]`).check(); await page.getByRole('button', { name: 'SELECCIONAR' }).click();
    await page.locator('[name=estado_vhs]').selectOption('DISPONIBLE'); await page.getByRole('button', { name: /PROCESAR DEVOLUCIÓN/ }).click();
    await expect(page.locator('main')).toContainText('Devolución registrada. El VHS quedó como DISPONIBLE.');
    returned = db('rental', 'RETURN'); await evidence(info, 'oracle-devolucion', returned);
    expect(returned).toMatch(new RegExp(`^${rentalId}\\|DEVUELTO\\|[^|]+\\|DISPONIBLE$`)); expect(returned).not.toContain('|NULL|');
  });

  test('CP-03-03 doble devolución no altera registro', async ({ page }, info) => {
    expect(rentalId && returned).toBeTruthy(); await login(page, employee, employeePassword);
    await page.goto(`empleado-devolucion.jsp?cedula=${encodeURIComponent(user('A'))}`);
    await expect(page.locator(`input[type=radio][value="${rentalId}"]`)).toHaveCount(0);
    const response = await page.request.post('empleado-devolucion.jsp', { form: { accion: 'devolver', id: rentalId, cedula: user('A'), estado_vhs: 'DANADO' } });
    expect(await response.text()).toContain('El alquiler no existe o ya fue devuelto.');
    const after = db('rental', 'RETURN'); await evidence(info, 'oracle-antes-despues', `${returned}\n${after}`); expect(after).toBe(returned);
  });

  test('CP-04-01 alquiler válido y persistencia', async ({ page }, info) => {
    await login(page, user('A'), password); await add(page, 'PAIR1'); await add(page, 'PAIR2');
    await page.locator('#rentalDays').fill('5'); await expect(page.locator('[data-daily-total]')).toContainText('5.50');
    await expect(page.locator('#rentalTotal')).toHaveText('27.50'); await page.getByRole('button', { name: 'ALQUILAR', exact: true }).click();
    await expect(page.locator('main')).toContainText('Alquiler confirmado por 5 día(s). Películas alquiladas: 2.');
    await expect(page.locator('tbody')).toContainText('El carrito esta vacio.');
    const a = db('counts','A','PAIR1'), b = db('counts','A','PAIR2'); await evidence(info,'oracle-alquileres',`${a}\n${b}`);
    expect(a).toBe('1|0'); expect(b).toBe('1|0');
  });

  test('CP-04-03 última copia agotada revierte todo', async ({ browser }, info) => {
    const ca = await browser.newContext({baseURL:base}), cb = await browser.newContext({baseURL:base});
    try {
      const a = await ca.newPage(), b = await cb.newPage(); await login(a,user('A'),password); await login(b,user('B'),password);
      await add(a,'SAFE'); await add(a,'LAST'); await add(b,'LAST');
      await b.getByRole('button',{name:'ALQUILAR',exact:true}).click(); await expect(b.locator('main')).toContainText('Alquiler confirmado');
      await a.getByRole('button',{name:'ALQUILAR',exact:true}).click(); await expect(a.locator('main')).toContainText('Una de las películas ya no tiene copias disponibles');
      await expect(a.locator('tbody')).toContainText(movie('SAFE')); await expect(a.locator('tbody')).toContainText(movie('LAST'));
      const safe=db('counts','A','SAFE'), lastA=db('counts','A','LAST'), lastB=db('counts','B','LAST');
      await evidence(info,'oracle-reversion',`SAFE A ${safe}\nLAST A ${lastA}\nLAST B ${lastB}`);
      expect(safe).toBe('0|1'); expect(lastA).toBe('0|0'); expect(lastB).toBe('1|0');
    } finally { await ca.close(); await cb.close(); }
  });

  test('CP-05-01 crear película y copias', async ({ page }, info) => {
    await login(page, employee, employeePassword); await page.goto('empleado-inventario.jsp');
    await page.locator('[data-add-movie-toggle]').first().click();
    await page.locator('[name=titulo]').fill(movie('INVENTORY')); await page.locator('[name=fechaEstreno]').fill('1990-01-01');
    await page.locator('[name=precio]').fill('2.50'); await page.locator('[name=clasificacion]').selectOption({index:1});
    await page.locator('[name=copias]').fill('2'); await page.locator('[name=generos]').first().check();
    await page.locator('[name=sinopsis]').fill('Pelicula ficticia de automatizacion.');
    await page.getByRole('button',{name:'GUARDAR PELÍCULA'}).click();
    await expect(page).toHaveURL(/empleado-pelicula-editar\.jsp\?id=\d+&creada=1/);
    await expect(page.locator('body')).toContainText('La película y sus copias se crearon correctamente.');
    const result=db('inventory'); await evidence(info,'oracle-inventario',result); expect(result).toMatch(/^\d+\|2\|1\|1$/);
  });
});
