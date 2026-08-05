import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { generateId } from '@/lib/id';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';

const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    setIsLoading(true);
    
    try {
      const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', DUMMY_USER_ID).single();

      const today = new Date().toISOString().split('T')[0];

      // 1. CEK DULU: Apakah hari ini sudah ada sesi (baik yang belum selesai ATAUPUN yang sudah selesai)?
      const { data: todaySession, error: sessionError } = await supabase
        .from('workout_sessions')
        .select(`id, date, routine_name, is_finished, ai_score, recovery_hours_needed, ai_highlights, ai_feedback, exercise_targets (id, target_weight, target_reps, target_sets, intensity_tag, exercises (id, name, equipment_type), set_records (id, set_number, actual_weight, actual_reps, is_completed))`)
        .eq('user_id', DUMMY_USER_ID)
        .gte('date', `${today}T00:00:00Z`)
        .lte('date', `${today}T23:59:59Z`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sessionError) throw sessionError;

      // JIKA HARI INI SUDAH ADA SESI (Baik lagi jalan atau sudah beres)
      if (todaySession) {
        setIsLoading(false);
        return formatSupabaseSession(todaySession);
      }

      // 2. JIKA HARI INI KOSONG (Belum olahraga sama sekali hari ini): Baru generate sesi baru.
      const { data: lastFinishedSession } = await supabase
        .from('workout_sessions')
        .select(`routine_name`)
        .eq('user_id', DUMMY_USER_ID)
        .eq('is_finished', true)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextSessionType = lastFinishedSession
        ? getNextSessionType(getSessionTypeFromRoutineName(lastFinishedSession.routine_name))
        : 'Push';

      const { data: lastSameTypeSession } = await supabase
        .from('workout_sessions')
        .select(`id, date, routine_name, is_finished, exercise_targets (id, target_weight, target_reps, target_sets, intensity_tag, exercises (id, name, equipment_type), set_records (id, set_number, actual_weight, actual_reps, is_completed))`)
        .eq('user_id', DUMMY_USER_ID)
        .eq('is_finished', true)
        .ilike('routine_name', `%${nextSessionType}%`)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const previousSession = lastSameTypeSession ? formatSupabaseSession(lastSameTypeSession) : undefined;
      const nextSession = buildWorkoutSession(nextSessionType, new Date().toISOString(), previousSession, profile);

      await supabase.from('workout_sessions').insert({
        id: nextSession.id, user_id: DUMMY_USER_ID, date: nextSession.date, routine_name: nextSession.routineName, is_finished: false,
      });

      const exerciseRecords = nextSession.exercises.map((ex) => ({
        id: generateId(), session_id: nextSession.id, exercise_id: ex.exerciseId, target_weight: ex.targetWeight, target_reps: ex.targetReps, target_sets: ex.targetSets, intensity_tag: ex.intensityTag,
      }));
      await supabase.from('exercise_targets').insert(exerciseRecords);

      const setRecords = nextSession.exercises.flatMap((ex) =>
        ex.realizedSets.map((set) => ({
          id: set.id, target_id: exerciseRecords.find((rec) => rec.exercise_id === ex.exerciseId)!.id, set_number: set.setNumber, actual_weight: set.actualWeight, actual_reps: set.actualReps, is_completed: set.isCompleted,
        }))
      );
      await supabase.from('set_records').insert(setRecords);

      setIsLoading(false);
      return nextSession;

    } catch (error) {
      setError('Gagal mengakses data.');
      setIsLoading(false);
      return null;
    }
  }, []);

  return { fetchWorkout, isLoading, error };
}