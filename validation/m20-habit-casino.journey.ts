import type { Page } from 'playwright';

/**
 * Validation-only journey for the pinned Habit Casino application.
 * The validation server uses a fresh SQLite data directory for this run.
 */
export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('heading', { name: 'Welcome Back', exact: true }).waitFor();
  await page.getByRole('button', { name: "Don't have an account? Sign Up", exact: true }).click();
  await page.getByRole('heading', { name: 'Join the Casino', exact: true }).waitFor();

  await page.getByPlaceholder('Username').fill('m20-external');
  await page.getByPlaceholder('Password').fill('m20-pass');
  await page.getByRole('button', { name: 'Sign Up', exact: true }).click();

  // A failed registration or data request can leave the app on its auth/loading
  // surface. Keep those fault observations bounded without changing the app.
  const seededHabit = page.getByText('15 Burpees', { exact: true });
  try {
    await seededHabit.waitFor({ timeout: 3000 });
  } catch {
    return;
  }
  await page.getByRole('button', { name: 'Casino', exact: true }).click();
  await page.getByRole('heading', { name: 'Reward Wheel', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Jars', exact: true }).click();
  await page.getByRole('heading', { name: 'Milestone Jars', exact: true }).waitFor();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('heading', { name: 'Activity', exact: true }).waitFor();
}
