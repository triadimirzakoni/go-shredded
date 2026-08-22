import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { generateId } from '@/lib/id';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';
import { useRouter } from 'next/navigation';

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    setIsLoading(true);
    
    try {
      // 🟢 1. Ambil Auth User Asli
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return null;
      }

      // Ambil Profil (untuk limit berat dumbbell)
      const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();

      const today = new Date().toISOString().split('T')[0];

      // 🟢 2. Cek Sesi Hari Ini (Termasuk memanggil rir dari DB)
      const { data: todaySession, error: sessionError } = await supabase
        .from('workout_sessions')
        .select(`id, date, routine_name, is_finished, ai_score, recovery_hours_needed, ai_highlights, ai_feedback, exercise_targets (id, target_weight, target_reps, target_sets, intensity_tag, exercises (id, name, equipment_type), set_records (id, set_number, actual_weight, actual_reps, rir, is_completed))`)
        .eq('user_id', user.id)
        .gte('date', `${today}T00:00:00Z`)
        .lte('date', `${today}T23:59:59Z`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sessionError) throw sessionError;

      if (todaySession) {
        setIsLoading(false);
        return formatSupabaseSession(todaySession);
      }

      // 🟢 3. Jika kosong, Generate Sesi Baru
      const { data: lastFinishedSession } = await supabase
        .from('workout_sessions')
        .select(`routine_name`)
        .eq('user_id', user.id)
        .eq('is_finished', true)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextSessionType = lastFinishedSession
        ? getNextSessionType(getSessionTypeFromRoutineName(lastFinishedSession.routine_name))
        : 'Push';

      const { data: lastSameTypeSession } = await supabase
        .from('workout_sessions')
        .select(`id, date, routine_name, is_finished, exercise_targets (id, target_weight, target_reps, target_sets, intensity_tag, exercises (id, name, equipment_type), set_records (id, set_number, actual_weight, actual_reps, rir, is_completed))`)
        .eq('user_id', user.id)
        .eq('is_finished', true)
        .ilike('routine_name', `%${nextSessionType}%`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const previousSession = lastSameTypeSession ? formatSupabaseSession(lastSameTypeSession) : undefined;
      const nextSession = buildWorkoutSession(nextSessionType, new Date().toISOString(), previousSession, profile);

      await supabase.from('workout_sessions').insert({
        id: nextSession.id, user_id: user.id, date: nextSession.date, routine_name: nextSession.routineName, is_finished: false,
      });

      const exerciseRecords = nextSession.exercises.map((ex) => ({
        id: generateId(), session_id: nextSession.id, exercise_id: ex.exerciseId, target_weight: ex.targetWeight, target_reps: ex.targetReps, target_sets: ex.targetSets, intensity_tag: ex.intensityTag,
      }));
      await supabase.from('exercise_targets').insert(exerciseRecords);

      const setRecords = nextSession.exercises.flatMap((ex) =>
        ex.realizedSets.map((set) => ({
          id: set.id, target_id: exerciseRecords.find((rec) => rec.exercise_id === ex.exerciseId)!.id, set_number: set.setNumber, actual_weight: set.actualWeight, actual_reps: set.actualReps, rir: set.rir, is_completed: set.isCompleted,
        }))
      );
      await supabase.from('set_records').insert(setRecords);

      setIsLoading(false);
      return nextSession;

    } catch (error) {
      setError('Gagal mengakses data. Pastikan kamu sudah login.');
      setIsLoading(false);
      return null;
    }
  }, [router]);

  return { fetchWorkout, isLoading, error };
}