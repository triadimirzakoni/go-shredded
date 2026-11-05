import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test('user baru tanpa profil diarahkan ke onboarding', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/onboarding/);
});

test('pratinjau split mengikuti hari latihan per minggu', async ({ page }) => {
  await page.goto('/onboarding');
  const split = page.getByTestId('onboarding-split');
  await page.getByTestId('days-2').click();
  await expect(split).toContainText('Full Body → Full Body');
  await page.getByTestId('days-3').click();
  await expect(split).toContainText('Push → Pull → Legs');
  await page.getByTestId('days-4').click();
  await expect(split).toContainText('Upper Body → Lower Body → Upper Body → Lower Body');
  await page.getByTestId('days-6').click();
  await expect(split).toContainText('Push → Pull → Legs → Push → Pull → Legs');
});

test('menolak submit tanpa dumbbell', async ({ page }) => {
  await page.goto('/onboarding');
  for (const w of [5, 10, 15, 20]) await page.getByTestId(`dumbbell-${w}`).click(); // lepas semua pilihan bawaan
  await page.getByTestId('onboarding-submit').click();
  await expect(page.getByText('Pilih minimal satu dumbbell.')).toBeVisible();
  await expect(page).toHaveURL(/\/onboarding/);
});

test('simpan profil lalu masuk ke lobby dengan sesi pertama', async ({ page }) => {
  await page.goto('/onboarding');
  await page.getByTestId('exp-intermediate').click();
  await page.getByTestId('goal-build_muscle').click();
  await page.getByTestId('days-4').click();
  await page.getByTestId('minutes-60').click();
  await page.getByTestId('dumbbell-12.5').click(); // tambahkan 12.5kg ke pilihan bawaan
  await expect(page.getByTestId('dumbbell-12.5')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('onboarding-submit').click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Ready to crush it?' })).toBeVisible();
  await expect(page.getByText('Sesi pertamamu.')).toBeVisible(); // kartu recovery, belum ada riwayat
  await expect(page.getByTestId('start-workout')).toBeVisible();
});
