import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';
import { generateId } from '@/lib/id';

export function useSyncRealization() {
  
  const syncAndGenerateNext = async (session: WorkoutSession) => {
    try {
      // 🟢 1. Ambil Auth User Asli
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sesi expired, silakan login ulang.");

      // 🟢 2. SIMPAN REALISASI SET AKTUAL KE DATABASE
      for (const exercise of session.exercises) {
        for (const set of exercise.realizedSets) {
          const { error } = await supabase
            .from('set_records')
            .update({
              actual_weight: set.actualWeight,
              actual_reps: set.actualReps,
              rir: set.rir, // 🟢 SIMPAN RIR KE SUPABASE
              is_completed: set.isCompleted
            })
            .eq('id', set.id);

          if (error) throw error;
        }
      }

      // 🟢 3. AUTO-REGULATION: BUAT JADWAL SESI BERIKUTNYA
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
            set_records (id, set_number, actual_weight, actual_reps, rir, is_completed)
          )
        `)
        .eq('user_id', user.id)
        .eq('is_finished', true)
        .ilike('routine_name', `%${nextSessionType}%`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastSameTypeError) throw lastSameTypeError;

      const previousSession = lastSameTypeSession ? formatSupabaseSession(lastSameTypeSession) : undefined;
      
      // Ambil profile untuk constraint batas beban dumbbell
      const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();

      const nextSession = buildWorkoutSession(nextSessionType, nextDate.toISOString(), previousSession, profile);

      await supabase.from('workout_sessions').insert({
        id: nextSession.id,
        user_id: user.id,
        date: nextSession.date,
        routine_name: nextSession.routineName,
        is_finished: false,
      });

      const exerciseRecords = nextSession.exercises.map((ex) => ({
        id: generateId(),
        session_id: nextSession.id,
        exercise_id: ex.exerciseId,
        target_weight: ex.targetWeight,
        target_reps: ex.targetReps,
        target_sets: ex.targetSets,
        intensity_tag: ex.intensityTag,
      }));
      await supabase.from('exercise_targets').insert(exerciseRecords);

      const setRecords = nextSession.exercises.flatMap((ex) =>
        ex.realizedSets.map((set) => ({
          id: set.id,
          target_id: exerciseRecords.find((rec) => rec.exercise_id === ex.exerciseId)!.id,
          set_number: set.setNumber,
          actual_weight: set.actualWeight,
          actual_reps: set.actualReps,
          rir: set.rir,
          is_completed: set.isCompleted,
        }))
      );
      await supabase.from('set_records').insert(setRecords);

      await supabase
        .from('workout_sessions')
        .update({ is_finished: true })
        .eq('id', session.id);

      console.log("✅ Sync & Auto-Regulation Success!");

    } catch (error) {
      console.error("❌ Gagal sync:", error);
      throw error;
    }
  };

  return { syncAndGenerateNext };
}