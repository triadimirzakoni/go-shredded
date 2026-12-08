import { Technique } from './types';

// ---- e1RM & PR ----
export const epley = (w: number, r: number) => (r <= 1 ? w : w * (1 + r / 30));
export const brzycki = (w: number, r: number) => (r >= 37 ? NaN : (w * 36) / (37 - r));
// Epley dipakai default; Brzycki kurang akurat di rep tinggi (>10).
export const e1rm = (w: number, r: number) => (r <= 10 ? (epley(w, r) + brzycki(w, r)) / 2 : epley(w, r));

export interface Best { weight: number; repsAtWeight: Record<string, number>; volume: number }
export function detectPRs(set: { weight: number; reps: number }, best: Best, setVolume = set.weight * set.reps) {
  return {
    weightPR: set.weight > best.weight,
    repPR: set.reps > (best.repsAtWeight[String(set.weight)] ?? 0),
    volumePR: setVolume > best.volume,
  };
}

// ---- Rest timer: berdasar RIR & jenis gerakan ----
export function restSeconds(rir: number | null, isCompound: boolean): number {
  const table = isCompound ? [150, 120, 105, 90] : [90, 75, 60, 45];
  return table[Math.min(3, Math.max(0, rir ?? 1))];
}

// ---- Mesocycle ----
export type Phase = 'base' | 'overload' | 'peak' | 'deload';
export interface PhaseSpec { phase: Phase; targetRir: number; volumeMult: number; loadMult: number }
export function phaseForWeek(week: number, lengthWeeks = 5): PhaseSpec {
  if (week >= lengthWeeks) return { phase: 'deload', targetRir: 4, volumeMult: 0.5, loadMult: 0.9 };
  if (week === 1) return { phase: 'base', targetRir: 3, volumeMult: 1, loadMult: 1 };
  if (week < lengthWeeks - 1) return { phase: 'overload', targetRir: 2, volumeMult: 1.1, loadMult: 1 };
  return { phase: 'peak', targetRir: 1, volumeMult: 1.15, loadMult: 1 };
}

export const MUSCLE_LABEL: Record<string, string> = {
  chest: 'Dada', back: 'Punggung', front_delt: 'Bahu depan', side_delt: 'Bahu samping', rear_delt: 'Bahu belakang',
  biceps: 'Biceps', triceps: 'Triceps', quads: 'Paha depan', hamstrings: 'Paha belakang', glutes: 'Glutes',
  abs: 'Perut', pelvic_floor: 'Dasar panggul',
};

// ---- Volume per otot (direct 1.0 / indirect 0.5) ----
export type MuscleMap = Record<string, Record<string, number>>; // exerciseId -> {muscle: weight}
export function weeklyMuscleVolume(sets: { exerciseId: string }[], map: MuscleMap) {
  const out: Record<string, number> = {};
  for (const s of sets) for (const [m, w] of Object.entries(map[s.exerciseId] ?? {})) out[m] = (out[m] ?? 0) + w;
  return out;
}
// Landmark kasar per minggu (set langsung). Titik awal, bukan hukum.
export const VOLUME_LANDMARKS = { mev: 8, mav: 12, mrv: 20 };
export type { Technique };
