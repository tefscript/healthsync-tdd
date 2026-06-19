import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:3001';

// Usuário único para não conflitar com testes de measurement
const USER = {
  name: 'Teste E2E User',
  email: `e2e_user_${Date.now()}@test.com`,
  password: 'senha123',
};

test.describe('Módulo de Usuário - E2E', () => {

  test('deve exibir a página de registro', async ({ page }) => {
    await page.goto(`${BASE}/register`);
    await expect(page.locator('h2')).toHaveText('Criar Conta');
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('deve registrar um novo usuário e redirecionar para /login', async ({ page }) => {
    await page.goto(`${BASE}/register`);
    await page.fill('input[name="name"]', USER.name);
    await page.fill('input[name="email"]', USER.email);
    await page.fill('input[name="password"]', USER.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(`${BASE}/login`);
    await expect(page.locator('h2')).toHaveText('Entrar');
  });

  test('deve fazer login com credenciais válidas e redirecionar para /dashboard', async ({ page }) => {
    // Registra usuário com email diferente para este teste
    const loginEmail = `e2e_login_${Date.now()}@test.com`;
    await page.goto(`${BASE}/register`);
    await page.fill('input[name="name"]', 'Login Tester');
    await page.fill('input[name="email"]', loginEmail);
    await page.fill('input[name="password"]', 'senha123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(`${BASE}/login`);

    await page.fill('input[name="email"]', loginEmail);
    await page.fill('input[name="password"]', 'senha123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(`${BASE}/dashboard`);
  });

  test('deve redirecionar para /login ao tentar acessar /profile sem autenticação', async ({ page }) => {
    await page.goto(`${BASE}/profile`);
    await expect(page).toHaveURL(`${BASE}/login`);
  });

  test('deve fazer logout e redirecionar para a página inicial', async ({ page }) => {
    const logoutEmail = `e2e_logout_${Date.now()}@test.com`;
    await page.goto(`${BASE}/register`);
    await page.fill('input[name="name"]', 'Logout Tester');
    await page.fill('input[name="email"]', logoutEmail);
    await page.fill('input[name="password"]', 'senha123');
    await page.click('button[type="submit"]');

    await page.fill('input[name="email"]', logoutEmail);
    await page.fill('input[name="password"]', 'senha123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(`${BASE}/dashboard`);

    await page.click('form[action="/logout"] button[type="submit"]');
    await expect(page).toHaveURL(BASE + '/');
  });

});
