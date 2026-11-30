import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ADMIN, citizenApi, createCitizen, createReport, login, logout, uid } from './helpers';

/** Falla con cualquier problema grave o crítico de accesibilidad (WCAG 2 A/AA). */
async function audit(page: Page, where: string) {
  await page.waitForLoadState('networkidle');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect.soft(serious, where).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`accesibilidad (${colorScheme})`, () => {
    test.use({ colorScheme });

    test('panel del municipio', async ({ page }) => {
      const author = await citizenApi();
      const report = await createReport(author.ctx, author.auth, `Accesible ${uid()}`);
      await page.goto('/login');
      await audit(page, 'login');
      await login(page, ADMIN);
      for (const path of ['/', '/mapa', '/reports', `/reports/${report.id}`, '/categories', '/users']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await audit(page, path);
      }
      await logout(page);
    });

    test('vista ciudadana', async ({ page }) => {
      const citizen = await createCitizen();
      await page.goto('/registro');
      await audit(page, '/registro');
      await login(page, citizen);
      for (const path of ['/mis-reportes', '/mis-reportes/mapa', '/mis-reportes/nuevo']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await audit(page, path);
      }
    });
  });
}
