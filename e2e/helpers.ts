import type { BrowserContext, Page } from '@playwright/test';

/** Timer istirahat mengambang menutupi area klik. Tutup bila tampil. */
export async function dismissRestTimer(page: Page) {
  const stop = page.getByTestId('rest-timer-stop');
  if (await stop.count()) await stop.click();
}

/** Selesaikan semua set yang tersisa. Batas atas mencegah loop tak berujung bila UI berubah. */
export async function completeAllSets(page: Page, max = 40) {
  for (let i = 0; i < max; i++) {
    const next = page.getByRole('button', { name: 'Selesaikan set' }).first();
    if (!(await next.count())) return i;
    await dismissRestTimer(page);
    await next.click();
  }
  throw new Error(`Masih ada set belum selesai setelah ${max} klik`);
}

export const MOCK = {
  highlights: ['Highlight satu', 'Highlight dua', 'Highlight tiga'],
  chatReply: 'Oke, bahu aman dulu. Gw hindari gerakan yang memicu nyerinya.',
  verdict: 'Sesi pertama yang solid, lanjutkan pola ini.',
};

/** AI di-mock di level browser: deterministik dan tidak butuh kunci Gemini. */
export async function mockAi(context: BrowserContext, counters: { report: number; chat: number } = { report: 0, chat: 0 }) {
  await context.route('**/api/report', async (route) => {
    counters.report++;
    await route.fulfill({ json: { highlights: MOCK.highlights, coachVerdict: MOCK.verdict, nutrition: 'Makan protein cukup.' } });
  });
  await context.route('**/api/chat', async (route) => {
    counters.chat++;
    await route.fulfill({
      json: {
        reply: MOCK.chatReply,
        proposal: {
          area: 'shoulder', severity: 'moderate', days: 14, avoid: ['One-Arm Shoulder Press', 'Incline Push-up'],
          replacements: [{ from: 'One-Arm Shoulder Press', to: 'Dumbbell Lateral Raise' }, { from: 'Incline Push-up', to: null }], warning: null,
        },
      },
    });
  });
  return counters;
}

/**
 * Di onboarding: pilih tepat `n` hari latihan yang MENCAKUP hari ini (hari lain = hari istirahat, lobby tidak muncul).
 * Bawaan onboarding = Sen, Rab, Jum.
 */
export async function pickTrainingDaysIncludingToday(page: Page, n: number, initial = [1, 3, 5]) {
  const today = new Date().getDay();
  const want = Array.from({ length: n }, (_, i) => (today + i) % 7);
  for (const d of initial) if (!want.includes(d)) await page.getByTestId(`day-${d}`).click();
  for (const d of want) if (!initial.includes(d)) await page.getByTestId(`day-${d}`).click();
}
