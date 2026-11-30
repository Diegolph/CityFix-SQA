import { expect, test } from '@playwright/test';
import { ADMIN, OPERATOR, apiAs, citizenApi, createCitizen, createReport, login, logout, uid } from './helpers';

test('login: credenciales malas y sesión que sobrevive a recargar', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo').fill(ADMIN.email);
  await page.getByLabel('Contraseña').fill('incorrecta');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos.');

  await login(page, ADMIN);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('admin asigna al operador; el operador solo gestiona lo suyo', async ({ page }) => {
  const tag = uid();
  const citizen = await createCitizen(tag);
  const { ctx, auth } = await apiAs(citizen);
  const mine = await createReport(ctx, auth, `Asignado ${tag}`);
  const other = await createReport(ctx, auth, `Sin asignar ${tag}`);

  // Admin asigna
  await login(page, ADMIN);
  await page.goto(`/reports/${mine.id}`);
  await page.getByLabel('Responsable').selectOption({ label: 'Operador (Operador)' });
  await expect(page.getByText('Asignado a Operador')).toBeVisible();
  await logout(page);

  // Operador: lo ve en "Asignados a mí" y puede resolverlo
  await login(page, OPERATOR);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: mine.title }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Usuarios' })).toHaveCount(0);
  await page.getByRole('link', { name: mine.title }).first().click();
  await page.getByLabel('Cambiar estado').selectOption('RESOLVED');
  await expect(page.getByText('Asignado → Resuelto')).toBeVisible();

  // ...pero no uno que no es suyo
  await page.goto(`/reports/${other.id}`);
  await expect(page.getByLabel('Cambiar estado')).toBeDisabled();
  await expect(page.getByText('Solo puedes cambiar el estado de reportes asignados a ti.')).toBeVisible();

  // ...ni secciones de admin
  await page.goto('/categories');
  await expect(page).toHaveURL(/\/$/);
});

test('bajar a ciudadano avisa cuántos reportes pierde y queda en el historial', async ({ page }) => {
  const tag = uid();
  const helper = await createCitizen(tag);
  const admin = await apiAs(ADMIN);
  expect((await admin.ctx.patch(`users/${helper.id}/role`, { headers: admin.auth, data: { role: 'OPERATOR' } })).ok()).toBeTruthy();
  const author = await citizenApi();
  const r = await createReport(author.ctx, author.auth, `Para bajar ${tag}`);
  expect((await admin.ctx.patch(`reports/${r.id}/assignee`, { headers: admin.auth, data: { assigneeId: helper.id } })).ok()).toBeTruthy();

  await login(page, ADMIN);
  await page.goto('/users');
  await page.getByLabel('Buscar usuario').fill(tag);
  const dialog = page.waitForEvent('dialog');
  await page.getByLabel(`Rol de ${helper.name}`).selectOption('CITIZEN');
  const d = await dialog;
  expect(d.message()).toContain('Tiene 1 reporte asignado: quedará sin asignar');
  await d.accept();
  await expect(page.getByLabel(`Rol de ${helper.name}`)).toHaveValue('CITIZEN');

  await page.goto(`/reports/${r.id}`);
  await expect(page.getByLabel('Responsable')).toHaveValue('');
  await expect(page.getByText(`Se quitó a ${helper.name} (dejó de ser operador)`)).toBeVisible();
});

test('categorías: crear, renombrar y no poder borrar una con reportes', async ({ page }) => {
  const name = `Parques ${uid()}`;
  // Categoría con un reporte, preparada por API, para comprobar que no se deja borrar.
  const admin = await apiAs(ADMIN);
  const used = `Usada ${uid()}`;
  const cat = await (await admin.ctx.post('categories', { headers: admin.auth, data: { name: used } })).json();
  const author = await citizenApi();
  await createReport(author.ctx, author.auth, `Reporte en ${used}`, cat.id);

  await login(page, ADMIN);
  await page.goto('/categories');
  await page.getByLabel('Nueva categoría').fill(name);
  await page.getByRole('button', { name: 'Agregar' }).click();
  const row = page.getByRole('listitem').filter({ hasText: name });
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: 'Editar' }).click();
  await page.getByLabel('Nombre de la categoría').fill(`${name} y jardines`);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText(`${name} y jardines`)).toBeVisible();

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('listitem').filter({ hasText: used }).getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('La categoría tiene reportes asociados')).toBeVisible();
});

// Leaflet de verdad: lo que los tests unitarios no pueden cubrir.
test('el mapa operativo pinta marcadores y abre el globo del reporte', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // el test crea su propio punto (como ciudadano): no depende de lo que dejaron otros
  await login(page, await createCitizen());
  await page.goto('/mis-reportes/nuevo');
  await page.getByLabel(/^Título/).fill(`Punto en mapa ${uid()}`);
  await page.getByLabel(/^Categoría/).selectOption({ label: 'Bache' });
  await page.getByLabel(/^Descripción/).fill('Reporte con ubicación para probar el mapa.');
  await page.getByLabel(/^Latitud/).fill('17.0607');
  await page.getByLabel(/^Longitud/).fill('-96.7253');
  await page.getByRole('button', { name: 'Enviar reporte' }).click();
  await expect(page).toHaveURL(/mis-reportes\/[0-9a-f-]{36}/);
  await logout(page);
  await login(page, ADMIN);
  await page.goto('/mapa');
  await expect(page.getByRole('region', { name: 'Mapa de reportes' })).toBeVisible();
  await page.locator('.map-list button:not([disabled])').first().click();
  await expect(page.locator('.map-popup')).toBeVisible();
  await page.getByLabel('Mapa de calor').check();
  await expect(page.locator('canvas.leaflet-heatmap-layer')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mapa: leyenda, límites municipales recordados y filtro por municipio', async ({ page }) => {
  const author = await citizenApi();
  await createReport(author.ctx, author.auth, `En el centro ${uid()}`);
  await login(page, ADMIN);
  await page.goto('/mapa');

  const legend = page.getByRole('group', { name: 'Leyenda del mapa' });
  await expect(legend).toContainText('Asignado');
  await legend.getByRole('button', { name: 'Símbolos' }).click();
  await expect(legend).toContainText('reportes cercanos agrupados');

  await expect(page.locator('.map-boundary')).toHaveCount(0);
  await page.getByLabel('Límites municipales').check();
  await expect(page.locator('.map-boundary')).toHaveCount(15);
  await expect(page.locator('.map-boundary-label span').filter({ hasText: 'Santa Lucía del Camino' })).toBeVisible();
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
  await page.reload();
  await expect(page.getByLabel('Límites municipales')).toBeChecked();
  await page.getByLabel('Límites municipales').uncheck();
  await expect(page.locator('.map-boundary')).toHaveCount(0);

  await page.getByRole('region', { name: 'Sin resolver por municipio' }).getByRole('button', { name: /Oaxaca de Juárez/ }).click();
  await expect(page).toHaveURL(/municipio=Oaxaca/);
  await expect(page.getByLabel('Municipio', { exact: true })).toHaveValue('Oaxaca de Juárez');
  await expect(page.locator('.map-boundary-selected')).toHaveCount(1);
});
