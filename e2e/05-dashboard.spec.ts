import { expect, test } from '@playwright/test';

test('dashboard menampilkan data dari sesi yang baru selesai', async ({ page }) => {
  await page.goto('/progress');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  // Ulasan mingguan: 1 sesi dari target 4 hari/minggu (sesuai onboarding).
  await expect(page.getByText('Ulasan Minggu Ini')).toBeVisible();
  await expect(page.getByText('1/4', { exact: true }).first()).toBeVisible();

  // e1RM: latihan ber-beban muncul sebagai pilihan; data belum cukup untuk prediksi.
  await expect(page.getByText('Kekuatan (e1RM) & Prediksi')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Dumbbell Floor Press' })).toBeVisible();
  await expect(page.getByText('Butuh minimal 4 sesi')).toBeVisible();

  // Radar volume per otot & ulasan mesocycle
  await expect(page.getByText('Volume per Otot (7 hari)')).toBeVisible();
  await expect(page.getByText('Dada').first()).toBeVisible();
  await expect(page.getByText('Ulasan Mesocycle')).toBeVisible();
});

test('tren tubuh dan foto menangani data yang belum cukup tanpa error', async ({ page }) => {
  await page.goto('/progress');
  await expect(page.getByText('Tren Tubuh')).toBeVisible();
  await expect(page.getByText('Belum ada foto')).toBeVisible();
  await expect(page.getByText('Gagal memuat dashboard.')).toHaveCount(0);
});
