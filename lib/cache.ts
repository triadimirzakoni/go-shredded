// Cache kecil di memori browser: request yang sama dalam beberapa detik dipakai bersama
// (mis. halaman utama dan strip minggu sama-sama butuh profil). Murni, ada tes.

interface Entry { at: number; p: Promise<unknown> }
const store = new Map<string, Entry>();

export const CACHE_TTL_MS = 20_000;

/** Jalankan `fn` sekali per `key` selama `ttl`; pemanggil lain mendapat promise yang sama. Gagal = tidak disimpan. */
export function memo<T>(key: string, fn: () => Promise<T>, ttl = CACHE_TTL_MS, now = Date.now()): Promise<T> {
  const hit = store.get(key);
  if (hit && now - hit.at < ttl) return hit.p as Promise<T>;
  const p = fn();
  store.set(key, { at: now, p });
  p.catch(() => { if (store.get(key)?.p === p) store.delete(key); });
  return p;
}

/** Buang cache yang key-nya diawali `prefix` (kosong = semua). Panggil setelah menyimpan data. */
export function invalidate(prefix = '') {
  for (const k of [...store.keys()]) if (k.startsWith(prefix)) store.delete(k);
}
