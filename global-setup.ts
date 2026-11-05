import * as fs from 'node:fs';
import { AUTH_DIR, USER_FILE, admin, requireEnv } from './env';

export default async function globalSetup() {
  // PENGAMAN: tes ini membuat dan MENGHAPUS data. Jangan arahkan ke database produksi.
  if (process.env.E2E_CONFIRM_TEST_PROJECT !== 'yes') {
    throw new Error('Set E2E_CONFIRM_TEST_PROJECT=yes untuk menegaskan bahwa Supabase di bawah ini adalah project UJI, bukan produksi.');
  }
  const testUrl = requireEnv('E2E_SUPABASE_URL').replace(/\/$/, '');
  const appUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  if (appUrl !== testUrl) {
    throw new Error(`App memakai Supabase "${appUrl || '(kosong)'}" tetapi tes memakai "${testUrl}". Samakan NEXT_PUBLIC_SUPABASE_URL di .env.local dengan E2E_SUPABASE_URL.`);
  }

  const email = `e2e+${Date.now()}@example.test`;
  const password = `Pw-${Math.random().toString(36).slice(2)}-Aa1`;
  const res = await admin('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email, password, email_confirm: true }) });
  if (!res.ok) throw new Error(`Gagal membuat user uji: ${res.status} ${await res.text()}`);
  const user = (await res.json()) as { id: string };

  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(USER_FILE, JSON.stringify({ id: user.id, email, password }));
}
