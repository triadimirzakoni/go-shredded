import { expect, test as setup } from '@playwright/test';
import { STATE_FILE, readUser } from './env';

setup('login lewat UI dan simpan sesi', async ({ page }) => {
  const user = readUser();
  await page.goto('/login');
  await page.getByTestId('login-email').fill(user.email);
  await page.getByTestId('login-password').fill(user.password);
  await page.getByTestId('login-submit').click();
  // User baru belum punya profil -> diarahkan ke onboarding.
  await expect(page).toHaveURL(/\/onboarding/);
  await page.context().storageState({ path: STATE_FILE });
});
