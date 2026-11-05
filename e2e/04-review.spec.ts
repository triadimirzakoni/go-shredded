import { expect, test } from '@playwright/test';
import { admin, readUser } from './env';
import { MOCK, mockAi } from './helpers';

test.describe.configure({ mode: 'serial' });

test('rapor: skor dihitung engine, narasi dari AI (mock)', async ({ page, context }) => {
  const counters = await mockAi(context);
  await page.goto('/review');
  await expect(page.getByRole('heading', { name: 'Coach Report' })).toBeVisible();

  const score = Number(await page.getByTestId('report-score').innerText());
  expect(score).toBeGreaterThan(0);
  expect(score).toBeLessThanOrEqual(100);
  await expect(page.getByText(MOCK.verdict)).toBeVisible();
  await expect(page.getByText('Adherence')).toBeVisible();
  await expect(page.getByText(MOCK.highlights[0])).toBeVisible();
  expect(counters.report).toBe(1);
});

test('rapor tersimpan: dibuka ulang tanpa memanggil AI lagi dan skor sama', async ({ page, context }) => {
  const counters = await mockAi(context);
  await page.goto('/review');
  await expect(page.getByRole('heading', { name: 'Coach Report' })).toBeVisible();
  const first = await page.getByTestId('report-score').innerText();
  await page.reload();
  await expect(page.getByTestId('report-score')).toHaveText(first);
  expect(counters.report).toBe(0); // berasal dari database
});

test('skor tetap tampil walau AI gagal (narasi offline)', async ({ page, context }) => {
  // Hapus rapor tersimpan agar halaman benar-benar menghitung ulang dan memanggil AI (yang kita buat gagal).
  const { id } = readUser();
  const reset = await admin(`/rest/v1/workout_sessions?user_id=eq.${id}`, {
    method: 'PATCH', headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ ai_score: null, ai_highlights: null, ai_feedback: null }),
  });
  expect(reset.ok).toBeTruthy();

  let calls = 0;
  await context.route('**/api/report', (route) => { calls++; return route.fulfill({ status: 502, json: { error: 'sibuk' } }); });
  await page.goto('/review');
  await expect(page.getByRole('heading', { name: 'Coach Report' })).toBeVisible();
  expect(Number(await page.getByTestId('report-score').innerText())).toBeGreaterThan(0);
  await expect(page.getByText(/untuk pulih/)).toBeVisible(); // narasi offline, bukan pesan error
  await expect(page.getByText(/Kelengkapan set \d+%/)).toBeVisible();
  expect(calls).toBe(1); // AI memang dicoba dulu
});

test('simpan lingkar tubuh lalu masuk ke dashboard', async ({ page, context }) => {
  await mockAi(context);
  await page.goto('/review');
  await page.getByPlaceholder('e.g. 70').fill('72');
  await page.getByPlaceholder('e.g. 80').fill('82');
  await page.getByPlaceholder('e.g. 95').fill('96');
  await page.getByPlaceholder('e.g. 33').fill('34');
  await page.getByTestId('review-save').click();
  await expect(page).toHaveURL(/\/progress/);
});
