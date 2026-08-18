import { test } from '@playwright/test';
import { journey } from './checkout.journey';

test('clean checkout journey passes', async ({ page }) => {
  await journey(page);
});
