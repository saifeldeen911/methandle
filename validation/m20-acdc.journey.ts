import type { Page } from 'playwright';

/**
 * Validation-only journey for the pinned ACDC notes application.
 * The external server uses an in-memory store and is started empty.
 */
export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('heading', { name: 'Notes', exact: true }).waitFor();

  await page.getByRole('button', { name: /new note/i }).click();
  const dialog = page.getByRole('dialog', { name: /new note/i });
  await dialog.getByLabel(/^title$/i).fill('M20 external note');
  await dialog.getByLabel(/^body$/i).fill('External precision validation note');
  await dialog.getByRole('button', { name: /add note/i }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.getByRole('listitem').filter({ hasText: 'M20 external note' }).waitFor();
}
