// Nyeri/cedera -> latihan yang dihindari + pengganti. DETERMINISTIK: AI hanya mengenali area nyeri,
// keputusan program ada di tabel ini.
import { ALTERNATES, NO_BAND, TemplateExercise } from './templates';

export type PainArea = 'shoulder' | 'elbow' | 'wrist' | 'lower_back' | 'knee';
export type Severity = 'mild' | 'moderate' | 'sharp';
export const PAIN_AREAS: PainArea[] = ['shoulder', 'elbow', 'wrist', 'lower_back', 'knee'];

const A = (id: string) => ALTERNATES.find((a) => a.exerciseId === id)!;

/** exerciseId -> pengganti (null = hilangkan saja). */
export const AREA_RULES: Record<PainArea, Record<string, TemplateExercise | null>> = {
  shoulder: { 'a2222222-2222-2222-2222-222222222222': A('d1111111-1111-1111-1111-111111111111'), 'a3333333-3333-3333-3333-333333333333': null },
  elbow: { 'a4444444-4444-4444-4444-444444444444': null, 'b4444444-4444-4444-4444-444444444444': null },
  wrist: { 'a1111111-1111-1111-1111-111111111111': null, 'a3333333-3333-3333-3333-333333333333': null },
  knee: { 'c1111111-1111-1111-1111-111111111111': A('d2222222-2222-2222-2222-222222222222'), 'c2222222-2222-2222-2222-222222222222': null },
  lower_back: { 'c3333333-3333-3333-3333-333333333333': A('d3333333-3333-3333-3333-333333333333') },
};

export const AREA_LABEL: Record<PainArea, string> = {
  shoulder: 'bahu', elbow: 'siku', wrist: 'pergelangan tangan', lower_back: 'punggung bawah', knee: 'lutut',
};

export function applyInjuries(list: TemplateExercise[], areas: PainArea[]): TemplateExercise[] {
  if (areas.length === 0) return list;
  const rules = Object.assign({}, ...areas.map((a) => AREA_RULES[a]));
  const out: TemplateExercise[] = [];
  for (const t of list) {
    if (!(t.exerciseId in rules)) { out.push(t); continue; }
    const sub = rules[t.exerciseId] as TemplateExercise | null;
    if (sub && !out.some((x) => x.exerciseId === sub.exerciseId) && !list.some((x) => x.exerciseId === sub.exerciseId)) out.push(sub);
  }
  // Jangan sampai sesi hampir kosong: kalau <2 latihan tersisa, kembalikan daftar asli.
  return out.length >= 2 ? out : list;
}

export interface Proposal {
  area: PainArea; severity: Severity; days: number;
  avoid: string[]; replacements: { from: string; to: string | null }[]; warning: string | null;
}

export function buildProposal(area: PainArea, severity: Severity, nameOf: (id: string) => string): Proposal {
  const rules = AREA_RULES[area];
  return {
    area, severity,
    days: severity === 'mild' ? 7 : 14,
    avoid: Object.keys(rules).map(nameOf),
    replacements: Object.entries(rules).map(([id, sub]) => ({ from: nameOf(id), to: sub ? sub.name : null })),
    warning: severity === 'sharp'
      ? 'Nyeri tajam, menjalar, kesemutan/mati rasa, atau tidak membaik dalam beberapa hari: periksakan ke dokter atau fisioterapis. Program hanya menghindari gerakan pemicu, bukan mengobati.'
      : null,
  };
}

// ================= Alat yang tidak dimiliki =================
const DB = (id: string) => NO_BAND.find((a) => a.exerciseId === id)!;
const REAR_FLY = DB('f2222222-2222-2222-2222-222222222222');

/** Gerakan band -> pengganti dumbbell (otot sasaran sama). */
export const BAND_SWAPS: Record<string, TemplateExercise> = {
  'a4444444-4444-4444-4444-444444444444': DB('f1111111-1111-1111-1111-111111111111'), // Band Tricep Extension
  'b3333333-3333-3333-3333-333333333333': REAR_FLY, // Band Face Pull
  'd4444444-4444-4444-4444-444444444444': REAR_FLY, // Band Pull-Apart
};

/** Tanpa band: semua gerakan band diganti dumbbell; pengganti yang sudah ada di sesi tidak digandakan. */
export function applyEquipment(list: TemplateExercise[], opts: { bands: boolean }): TemplateExercise[] {
  if (opts.bands) return list;
  const out: TemplateExercise[] = [];
  for (const t of list) {
    const next = t.equipmentType === 'Resistance Band' ? BAND_SWAPS[t.exerciseId] ?? null : t;
    if (next && !out.some((x) => x.exerciseId === next.exerciseId)) out.push(next);
  }
  return out;
}
