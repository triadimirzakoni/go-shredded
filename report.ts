import { decideNext } from '../engine/progression';
import { explainDecision } from '../engine/explain';
import { Grade, gradeSession } from '../engine/grader';
import type { SessionType, WorkoutSession } from '../../types';
import { buildHistory } from './planner';
import { toEngineEquipment } from './templates';

export interface ReportInput {
  sessionType: SessionType;
  grade: Grade;
  exercises: { name: string; action: string; why: string }[];
}

/** Hitung rapor dari data nyata. `finished` harus memuat sesi ini (sudah selesai). */
export function buildReportInput(session: WorkoutSession, finished: WorkoutSession[], loads: number[], bandLevels: number[] = []): ReportInput {
  const history = buildHistory(finished);
  const rows = session.exercises.map((ex) => {
    const eq = toEngineEquipment(ex.equipmentType);
    const d = decideNext(history[ex.exerciseId] ?? [], { equipment: eq, repMin: ex.repMin, repMax: ex.repMax, isCompound: ex.isCompound }, eq === 'dumbbell' ? loads : eq === 'band' ? bandLevels : []);
    return { ex, d };
  });
  const grade = gradeSession(
    rows.map(({ ex, d }) => ({
      name: ex.exerciseName, targetReps: ex.targetReps, targetSets: ex.targetSets, nextAction: d.action,
      sets: ex.realizedSets.map((s) => ({ weight: s.actualWeight, reps: s.actualReps, rir: s.rir, completed: s.isCompleted })),
    })),
    session.sessionType,
  );
  return {
    sessionType: session.sessionType, grade,
    exercises: rows.map(({ ex, d }) => ({ name: ex.exerciseName, action: d.action, why: explainDecision(d, ex.exerciseName, ex.equipmentType === 'Resistance Band' ? 'band' : 'kg') })),
  };
}

export interface Narrative { highlights: string[]; coachVerdict: string; nutrition: string }

/** Narasi offline bila Gemini tidak tersedia. Angka tetap benar. */
export function fallbackNarrative(r: ReportInput): Narrative {
  const b = r.grade.breakdown;
  const tone = r.grade.score >= 85 ? 'Sesi solid.' : r.grade.score >= 65 ? 'Sesi lumayan, masih ada ruang naik.' : 'Sesi berat atau kurang lengkap, wajar, besok lanjut lagi.';
  return {
    highlights: [
      `Kelengkapan set ${b.adherence}%, target reps tercapai di ${b.performance}% set.`,
      r.grade.rirLogged ? `Rata-rata sisa tenaga (RIR) ${r.grade.avgRir!.toFixed(1)}.` : 'RIR belum diisi — isi di sesi depan supaya engine lebih akurat.',
      r.exercises[0]?.why ?? 'Data tersimpan untuk sesi berikutnya.',
    ],
    coachVerdict: `${tone} Otot butuh sekitar ${r.grade.recoveryHours} jam untuk pulih. ${r.exercises.find((e) => e.action === 'increase_weight') ? 'Ada latihan yang naik beban minggu depan.' : 'Fokus rapikan reps dulu sebelum naik beban.'}`,
    nutrition: 'Target protein sekitar 1.6–2.2 g per kg berat badan per hari, dan tidur cukup.',
  };
}
