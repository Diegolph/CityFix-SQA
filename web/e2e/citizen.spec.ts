import { expect, test } from '@playwright/test';
import { ADMIN, PNG, login, logout, uid } from './helpers';

test('un ciudadano se registra, reporta con foto y ve cuando el municipio lo atiende', async ({ page }) => {
  const tag = uid();
  const title = `Bache E2E ${tag}`;

  // Registro → cae en "Mis reportes" vacío
  await page.goto('/registro');
  await page.getByLabel(/^Nombre/).fill(`Vecina ${tag}`);
  await page.getByLabel(/^Correo/).fill(`vecina-${tag}@e2e.local`);
  await page.getByLabel(/^Contraseña/).fill('Password123');
  await page.getByLabel(/^Confirmar/).fill('Password123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL(/\/mis-reportes$/);
  await expect(page.getByText('Todavía no has hecho ningún reporte.')).toBeVisible();

  // Nuevo reporte con validación, ubicación y foto
  await page.getByRole('link', { name: 'Nuevo reporte' }).first().click();
  await page.getByRole('button', { name: 'Enviar reporte' }).click();
  await expect(page.getByText('Elige una categoría.')).toBeVisible();

  await page.getByLabel(/^Título/).fill(title);
  await page.getByLabel(/^Categoría/).selectOption({ label: 'Bache' });
  await page.getByLabel(/^Descripción/).fill('Bache profundo frente al Zócalo, ya hubo un accidente.');
  await page.getByLabel(/^Latitud/).fill('17.0607');
  await page.getByLabel(/^Longitud/).fill('-96.7253');
  await page.getByLabel(/^Foto/).setInputFiles({ name: 'bache.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText('Vista previa de la foto')).toBeVisible();
  await page.getByRole('button', { name: 'Enviar reporte' }).click();

  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('Pendiente', { exact: true })).toBeVisible();
  await expect(page.getByAltText(`Foto del reporte ${title}`)).toBeVisible();
  const reportUrl = page.url();

  // El panel no es para ciudadanos
  await page.goto('/users');
  await expect(page).toHaveURL(/\/mis-reportes$/);
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await logout(page);

  // El admin lo ve en el panel y lo pone en proceso con un comentario
  await login(page, ADMIN);
  await page.goto('/reports');
  await page.getByLabel('Buscar').fill(tag);
  await page.getByRole('link', { name: title }).click();
  await page.getByLabel('Cambiar estado').selectOption('IN_PROGRESS');
  await expect(page.getByText('Pendiente → En proceso')).toBeVisible();
  await page.getByLabel('Nuevo comentario').fill('Ya va una cuadrilla en camino.');
  await page.getByRole('button', { name: 'Comentar' }).click();
  await expect(page.getByText('Ya va una cuadrilla en camino.')).toBeVisible();
  await logout(page);

  // La ciudadana ve el avance
  await login(page, { email: `vecina-${tag}@e2e.local`, password: 'Password123' });
  await page.goto(reportUrl);
  await expect(page.getByText('En proceso', { exact: true })).toBeVisible();
  await expect(page.getByText('Pendiente → En proceso')).toBeVisible();
  await expect(page.getByText('Ya va una cuadrilla en camino.')).toBeVisible();
});

test('registro con correo repetido muestra el error', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel(/^Nombre/).fill('Repetido');
  await page.getByLabel(/^Correo/).fill(ADMIN.email);
  await page.getByLabel(/^Contraseña/).fill('Password123');
  await page.getByLabel(/^Confirmar/).fill('Password123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('alert')).toHaveText('Ese correo ya está registrado.');
});
