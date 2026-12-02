import { test, expect } from '@playwright/test';
import { env } from '../helpers/env';
import { sqlFila } from '../helpers/oracle';
import { eliminarClienteQa } from '../helpers/qa';
import { adjuntarOracle } from '../helpers/ui';

async function completarPrimerPaso(
  page: import('@playwright/test').Page,
  cedula: string,
): Promise<{ correo: string }> {
  // El registro actual pide un correo personal obligatorio (UsuarioEmail).
  // El servidor guarda el correo en minúsculas.
  const correo = `qa.${cedula.toLowerCase()}@rewind.test`;
  await page.goto('registro.jsp');
  await page.fill('#primerNombre', 'QA');
  await page.fill('#primerApellido', 'Prueba');
  await page.fill('#correo', correo);
  await page.fill('#cedula', cedula);
  await page.fill('#celular', '04141234567');
  await page.getByRole('button', { name: 'CONTINUAR' }).click();
  await expect(page.locator('input[name="paso"]')).toHaveValue('acceso');
  return { correo };
}

async function completarSegundoPaso(
  page: import('@playwright/test').Page,
  password: string,
  confirmacion: string,
): Promise<void> {
  await page.fill('#password', password);
  await page.fill('#confirmPassword', confirmacion);
  await page.fill('#numeroTarjeta', '0000000000000000');
  await page.selectOption('#tipoTarjeta', 'CREDITO');
  await page.fill('#vencimiento', '12/30');
  await page.getByRole('button', { name: 'CREAR CUENTA' }).click();
}

test.describe('CU-02 Registrar cuenta de cliente', () => {
  test('CP-02-01 Registro válido', async ({ page }, testInfo) => {
    const cedula = `${env.qaPrefix}01`;
    try {
      const { correo } = await completarPrimerPaso(page, cedula);
      await completarSegundoPaso(page, env.qaPassword, env.qaPassword);

      await expect(page).toHaveURL(/login\.jsp$/);
      await page.fill('#usuario', cedula);
      await page.fill('#password', env.qaPassword);
      await Promise.all([
        page.waitForURL(/\/index\.jsp$/),
        page.getByRole('button', { name: 'ENTRAR' }).click(),
      ]);
      await expect(page.getByText('Usuario registrado')).toBeVisible();

      const registro = await sqlFila(
        `SELECT u.rol,
                (SELECT COUNT(*) FROM TarjetaUsuario t WHERE t.id_usuario=u.id_usuario) tarjetas,
                (SELECT COUNT(*) FROM UsuarioTelefono ut WHERE ut.id_usuario=u.id_usuario) telefonos,
                (SELECT COUNT(*) FROM UsuarioEmail e
                  WHERE e.id_usuario=u.id_usuario AND LOWER(e.email)='${correo}') correos
         FROM Usuario u WHERE u.ced_usuario='${cedula}'`,
      );

      expect(registro, 'El usuario QA debe existir en Oracle').not.toBeNull();
      expect(String(registro!.rol)).toBe('1');
      expect(Number(registro!.tarjetas)).toBe(1);
      expect(Number(registro!.telefonos)).toBe(1);
      expect(Number(registro!.correos), 'El correo personal debe quedar registrado').toBe(1);

      await adjuntarOracle(testInfo, 'oracle-registro', {
        cedula,
        rol: Number(registro!.rol),
        correos: Number(registro!.correos),
        tarjetas: Number(registro!.tarjetas),
        telefonos: Number(registro!.telefonos),
      });
    } finally {
      await eliminarClienteQa(cedula);
    }
  });

  test('CP-02-02 Contraseñas diferentes', async ({ page }) => {
    const cedula = `${env.qaPrefix}02`;
    try {
      await completarPrimerPaso(page, cedula);
      await completarSegundoPaso(page, 'ClaveUno2026!', 'ClaveDos2026!');

      await expect(
        page.getByText('Ingresa y confirma la misma contraseña.'),
      ).toBeVisible();
      const usuario = await sqlFila(
        `SELECT id_usuario FROM Usuario WHERE ced_usuario='${cedula}'`,
      );
      expect(usuario, 'No debe crearse la cuenta con contraseñas distintas').toBeNull();
    } finally {
      await eliminarClienteQa(cedula);
    }
  });

  test('CP-02-03 Cédula duplicada', async ({ page }) => {
    await completarPrimerPaso(page, env.clientA);
    await completarSegundoPaso(page, env.qaPassword, env.qaPassword);

    await expect(
      page.getByText('Ya existe una cuenta con esa cédula o correo.'),
    ).toBeVisible();

    const usuarios = await sqlFila(
      `SELECT COUNT(*) total FROM Usuario WHERE ced_usuario='${env.clientA}'`,
    );
    expect(Number(usuarios!.total)).toBe(1);
  });
});
