import { expect, test } from '@playwright/test';
import { completeAllSets, dismissRestTimer } from './helpers';

test.describe.configure({ mode: 'serial' });

test('readiness tidur kurang memotong set hari ini', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('readiness-toggle').click(); // terlipat secara bawaan
  await page.locator('input[type=range]').first().fill('5'); // slider pertama = jam tidur
  await page.getByTestId('readiness-submit').click();
  await expect(page.getByTestId('readiness-result')).toContainText('target set dipotong 1 per latihan');
});

test('1-tap isi otomatis, RIR tanpa default palsu, timer hanya saat set selesai', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-workout').click();

  const check = page.getByRole('button', { name: 'Selesaikan set' }).first();
  await check.click();

  // Set terisi dari target (bukan kosong) dan RIR BELUM dipilih.
  await expect(page.getByTestId('input-actualWeight-1').first()).not.toHaveValue('');
  await expect(page.getByTestId('input-actualReps-1').first()).not.toHaveValue('');
  await expect(page.getByText('Sisa tenaga').first()).toBeVisible();
  await expect(page.getByTestId('rest-timer')).toBeVisible();

  // RIR 2 pada compound -> timer smart rest ~105 dtk.
  await dismissRestTimer(page);
  await page.getByTestId('rir-2').first().click();
  await expect(page.getByTestId('rest-timer')).toContainText(/01:(4\d|5\d|0\d)/);

  // Uncheck: timer tidak boleh menyala (bug versi lama).
  await dismissRestTimer(page);
  await page.getByRole('button', { name: 'Batalkan set' }).first().click();
  await expect(page.getByTestId('rest-timer')).toHaveCount(0);
});

test('autosave menyimpan set dan sesi dimuat ulang dengan set tetap selesai', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-workout').click();

  const saved = page.waitForResponse((r) => r.url().includes('/rest/v1/set_records') && ['POST', 'PATCH'].includes(r.request().method()) && r.ok());
  await page.getByRole('button', { name: 'Selesaikan set' }).first().click();
  await saved; // autosave 1,5 dtk setelah perubahan terakhir

  await page.reload();
  await page.getByTestId('start-workout').click();
  await expect(page.getByRole('button', { name: 'Batalkan set' }).first()).toBeVisible();
});

test('menyelesaikan seluruh latihan menampilkan layar selesai', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start-workout').click();
  const clicks = await completeAllSets(page);
  expect(clicks).toBeGreaterThan(0);
  await dismissRestTimer(page);

  await page.getByTestId('finish-workout').click();
  await expect(page.getByRole('heading', { name: 'Session Complete!' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'See Coach Report' })).toBeVisible();
});

test('sesi yang sudah selesai tidak bisa dibuat ulang di hari yang sama', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Session Complete!' })).toBeVisible();
});
