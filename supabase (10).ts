// Stub tipe untuk tes: repository hanya memakai tipe SupabaseClient, tes memakai klien palsu.
export type SupabaseClient = any;
export function createClient(_url: string, _key: string): any { throw new Error('stub'); }
