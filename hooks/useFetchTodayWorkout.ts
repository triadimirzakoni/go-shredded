// ==========================================
// src/hooks/useFetchTodayWorkout.ts
// ==========================================
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { generateId } from '@/lib/id';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';

// Dummy User ID (Sesuai dengan yang kita insert di SQL sebelumnya)
const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    setIsLoading(true);
    
    try {
      // 1. Cek apakah ada sesi workout HARI INI yang belum selesai
      const today = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD
      
      const { data: sessionData, error: sessionError } = await supabase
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
        .eq('is_finished', false)
        .gte('date', `${today}T00:00:00Z`)
        .lte('date', `${today}T23:59:59Z`)
        .limit(1)
        .maybeSingle();

      if (sessionError) {
        throw sessionError;
      }

      // 2. JIKA ADA SESI: Format data dari Supabase agar cocok dengan Zustand Frontend kita
      if (sessionData) {
        const formattedSession = formatSupabaseSession(sessionData);
        setIsLoading(false);
        return formattedSession;
      }

      // 3. JIKA TIDAK ADA SESI: Generate sesi baru dengan rotasi Push/Pull/Legs
      const { data: lastFinishedSession, error: lastFinishedError } = await supabase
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
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastFinishedError) {
        throw lastFinishedError;
      }

      const nextSessionType = lastFinishedSession
        ? getNextSessionType(getSessionTypeFromRoutineName(lastFinishedSession.routine_name))
        : 'Push';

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
      const nextSession = buildWorkoutSession(nextSessionType, new Date().toISOString(), previousSession);

      await supabase.from('workout_sessions').insert({
        id: nextSession.id,
        user_id: DUMMY_USER_ID,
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
          is_completed: set.isCompleted,
        }))
      );

      await supabase.from('set_records').insert(setRecords);

      setIsLoading(false);
      return nextSession;

    } catch (error) {
      console.error("Error fetching workout:", error);
      setError('Gagal mengakses data workout. Coba refresh halaman.');
      setIsLoading(false);
      return null;
    }
  }, []);

  return { fetchWorkout, isLoading, error };
}