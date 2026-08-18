import type { Page } from 'playwright';

/**
 * Validation-only journey for the pinned NEU transcript application.
 * The application server resets its in-memory data when it starts.
 */
export async function journey(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByLabel('Enter credentials').fill('password');

  await page.getByLabel("Enter new student's name:").fill('Hank');
  await page.getByRole('button', { name: 'Create new student transcript' }).click();
  await page.getByText("Record created for student 'Hank' with ID 1").waitFor();

  await page.getByRole('button', { name: 'Add Grade', exact: true }).click();
  await page.getByLabel('Student ID:').fill('1');
  await page.getByLabel('Course name:').fill('CS4530');
  await page.getByLabel('Course grade:').fill('87');
  await page.getByRole('button', { name: 'Add grade', exact: true }).click();
  await page.getByText('Added grade of 87 in CS4530 successfully').waitFor();

  await page.getByRole('button', { name: 'View Transcript', exact: true }).click();
  await page.getByLabel('Enter student id to view:').fill('1');
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByText('Transcript for student Hank (id 1)').waitFor();
}
