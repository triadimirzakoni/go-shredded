import type { Equipment } from '../engine/types';
import type { EquipmentType, SessionType } from '../../types';

export interface TemplateExercise {
  exerciseId: string; // sama dengan UUID yang sudah ada di tabel exercises
  name: string;
  equipmentType: EquipmentType;
  repMin: number;
  repMax: number;
  isCompound: boolean;
  startWeight: number;
  startSets: number;
  muscles: Record<string, number>; // direct 1.0 / indirect 0.5
  cue: string;
  /** Target tetap (tidak lewat engine progres), mis. kegel: tahan lebih lama bukan tujuan utamanya. */
  fixed?: boolean;
}

export const toEngineEquipment = (e: EquipmentType): Equipment =>
  e === 'Dumbbell' ? 'dumbbell' : e === 'Bodyweight' ? 'bodyweight' : 'band';

const BASE: Record<'Push' | 'Pull' | 'Legs', TemplateExercise[]> = {
  Push: [
    { exerciseId: 'a1111111-1111-1111-1111-111111111111', name: 'Dumbbell Floor Press', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 14, startSets: 4, muscles: { chest: 1, triceps: 0.5, front_delt: 0.5 }, cue: 'Siku 45°, pause sebentar saat triceps menyentuh lantai.' },
    { exerciseId: 'a2222222-2222-2222-2222-222222222222', name: 'One-Arm Shoulder Press', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 10, startSets: 3, muscles: { front_delt: 1, side_delt: 0.5, triceps: 0.5 }, cue: 'Rusuk tertutup, jangan melengkung di punggung bawah.' },
    { exerciseId: 'a3333333-3333-3333-3333-333333333333', name: 'Incline Push-up', equipmentType: 'Bodyweight', repMin: 10, repMax: 15, isCompound: true, startWeight: 0, startSets: 3, muscles: { chest: 1, triceps: 0.5, front_delt: 0.5 }, cue: 'Badan lurus, turun sampai dada hampir menyentuh.' },
    { exerciseId: 'a4444444-4444-4444-4444-444444444444', name: 'Band Tricep Extension', equipmentType: 'Resistance Band', repMin: 12, repMax: 20, isCompound: false, startWeight: 0, startSets: 3, muscles: { triceps: 1 }, cue: 'Siku diam, kunci di akhir gerakan 1 detik.' },
  ],
  Pull: [
    { exerciseId: 'b1111111-1111-1111-1111-111111111111', name: 'Pull-up', equipmentType: 'Bodyweight', repMin: 5, repMax: 10, isCompound: true, startWeight: 0, startSets: 4, muscles: { back: 1, biceps: 0.5, rear_delt: 0.5 }, cue: 'Tarik dengan siku ke pinggang, turun penuh terkontrol. Belum kuat? Lompat ke atas lalu turun pelan 3–5 detik (negatif).' },
    { exerciseId: 'b2222222-2222-2222-2222-222222222222', name: 'One-Arm Dumbbell Row', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 16, startSets: 4, muscles: { back: 1, biceps: 0.5, rear_delt: 0.5 }, cue: 'Tarik ke pinggul, bukan ke bahu. Jangan memutar badan.' },
    { exerciseId: 'b3333333-3333-3333-3333-333333333333', name: 'Resistance Band Face Pull', equipmentType: 'Resistance Band', repMin: 12, repMax: 20, isCompound: false, startWeight: 0, startSets: 3, muscles: { rear_delt: 1, back: 0.5 }, cue: 'Tarik ke arah wajah, buka siku lebar, tahan 1 detik.' },
    { exerciseId: 'b4444444-4444-4444-4444-444444444444', name: 'Dumbbell Curl', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: false, startWeight: 8, startSets: 3, muscles: { biceps: 1 }, cue: 'Siku menempel badan, turun 3 detik.' },
  ],
  Legs: [
    { exerciseId: 'c1111111-1111-1111-1111-111111111111', name: 'Goblet Squat', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 18, startSets: 4, muscles: { quads: 1, glutes: 0.5 }, cue: 'Dada tegak, lutut searah jari kaki, turun sedalam nyaman.' },
    { exerciseId: 'c2222222-2222-2222-2222-222222222222', name: 'Bulgarian Split Squat', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 12, startSets: 3, muscles: { quads: 1, glutes: 1 }, cue: 'Condong sedikit ke depan, 80% beban di kaki depan.' },
    { exerciseId: 'c3333333-3333-3333-3333-333333333333', name: 'Romanian Deadlift', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 16, startSets: 3, muscles: { hamstrings: 1, glutes: 1, back: 0.5 }, cue: 'Pinggul mundur, punggung netral, dumbbell dekat paha.' },
    { exerciseId: 'c4444444-4444-4444-4444-444444444444', name: 'Glute Bridge', equipmentType: 'Bodyweight', repMin: 12, repMax: 20, isCompound: false, startWeight: 0, startSets: 3, muscles: { glutes: 1, hamstrings: 0.5 }, cue: 'Dorong dari tumit, jepit glutes 1 detik di atas.' },
  ],
};

const BASE_ALL = Object.values(BASE).flat();
/** Ambil latihan dari template dasar (riwayat/progres dibagi lintas split karena exerciseId sama). */
const ex = (id: string, startSets?: number): TemplateExercise => {
  const t = BASE_ALL.find((e) => e.exerciseId === id);
  if (!t) throw new Error(`template tidak ditemukan: ${id}`);
  return startSets ? { ...t, startSets } : t;
};
const PUSHUP = 'a3333333-3333-3333-3333-333333333333';
const FLOOR = 'a1111111-1111-1111-1111-111111111111', OHP = 'a2222222-2222-2222-2222-222222222222', TRI = 'a4444444-4444-4444-4444-444444444444';
const PULLUP = 'b1111111-1111-1111-1111-111111111111', ROW = 'b2222222-2222-2222-2222-222222222222', CURL = 'b4444444-4444-4444-4444-444444444444';
const GOBLET = 'c1111111-1111-1111-1111-111111111111', BULG = 'c2222222-2222-2222-2222-222222222222', RDL = 'c3333333-3333-3333-3333-333333333333', BRIDGE = 'c4444444-4444-4444-4444-444444444444';

export const TEMPLATES: Record<SessionType, TemplateExercise[]> = {
  ...BASE,
  Upper: [ex(FLOOR, 3), ex(ROW, 3), ex(OHP, 3), ex(PULLUP, 3), ex(CURL, 2), ex(TRI, 2)],
  Lower: [ex(GOBLET, 4), ex(RDL, 3), ex(BULG, 3), ex(BRIDGE, 3)],
  Full: [ex(FLOOR, 3), ex(ROW, 3), ex(GOBLET, 3), ex(RDL, 3), ex(OHP, 2)],
};

export type FullVariant = 'A' | 'B';
/** Full Body B: sudut berbeda dari A (push-up, pull-up, bulgarian, RDL ringan, curl) agar tiap otot tetap kena 2x/minggu pada split 2 hari. */
export const FULL_B: TemplateExercise[] = [ex(PUSHUP, 3), ex(PULLUP, 3), ex(BULG, 3), ex(RDL, 2), ex(CURL, 2)];

export const templatesFor = (type: SessionType, variant?: FullVariant): TemplateExercise[] =>
  type === 'Full' && variant === 'B' ? FULL_B : TEMPLATES[type];

export const SESSION_LABEL: Record<SessionType, string> = {
  Push: 'Push', Pull: 'Pull', Legs: 'Legs', Upper: 'Upper Body', Lower: 'Lower Body', Full: 'Full Body',
};

/** standard = ada hari kaki (PPL / Upper-Lower / Full). upper_focus = tanpa leg day, kaki minimal (lihat minimalLegExercise). */
export type SplitStyle = 'standard' | 'upper_focus';
export const SPLIT_STYLES: { value: SplitStyle; label: string; hint: string }[] = [
  { value: 'standard', label: 'Standar', hint: 'Ada hari khusus kaki.' },
  { value: 'upper_focus', label: 'Fokus atas', hint: 'Tanpa leg day. 1 gerakan kaki diselipkan kira-kira seminggu sekali.' },
];
export const normalizeSplitStyle = (v: unknown): SplitStyle => (v === 'upper_focus' ? 'upper_focus' : 'standard');

/** Kaki minimal untuk split upper_focus: bergantian squat (paha depan) dan RDL (paha belakang/glutes). */
export const LEG_MINIMAL: { quads: TemplateExercise; hinge: TemplateExercise } = { quads: ex(GOBLET, 3), hinge: ex(RDL, 3) };

/** Siklus latihan sesuai hari per minggu. Tiap otot dilatih ~2x/minggu bila hari >= 4. */
export function splitFor(daysPerWeek: number, style: SplitStyle = 'standard'): SessionType[] {
  if (style === 'upper_focus') {
    if (daysPerWeek <= 2) return ['Upper', 'Upper'];
    const cycle: SessionType[] = ['Push', 'Pull', 'Upper'];
    return Array.from({ length: Math.min(6, daysPerWeek) }, (_, i) => cycle[i % 3]);
  }
  switch (daysPerWeek) {
    case 2: return ['Full', 'Full'];
    case 4: return ['Upper', 'Lower', 'Upper', 'Lower'];
    case 5: return ['Push', 'Pull', 'Legs', 'Upper', 'Lower'];
    case 6: return ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'];
    default: return ['Push', 'Pull', 'Legs'];
  }
}

/** Sesi setelah `last` dalam siklus; undefined bila `last` bukan bagian dari split saat ini. */
export function nextInSplit(last: SessionType | undefined, split: SessionType[]): SessionType | undefined {
  const i = last ? split.indexOf(last) : -1;
  return i < 0 ? undefined : split[(i + 1) % split.length];
}

/** Latihan pengganti (tidak masuk rotasi normal). Dipakai saat ada cedera/nyeri. */
export const ALTERNATES: TemplateExercise[] = [
  { exerciseId: 'd1111111-1111-1111-1111-111111111111', name: 'Dumbbell Lateral Raise', equipmentType: 'Dumbbell', repMin: 10, repMax: 15, isCompound: false, startWeight: 4, startSets: 3, muscles: { side_delt: 1 }, cue: 'Angkat sampai sejajar bahu, siku sedikit menekuk, tanpa ayunan.' },
  { exerciseId: 'd2222222-2222-2222-2222-222222222222', name: 'Dumbbell Hip Thrust', equipmentType: 'Dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 16, startSets: 3, muscles: { glutes: 1, hamstrings: 0.5 }, cue: 'Punggung atas di bangku/sofa, dorong dari tumit, jepit glutes di atas.' },
  { exerciseId: 'd3333333-3333-3333-3333-333333333333', name: 'Single-Leg Glute Bridge', equipmentType: 'Bodyweight', repMin: 10, repMax: 15, isCompound: false, startWeight: 0, startSets: 3, muscles: { glutes: 1, hamstrings: 0.5 }, cue: 'Pinggul sejajar, jangan memutar badan, kontrol saat turun.' },
  { exerciseId: 'd4444444-4444-4444-4444-444444444444', name: 'Band Pull-Apart', equipmentType: 'Resistance Band', repMin: 12, repMax: 20, isCompound: false, startWeight: 0, startSets: 3, muscles: { rear_delt: 1, back: 0.5 }, cue: 'Lengan lurus, tarik sampai band menyentuh dada.' },
];

/**
 * Finisher core di akhir tiap sesi (± 5 menit, tidak ikut dipangkas durasi):
 * satu gerakan perut (bergantian) + kegel untuk otot dasar panggul.
 */
export const CORE = {
  abs: [
    { exerciseId: 'e1111111-1111-1111-1111-111111111111', name: 'Reverse Crunch', equipmentType: 'Bodyweight', repMin: 10, repMax: 15, isCompound: false, startWeight: 0, startSets: 2, muscles: { abs: 1 }, cue: 'Gulung pinggul ke arah dada, turun pelan 3 detik. Punggung bawah tetap menempel lantai.' },
    { exerciseId: 'e2222222-2222-2222-2222-222222222222', name: 'Dead Bug', equipmentType: 'Bodyweight', repMin: 8, repMax: 12, isCompound: false, startWeight: 0, startSets: 2, muscles: { abs: 1 }, cue: 'Hitungan per sisi. Punggung bawah ditekan ke lantai, lengan dan kaki berlawanan turun pelan sambil buang napas.' },
  ] as TemplateExercise[],
  kegel: { exerciseId: 'e3333333-3333-3333-3333-333333333333', name: 'Kegel (tahan 5 detik)', equipmentType: 'Bodyweight', repMin: 10, repMax: 10, isCompound: false, startWeight: 0, startSets: 2, muscles: { pelvic_floor: 1 }, fixed: true, cue: 'Kencangkan otot yang dipakai untuk menahan pipis, tahan 5 detik, lepas 5 detik = 1 rep. Perut, paha, dan bokong tetap rileks; napas normal.' } as TemplateExercise,
};

/** Pengganti dumbbell untuk gerakan band, dipakai bila user tidak punya band. */
export const NO_BAND: TemplateExercise[] = [
  { exerciseId: 'f1111111-1111-1111-1111-111111111111', name: 'Dumbbell Overhead Tricep Extension', equipmentType: 'Dumbbell', repMin: 10, repMax: 15, isCompound: false, startWeight: 8, startSets: 3, muscles: { triceps: 1 }, cue: 'Satu dumbbell dipegang dua tangan di belakang kepala. Siku menunjuk ke atas dan tetap diam, turun sampai triceps terasa teregang.' },
  { exerciseId: 'f2222222-2222-2222-2222-222222222222', name: 'Dumbbell Rear Delt Fly', equipmentType: 'Dumbbell', repMin: 12, repMax: 20, isCompound: false, startWeight: 4, startSets: 3, muscles: { rear_delt: 1, back: 0.5 }, cue: 'Badan membungkuk ±45°, siku sedikit menekuk. Buka lengan ke samping sampai sejajar bahu, tahan 1 detik, turun pelan.' },
];

const ALL = [...Object.values(TEMPLATES).flat(), ...FULL_B, ...ALTERNATES, ...CORE.abs, CORE.kegel, ...NO_BAND];
export const EXERCISE_MUSCLES: Record<string, Record<string, number>> = Object.fromEntries(ALL.map((e) => [e.exerciseId, e.muscles]));
export const EXERCISE_NAMES: Record<string, string> = Object.fromEntries(ALL.map((e) => [e.exerciseId, e.name]));
