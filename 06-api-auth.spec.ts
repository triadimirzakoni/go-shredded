import { expect, test } from '@playwright/test';

// Route AI wajib login: tanpa token/dengan token palsu harus 401 dan TIDAK menyentuh Gemini.
for (const path of ['/api/chat', '/api/report', '/api/mesocycle']) {
  test(`${path} menolak permintaan tanpa login`, async ({ request }) => {
    const res = await request.post(path, { data: { messages: [{ role: 'user', content: 'halo' }] } });
    expect(res.status()).toBe(401);
  });

  test(`${path} menolak token palsu`, async ({ request }) => {
    const res = await request.post(path, { headers: { Authorization: 'Bearer token-palsu' }, data: { messages: [{ role: 'user', content: 'halo' }] } });
    expect(res.status()).toBe(401);
  });
}
