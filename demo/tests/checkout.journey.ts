import { expect, type Page } from '@playwright/test';

export const journeyName = 'checkout';

export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  await expect(page.getByTestId('profile')).toContainText('Alex Morgan');
  await expect(page.getByTestId('address')).toContainText('14 Cedar Street');
  await expect(page.getByTestId('recommendations')).toContainText('Leather Passport Case');
  await expect(page.getByTestId('cart')).toContainText('Canvas Weekender');

  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('status')).toHaveText('Order placed successfully.');
}
