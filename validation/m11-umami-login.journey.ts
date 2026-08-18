import type { Page } from '@playwright/test';

export const journeyName = 'umami-login';

export async function journey(page: Page): Promise<void> {
  await page.goto('/login');
  await page.locator('[data-test="input-username"] input').fill(process.env.UMAMI_USER ?? 'admin');
  await page.locator('[data-test="input-password"] input').fill(process.env.UMAMI_PASSWORD ?? 'umami');
  await page.locator('[data-test="button-submit"]').click();
  await page.waitForURL(/\/websites$/);
  await page.getByRole('heading', { name: 'Websites' }).waitFor();
  await page.getByRole('button', { name: 'Boards' }).click();
  await page.waitForURL(/\/boards$/);
  await page.getByRole('heading', { name: 'Boards' }).waitFor();
}
