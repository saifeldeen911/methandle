import type { Page } from 'playwright';

/**
 * Validation-only journey for the pinned Inventra dashboard application.
 */
export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('heading', { name: 'Dashboard Overview', exact: true }).waitFor();
}
