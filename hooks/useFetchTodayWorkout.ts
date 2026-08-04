// ==========================================
// src/hooks/useFetchTodayWorkout.ts
// ==========================================
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { WorkoutSession, ExerciseTarget, SetRecord } from '@/types';
import { v4 as uuidv4 } from 'uuid'; // Kita butuh ini untuk generate ID set sementara

// Dummy User ID (Sesuai dengan yang kita insert di SQL sebelumnya)
const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(true);

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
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
        .single();

      // 2. JIKA ADA SESI: Format data dari Supabase agar cocok dengan Zustand Frontend kita
      if (sessionData) {
        const formattedSession: WorkoutSession = {
          id: sessionData.id,
          date: sessionData.date,
          routineName: sessionData.routine_name,
          isFinished: sessionData.is_finished,
          exercises: sessionData.exercise_targets.map((et: any) => ({
            exerciseId: et.exercises.id,
            exerciseName: et.exercises.name,
            equipmentType: et.exercises.equipment_type,
            targetWeight: et.target_weight,
            targetReps: et.target_reps,
            targetSets: et.target_sets,
            intensityTag: et.intensity_tag,
            realizedSets: et.set_records
              .sort((a: any, b: any) => a.set_number - b.set_number)
              .map((sr: any) => ({
                id: sr.id,
                setNumber: sr.set_number,
                actualWeight: sr.actual_weight,
                actualReps: sr.actual_reps,
                isCompleted: sr.is_completed
              }))
          }))
        };
        setIsLoading(false);
        return formattedSession;
      }

      // 3. JIKA TIDAK ADA SESI: Generate Sesi Baru (Simulasi "Push Day")
      // Dalam aplikasi penuh, ini diambil dari tabel template user.
      const newSessionId = crypto.randomUUID();
      
      // Bikin Sesi
      await supabase.from('workout_sessions').insert({
        id: newSessionId,
        user_id: DUMMY_USER_ID,
        routine_name: '🔥 PUSH DAY (Chest & Shoulders)'
      });

      // Bikin Target Latihan
      const ex1_id = crypto.randomUUID();
      const ex2_id = crypto.randomUUID();

      await supabase.from('exercise_targets').insert([
        { 
          id: ex1_id, session_id: newSessionId, exercise_id: '22222222-2222-2222-2222-222222222222', 
          target_weight: 15, target_reps: 12, target_sets: 3 
        },
        { 
          id: ex2_id, session_id: newSessionId, exercise_id: '33333333-3333-3333-3333-333333333333', 
          target_weight: 0, target_reps: 10, target_sets: 2, intensity_tag: "Slow Eccentric (3-sec down)" 
        }
      ]);

      // Bikin Sets kosong untuk latihan 1
      await supabase.from('set_records').insert([
        { target_id: ex1_id, set_number: 1, actual_weight: 15, actual_reps: 12 },
        { target_id: ex1_id, set_number: 2, actual_weight: 15, actual_reps: 12 },
        { target_id: ex1_id, set_number: 3, actual_weight: 15, actual_reps: 12 },
      ]);

      // Bikin Sets kosong untuk latihan 2
      await supabase.from('set_records').insert([
        { target_id: ex2_id, set_number: 1, actual_weight: 0, actual_reps: 10 },
        { target_id: ex2_id, set_number: 2, actual_weight: 0, actual_reps: 10 },
      ]);

      // Karena kita baru create, panggil lagi fungsi ini secara rekursif agar mengambil data yang baru dibuat
      return fetchWorkout();

    } catch (error) {
      console.error("Error fetching workout:", error);
      setIsLoading(false);
      return null;
    }
  }, []);

  return { fetchWorkout, isLoading };
}