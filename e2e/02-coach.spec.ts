import { expect, test } from '@playwright/test';
import { MOCK, mockAi } from './helpers';

test.describe.configure({ mode: 'serial' });

// Berjalan SEBELUM latihan dimulai: sesi hari ini masih utuh sehingga bisa dibuat ulang.
test('Coach mengusulkan perubahan, baru diterapkan setelah dikonfirmasi', async ({ page, context }) => {
  const counters = await mockAi(context);
  await page.goto('/coach');
  await expect(page.getByText('Ceritain kondisimu')).toBeVisible();

  await page.getByRole('button', { name: 'Bahu kanan gw sakit pas press' }).click();
  await expect(page.getByText(MOCK.chatReply)).toBeVisible();
  expect(counters.chat).toBe(1);

  // Usulan tampil, TAPI belum ada yang berubah sebelum "Terapkan".
  await expect(page.getByText(/Usulan perubahan program/)).toBeVisible();
  await expect(page.getByText('Dumbbell Lateral Raise')).toBeVisible();

  await page.getByRole('button', { name: 'Terapkan' }).click();
  await expect(page.getByText('Sesi hari ini sudah gw susun ulang')).toBeVisible();
  await expect(page.getByText('✓ Diterapkan')).toBeVisible();
});

test('sesi hari ini benar-benar memakai pengganti, bukan gerakan pemicu nyeri', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-workout').click();
  await expect(page.getByRole('heading', { name: 'Dumbbell Lateral Raise' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'One-Arm Shoulder Press' })).toHaveCount(0);
});

test('"Tidak" menolak usulan tanpa mengubah program', async ({ page, context }) => {
  await mockAi(context);
  await page.goto('/coach');
  await page.getByRole('button', { name: 'Bahu kanan gw sakit pas press' }).click();
  await expect(page.getByText(/Usulan perubahan program/)).toBeVisible();
  await page.getByRole('button', { name: 'Tidak' }).click();
  await expect(page.getByText(/Usulan perubahan program/)).toHaveCount(0);
  await expect(page.getByText('✓ Diterapkan')).toHaveCount(0);
});
