import type { Decision } from '../engine/types';
import type { ExerciseTarget, SessionType, WorkoutSession } from '../../types';

export const SESSION_SELECT = `
  id, date, local_date, routine_name, session_type, status, is_finished, mesocycle_id, week_no,
  ai_score, recovery_hours_needed, ai_highlights, ai_feedback,
  exercise_targets (
    id, target_weight, target_reps, target_sets, rep_min, rep_max, technique, decision,
    exercises (id, name, equipment_type, is_compound, form_cue),
    set_records (id, set_number, actual_weight, actual_reps, rir, is_completed)
  )`;

const typeFromName = (name: string): SessionType => {
  const l = (name ?? '').toLowerCase();
  return l.includes('pull') ? 'Pull' : l.includes('leg') ? 'Legs' : l.includes('upper') ? 'Upper' : l.includes('lower') ? 'Lower' : l.includes('full') ? 'Full' : 'Push';
};

export function formatSupabaseSession(row: any): WorkoutSession {
  const type: SessionType = row.session_type
    ? ((row.session_type[0].toUpperCase() + row.session_type.slice(1)) as SessionType)
    : typeFromName(row.routine_name);

  const exercises: ExerciseTarget[] = (row.exercise_targets ?? []).map((et: any) => ({
    targetId: et.id,
    exerciseId: et.exercises.id,
    exerciseName: et.exercises.name,
    equipmentType: et.exercises.equipment_type,
    isCompound: Boolean(et.exercises.is_compound),
    repMin: et.rep_min ?? et.exercises.rep_min ?? 8,
    repMax: et.rep_max ?? et.exercises.rep_max ?? 12,
    targetWeight: Number(et.target_weight) || 0,
    targetReps: et.target_reps,
    targetSets: et.target_sets,
    technique: et.technique ?? null,
    decision: (et.decision as Decision | null) ?? null,
    cue: et.exercises.form_cue ?? undefined,
    realizedSets: [...(et.set_records ?? [])]
      .sort((a: any, b: any) => a.set_number - b.set_number)
      .map((sr: any) => ({
        id: sr.id, setNumber: sr.set_number,
        actualWeight: Number(sr.actual_weight) || 0, actualReps: sr.actual_reps ?? 0,
        rir: sr.rir ?? null, isCompleted: Boolean(sr.is_completed), ghost: null,
      })),
  }));

  return {
    id: row.id, date: row.date, localDate: row.local_date ?? String(row.date).slice(0, 10),
    routineName: row.routine_name, sessionType: type, exercises,
    isFinished: Boolean(row.is_finished) || row.status === 'finished',
    mesocycleId: row.mesocycle_id, weekNo: row.week_no,
    aiScore: row.ai_score ?? undefined, recoveryHoursNeeded: row.recovery_hours_needed ?? undefined,
    aiHighlights: row.ai_highlights ?? undefined, aiFeedback: row.ai_feedback ?? undefined,
  };
}
