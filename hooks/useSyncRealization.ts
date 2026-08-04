// ==========================================
// src/hooks/useSyncRealization.ts
// ==========================================
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { calculateNextSessionTarget } from '@/lib/progression';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';
import { generateId } from '@/lib/id';

const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export function useSyncRealization() {
  
  const syncAndGenerateNext = async (session: WorkoutSession) => {
    try {
      // 1. SIMPAN REALISASI SET AKTUAL KE DATABASE
      for (const exercise of session.exercises) {
        for (const set of exercise.realizedSets) {
          const { error } = await supabase
            .from('set_records')
            .update({
              actual_weight: set.actualWeight,
              actual_reps: set.actualReps,
              is_completed: set.isCompleted
            })
            .eq('id', set.id);

          if (error) {
            throw error;
          }
        }
      }

      // 2. 🧠 AUTO-REGULATION: BUAT JADWAL SESI BERIKUTNYA
      const USER_MAX_DUMBBELL_WEIGHT = 20;
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 3);

      const nextSessionType = getNextSessionType(getSessionTypeFromRoutineName(session.routineName));
      const { data: lastSameTypeSession, error: lastSameTypeError } = await supabase
        .from('workout_sessions')
        .select(`
          id, date, routine_name, is_finished,
          exercise_targets (
            id, target_weight, target_reps, target_sets, intensity_tag,
            exercises (id, name, equipment_type),
            set_records (id, set_number, actual_weight, actual_reps, is_completed)
          )
        `)
        .eq('user_id', DUMMY_USER_ID)
        .eq('is_finished', true)
        .ilike('routine_name', `%${nextSessionType}%`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastSameTypeError) {
        throw lastSameTypeError;
      }

      const previousSession = lastSameTypeSession ? formatSupabaseSession(lastSameTypeSession) : undefined;
      const nextSession = buildWorkoutSession(nextSessionType, nextDate.toISOString(), previousSession);

      const { error: nextSessionError } = await supabase.from('workout_sessions').insert({
        id: nextSession.id,
        user_id: DUMMY_USER_ID,
        date: nextSession.date,
        routine_name: nextSession.routineName,
        is_finished: false,
      });

      if (nextSessionError) {
        throw nextSessionError;
      }

      const exerciseRecords = nextSession.exercises.map((ex) => ({
        id: generateId(),
        session_id: nextSession.id,
        exercise_id: ex.exerciseId,
        target_weight: ex.targetWeight,
        target_reps: ex.targetReps,
        target_sets: ex.targetSets,
        intensity_tag: ex.intensityTag,
      }));

      const { error: exerciseTargetsError } = await supabase.from('exercise_targets').insert(exerciseRecords);
      if (exerciseTargetsError) {
        throw exerciseTargetsError;
      }

      const setRecords = nextSession.exercises.flatMap((ex) =>
        ex.realizedSets.map((set) => ({
          id: set.id,
          target_id: exerciseRecords.find((rec) => rec.exercise_id === ex.exerciseId)!.id,
          set_number: set.setNumber,
          actual_weight: set.actualWeight,
          actual_reps: set.actualReps,
          is_completed: set.isCompleted,
        }))
      );

      const { error: setError } = await supabase.from('set_records').insert(setRecords);
      if (setError) {
        throw setError;
      }

      const { error: finishError } = await supabase
        .from('workout_sessions')
        .update({ is_finished: true })
        .eq('id', session.id);

      if (finishError) {
        throw finishError;
      }

      console.log("✅ Sync & Auto-Regulation Success!");

    } catch (error) {
      console.error("❌ Gagal sync:", error);
      throw error;
    }
  };

  return { syncAndGenerateNext };
}