import { test, expect } from '@playwright/test';

const username = process.env.SMOKE_TEST_USERNAME;
const password = process.env.SMOKE_TEST_PASSWORD;
const baseURL =
  process.env.SMOKE_BASE_URL ||
  'https://vladragonborn.github.io/Master_Forge_minor/';

test.beforeAll(() => {
  if (!username || !password) {
    throw new Error(
      'Не заданы SMOKE_TEST_USERNAME и SMOKE_TEST_PASSWORD. ' +
        'Добавьте их в GitHub Actions Secrets или в окружение локального запуска.'
    );
  }
});

test('основной сценарий: вход, генерация, сохранение, F5', async ({ page }) => {
  await page.goto(baseURL, { waitUntil: 'networkidle' });

  await page.getByLabel('Логин').fill(username);
  await page.getByLabel('Пароль').fill(password);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('tab', { name: /Коллекция/ })).toBeVisible({
    timeout: 20_000,
  });

  await page.getByRole('button', { name: 'Сгенерировать', exact: true }).click();
  const resultTitle = page.locator('article h2').first();
  await expect(resultTitle).toBeVisible({ timeout: 15_000 });
  const title = (await resultTitle.innerText()).trim();

  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Сохранено', exact: true })).toBeVisible({
    timeout: 20_000,
  });

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('tab', { name: /Коллекция/ })).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole('tab', { name: /Коллекция/ }).click();

  const savedHeading = page.getByRole('heading', { level: 3, name: title }).first();
  await expect(savedHeading).toBeVisible({ timeout: 15_000 });

  // Убираем созданную карточку, чтобы не засорять демо-аккаунт.
  const card = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { level: 3, name: title }) })
    .first();
  await card.getByRole('button', { name: /Удалить/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(page.getByRole('heading', { level: 3, name: title })).toHaveCount(0, {
    timeout: 15_000,
  });
});
