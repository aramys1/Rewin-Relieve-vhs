import type { Page, TestInfo } from '@playwright/test';
import { env } from './env';

/** Inicia sesión con cédula y contraseña y espera la redirección por rol. */
export async function iniciarSesion(
  page: Page,
  cedula: string,
  password: string = env.password,
): Promise<void> {
  await page.goto('login.jsp');
  await page.fill('#usuario', cedula);
  await page.fill('#password', password);
  await Promise.all([
    page.waitForURL(/\/(index\.jsp|empleado-dashboard\.jsp|administrador-usuarios\.jsp)$/),
    page.getByRole('button', { name: 'ENTRAR' }).click(),
  ]);
}

/** Adjunta la comprobación de Oracle al reporte HTML del caso. */
export async function adjuntarOracle(
  testInfo: TestInfo,
  nombre: string,
  datos: unknown,
): Promise<void> {
  await testInfo.attach(nombre, {
    body: JSON.stringify(datos, null, 2),
    contentType: 'application/json',
  });
}
