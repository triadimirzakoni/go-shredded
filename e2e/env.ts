import * as fs from 'node:fs';
import * as path from 'node:path';

export const AUTH_DIR = path.join(__dirname, '.auth');
export const USER_FILE = path.join(AUTH_DIR, 'user.json');
export const STATE_FILE = path.join(AUTH_DIR, 'state.json');

export interface TestUser { id: string; email: string; password: string }

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variabel ${name} belum diisi. Lihat .env.e2e.example dan README bagian "Tes E2E".`);
  return v;
}

export function readUser(): TestUser {
  return JSON.parse(fs.readFileSync(USER_FILE, 'utf8')) as TestUser;
}

/** Panggilan REST/Auth Supabase dengan service role (hanya untuk project UJI). */
export async function admin(pathAndQuery: string, init: RequestInit = {}) {
  const url = requireEnv('E2E_SUPABASE_URL').replace(/\/$/, '');
  const key = requireEnv('E2E_SUPABASE_SERVICE_ROLE_KEY');
  const res = await fetch(`${url}${pathAndQuery}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers as Record<string, string> | undefined) },
  });
  return res;
}
