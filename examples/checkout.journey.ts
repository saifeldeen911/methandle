import type { Page } from 'playwright';

export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Place order' }).click();
}
