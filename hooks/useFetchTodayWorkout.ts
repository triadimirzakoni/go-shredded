// src/hooks/useFetchTodayWorkout.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { generateId } from '@/lib/id';
import { buildWorkoutSession, formatSupabaseSession, getNextSessionType, getSessionTypeFromRoutineName } from '@/lib/session';
import { useRouter } from 'next/navigation'; // TAMBAHKAN INI

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter(); // TAMBAHKAN INI

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    setIsLoading(true);
    
    try {
      // 🟢 1. AMBIL DATA USER YANG SEDANG LOGIN
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      // Jika tidak ada user (belum login), lempar ke halaman Login
      if (authError || !user) {
        router.push('/login');
        return null;
      }
      
      const REAL_USER_ID = user.id; // Ganti nama variabelnya agar tidak bingung

      // 2. PASTIKAN PROFILE ADA DULU
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', REAL_USER_ID)
        .single();
      if (profileError) {
        throw new Error(`Profile Error: ${profileError.message}`);
      }

      // 2. PERBAIKAN TIMEZONE (Cari sesi yang dibuat di HARI LOKAL ini)
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      // Cek sesi hari ini
      const { data: todaySession, error: sessionError } = await supabase
        .from('workout_sessions')
        .select(`id, date, routine_name, is_finished, ai_score, recovery_hours_needed, ai_highlights, ai_feedback, exercise_targets (id, target_weight, target_reps, target_sets, intensity_tag, exercises (id, name, equipment_type), set_records (id, set_number, actual_weight, actual_reps, is_completed))`)
        .eq('user_id', REAL_USER_ID)
        .gte('date', startOfDay.toISOString())
        .lte('date', endOfDay.toISOString())
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sessionError) throw new Error(`Fetch Session Error: ${sessionError.message}`);

      // Jika ada sesi, return
      if (todaySession) {
        setIsLoading(false);
        return formatSupabaseSession(todaySession);
      }

      // 3. JIKA KOSONG: Generate Baru
      const { data: lastFinishedSession } = await supabase
        .from('workout_sessions')
        .select(`routine_name`)
        .eq('user_id', REAL_USER_ID)
        .eq('is_finished', true)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextSessionType = lastFinishedSession
        ? getNextSessionType(getSessionTypeFromRoutineName(lastFinishedSession.routine_name))
        : 'Push';

      // ... (Proses generate next target)
      const nextSession = buildWorkoutSession(nextSessionType, new Date().toISOString(), undefined, profile);

      // 4. INSERT KE DB (Harusnya pakai RPC/Transaction, tapi untuk sekarang pastikan tidak error)
      const { error: insertSessionError } = await supabase.from('workout_sessions').insert({
        id: nextSession.id, user_id: REAL_USER_ID, date: nextSession.date, routine_name: nextSession.routineName, is_finished: false,
      });
      if (insertSessionError) throw new Error(`Insert Session Error: ${insertSessionError.message}`);

      const exerciseRecords = nextSession.exercises.map((ex) => ({
        id: generateId(), session_id: nextSession.id, exercise_id: ex.exerciseId, target_weight: ex.targetWeight, target_reps: ex.targetReps, target_sets: ex.targetSets, intensity_tag: ex.intensityTag,
      }));
      const { error: insertTargetsError } = await supabase.from('exercise_targets').insert(exerciseRecords);
      if (insertTargetsError) throw new Error(`Insert Targets Error: ${insertTargetsError.message}`);

      const setRecords = nextSession.exercises.flatMap((ex) =>
        ex.realizedSets.map((set) => ({
          id: set.id, target_id: exerciseRecords.find((rec) => rec.exercise_id === ex.exerciseId)!.id, set_number: set.setNumber, actual_weight: set.actualWeight, actual_reps: set.actualReps, is_completed: set.isCompleted,
        }))
      );
      const { error: insertSetsError } = await supabase.from('set_records').insert(setRecords);
      if (insertSetsError) throw new Error(`Insert Sets Error: ${insertSetsError.message}`);

      setIsLoading(false);
      return nextSession;

    } catch (error: any) {
      console.error("🔥 FETCH ERROR DETAIL:", error);
      // Sekarang UI akan menampilkan alasan error aslinya (misal: "Profile Error: row not found")
      setError(error.message || 'Gagal mengakses data.'); 
      setIsLoading(false);
      return null;
    }
  }, []);

  return { fetchWorkout, isLoading, error };
}