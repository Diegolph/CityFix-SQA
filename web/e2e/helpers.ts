import { expect, request, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../playwright.config';

// Cuentas del seed (backend/prisma/seed.ts).
export const ADMIN = { email: 'admin@cityfix.local', password: 'Admin1234!', name: 'Admin' };
export const OPERATOR = { email: 'operador@cityfix.local', password: 'Operador1234!', name: 'Operador' };

let n = 0;
/** Sufijo único por test para no chocar con datos de otros tests. */
export const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export async function login(page: Page, who: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Correo').fill(who.email);
  await page.getByLabel('Contraseña').fill(who.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Cliente de API autenticado, para preparar datos sin pasar por la UI. */
export async function apiAs(who: { email: string; password: string }) {
  const ctx = await request.newContext({ baseURL: `${API_URL}/` });
  const res = await ctx.post('auth/login', { data: who });
  expect(res.ok()).toBeTruthy();
  const { accessToken, user } = await res.json();
  const auth = { Authorization: `Bearer ${accessToken}` };
  return { ctx, user, auth };
}

export async function createCitizen(tag = uid()) {
  const ctx = await request.newContext({ baseURL: `${API_URL}/` });
  const who = { name: `Ciudadana ${tag}`, email: `c-${tag}@e2e.local`, password: 'Password123' };
  const res = await ctx.post('auth/register', { data: who });
  expect(res.status()).toBe(201);
  return { ...who, id: (await res.json()).user.id as string };
}

export async function createReport(api: APIRequestContext, auth: Record<string, string>, title: string, categoryId?: string) {
  const cats = await (await api.get('categories', { headers: auth })).json();
  const res = await api.post('reports', {
    headers: auth,
    multipart: { title, description: 'Reporte creado por la prueba E2E', categoryId: categoryId ?? cats[0].id, latitude: '17.0607', longitude: '-96.7253' },
  });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: string; title: string };
}

/** Solo los ciudadanos pueden crear reportes: este es uno recién registrado, listo para usar su sesión. */
export async function citizenApi() {
  return apiAs(await createCitizen());
}

/** PNG 1x1 válido. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
