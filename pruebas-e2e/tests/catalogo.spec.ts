import { test, expect } from '@playwright/test';

test.describe('CU-01 Consultar catálogo', () => {
  test('CP-01-01 Buscar película existente', async ({ page }) => {
    await page.goto('catalogo.jsp');
    await page.fill('input[name="buscar"]', 'Terminator 2');
    await page.getByRole('button', { name: 'BUSCAR' }).click();

    const tarjetas = page.locator('article.release-card');
    await expect(tarjetas).toHaveCount(1);
    await expect(tarjetas.first()).toContainText('Terminator 2: El Juicio Final');
    await expect(tarjetas.first()).toContainText('1991');
    await expect(tarjetas.first()).toContainText('$');

    await tarjetas.first().getByRole('link', { name: /ALQUILAR PELÍCULA/i }).click();
    await expect(page.locator('h1')).toContainText('Terminator 2: El Juicio Final');
    await expect(page.getByText(/Copias disponibles:/)).toBeVisible();
  });

  test('CP-01-02 Búsqueda sin coincidencias', async ({ page }) => {
    await page.goto('catalogo.jsp');
    await page.fill('input[name="buscar"]', 'El padrino');
    await page.getByRole('button', { name: 'BUSCAR' }).click();

    await expect(page.locator('article.release-card')).toHaveCount(0);
    await expect(page.getByText(/No se encontraron películas/)).toBeVisible();

    await page.getByRole('link', { name: 'Limpiar' }).click();
    await expect(page.locator('article.release-card').first()).toBeVisible();
    await expect(page.getByText(/No se encontraron películas/)).toHaveCount(0);
  });

  test('CP-01-03 Película inexistente', async ({ page }) => {
    await page.goto('pelicula-detalle.jsp?id=-1');

    await expect(page.getByText('No se encontró la película solicitada.')).toBeVisible();
    await expect(page.getByRole('button', { name: /AGREGAR AL CARRITO/i })).toHaveCount(0);
    await expect(page.locator('form[action="cliente-carrito.jsp"]')).toHaveCount(0);
  });
});
