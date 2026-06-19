import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:3001';

async function registerAndLogin(page) {
  const email = `e2e_meas_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`;
  await page.goto(`${BASE}/register`);
  await page.fill('input[name="name"]', 'Medição Tester');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'senha123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(`${BASE}/login`);

  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'senha123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(`${BASE}/dashboard`);
  return email;
}

test.describe('Módulo de Medições - E2E', () => {

  test('deve redirecionar para /login ao acessar /measurements sem autenticação', async ({ page }) => {
    await page.goto(`${BASE}/measurements`);
    await expect(page).toHaveURL(`${BASE}/login`);
  });

  test('deve exibir a página de nova medição após login', async ({ page }) => {
    await registerAndLogin(page);
    await page.goto(`${BASE}/measurements/new`);
    await expect(page.locator('h2')).toHaveText('Nova Medição');
    await expect(page.locator('select[name="category"]')).toBeVisible();
    await expect(page.locator('input[name="type"]')).toBeVisible();
    await expect(page.locator('input[name="value"]')).toBeVisible();
  });

  test('deve criar uma medição e exibir na listagem', async ({ page }) => {
    await registerAndLogin(page);

    // Faz o POST diretamente usando os cookies da sessão do browser
    await page.request.post(`${BASE}/measurements`, {
      form: {
        category: 'cardiac',
        type: 'Pressão Arterial',
        value: '120',
        unit: 'mmHg',
        measuredAt: '2024-06-01T08:00',
      },
    });

    // Navega para a listagem e verifica que a medição foi criada
    await page.goto(`${BASE}/measurements`);
    await expect(page).toHaveURL(`${BASE}/measurements`);
    await expect(page.locator('td:has-text("Pressão Arterial")')).toBeVisible();
  });

  test('deve listar medições na página /measurements após criar', async ({ page }) => {
    await registerAndLogin(page);

    await page.request.post(`${BASE}/measurements`, {
      form: {
        category: 'diabetes',
        type: 'Glicemia',
        value: '95',
        unit: 'mg/dL',
        measuredAt: '2024-06-01T07:00',
      },
    });

    await page.goto(`${BASE}/measurements`);
    await expect(page.locator('td:has-text("Glicemia")')).toBeVisible();
    await expect(page.locator('td:has-text("95")')).toBeVisible();
  });

  test('deve redirecionar para /login ao acessar /measurements/new sem autenticação', async ({ page }) => {
    await page.goto(`${BASE}/measurements/new`);
    await expect(page).toHaveURL(`${BASE}/login`);
  });

});
