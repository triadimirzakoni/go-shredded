// Equipment-aware: engine hanya boleh menyuruh beban yang benar-benar ada.
export const nextLoadUp = (w: number, loads: number[]): number | null =>
  [...loads].filter((l) => l > w).sort((a, b) => a - b)[0] ?? null;

export const snapDown = (w: number, loads: number[]): number | null =>
  [...loads].filter((l) => l <= w).sort((a, b) => b - a)[0] ?? null;

export const snapNearest = (w: number, loads: number[]): number | null =>
  [...loads].sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0] ?? null;

/** Fallback bila user belum mengisi inventory: kelipatan 2kg sampai batas lama. */
export const defaultLoads = (max: number): number[] =>
  Array.from({ length: Math.max(0, Math.floor(max / 2)) }, (_, i) => (i + 1) * 2);

// Band: tingkat tahanan diperlakukan sebagai "beban" level 1-3 sehingga mesin progres yang sama berlaku
// (tangga teknik dulu, baru naik band). Level BUKAN kilogram: jangan dipakai untuk e1RM/tonase.
export const BAND_LEVEL: Record<string, number> = { light: 1, medium: 2, heavy: 3 };
export const BAND_NAME: Record<number, string> = { 1: 'light', 2: 'medium', 3: 'heavy' };
export const bandLevelsFrom = (labels: (string | null | undefined)[]): number[] =>
  [...new Set(labels.map((l) => BAND_LEVEL[String(l ?? '').toLowerCase()]).filter((n): n is number => !!n))].sort((a, b) => a - b);

export type LoadUnit = 'kg' | 'band';
export const formatLoad = (w: number, unit: LoadUnit): string =>
  unit === 'band' ? (w > 0 ? `Band ${BAND_NAME[w] ?? w}` : 'Band') : w > 0 ? `${w}kg` : 'BW';
