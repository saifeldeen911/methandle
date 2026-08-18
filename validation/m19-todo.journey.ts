import type { Page } from 'playwright';

/**
 * Validation-only journey for the pinned Todo PWA.
 * The password is supplied by the disposable validation server environment.
 */
export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByPlaceholder('Password').fill('methandle-m19');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('heading', { name: 'Tasks', exact: true }).waitFor();

  await page.getByPlaceholder('Add a new task...').fill('M19 external task');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByText('M19 external task', { exact: true }).waitFor();
}
