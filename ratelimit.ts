// Rate limit: Upstash Redis (REST, tanpa dependensi) bila dikonfigurasi, jika tidak per-instance di memori.
export interface Limiter { allow(key: string, limit: number, windowMs: number): Promise<boolean> }

export function memoryLimiter(now: () => number = Date.now): Limiter {
  const hits = new Map<string, number[]>();
  return {
    async allow(key, limit, windowMs) {
      const t = now();
      const arr = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (arr.length >= limit) { hits.set(key, arr); return false; }
      arr.push(t); hits.set(key, arr);
      return true;
    },
  };
}

export function upstashLimiter(url: string, token: string, fetchImpl: typeof fetch = fetch, now: () => number = Date.now, fallback: Limiter = memoryLimiter()): Limiter {
  return {
    async allow(key, limit, windowMs) {
      const bucket = `rl:${key}:${Math.floor(now() / windowMs)}`; // fixed window
      try {
        const res = await fetchImpl(`${url.replace(/\/$/, '')}/pipeline`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify([['INCR', bucket], ['PEXPIRE', bucket, String(windowMs), 'NX']]),
        });
        if (!res.ok) throw new Error(`upstash ${res.status}`);
        const out = (await res.json()) as { result?: number }[];
        const count = Number(out?.[0]?.result);
        if (!Number.isFinite(count)) throw new Error('upstash: respons tak terduga');
        return count <= limit;
      } catch (e) {
        console.warn('rate limit Redis gagal, pakai memori:', (e as Error).message);
        return fallback.allow(key, limit, windowMs);
      }
    },
  };
}

export function makeLimiter(env: { url?: string; token?: string }, fetchImpl?: typeof fetch): Limiter {
  return env.url && env.token ? upstashLimiter(env.url, env.token, fetchImpl) : memoryLimiter();
}
