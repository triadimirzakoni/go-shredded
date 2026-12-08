import { expect, test } from '@playwright/test';
import { pickTrainingDaysIncludingToday } from './helpers';

test.describe.configure({ mode: 'serial' });

test('user baru tanpa profil diarahkan ke onboarding', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/onboarding/);
});

test('pratinjau split mengikuti hari latihan yang dipilih', async ({ page }) => {
  await page.goto('/onboarding');
  const split = page.getByTestId('onboarding-split');
  await expect(split).toContainText('3 hari'); // bawaan Sen, Rab, Jum
  await page.getByTestId('day-5').click(); // lepas Jumat -> 2 hari
  await expect(split).toContainText('Full Body → Full Body');
  await page.getByTestId('day-5').click();
  await expect(split).toContainText('Push → Pull → Legs');
  await page.getByTestId('day-2').click();
  await expect(split).toContainText('Upper Body → Lower Body → Upper Body → Lower Body');
  await page.getByTestId('day-4').click();
  await page.getByTestId('day-6').click();
  await expect(split).toContainText('Push → Pull → Legs → Push → Pull → Legs');
  await page.getByTestId('day-0').click(); // hari ke-7 ditolak: harus ada hari istirahat
  await expect(page.getByTestId('day-0')).toHaveAttribute('aria-pressed', 'false');

  // Fokus atas: tidak ada hari kaki sama sekali
  await page.getByTestId('day-6').click(); await page.getByTestId('day-4').click(); await page.getByTestId('day-2').click(); // kembali 3 hari
  await page.getByTestId('style-upper_focus').click();
  await expect(split).toContainText('Push → Pull → Upper Body');
  await expect(split).not.toContainText('Legs');
  await page.getByTestId('style-standard').click();
  await expect(split).toContainText('Push → Pull → Legs');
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
  await pickTrainingDaysIncludingToday(page, 4);
  await page.getByTestId('minutes-60').click();
  await page.getByTestId('dumbbell-12.5').click(); // tambahkan 12.5kg ke pilihan bawaan
  await expect(page.getByTestId('dumbbell-12.5')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('onboarding-submit').click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Ready to crush it?' })).toBeVisible();
  await expect(page.getByText('Sesi pertamamu.')).toBeVisible(); // kartu recovery, belum ada riwayat
  await expect(page.getByTestId('start-workout')).toBeVisible();
  await expect(page.getByTestId('week-strip')).toBeVisible();
});
