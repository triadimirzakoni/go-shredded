import { createClient } from '@supabase/supabase-js';
import { makeLimiter } from './ratelimit';

export async function requireUser(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

const limiter = makeLimiter({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
export const allow = (key: string, limit: number, windowMs: number) => limiter.allow(key, limit, windowMs);
