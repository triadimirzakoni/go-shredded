import { useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { currentUser, invalidateDays } from '@/lib/workout/clientData';
import { applyReadiness, finishSession, saveProgress } from '@/lib/workout/repository';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import type { Readiness, WorkoutSession } from '@/types';

/** Autosave 1.5 dtk setelah perubahan terakhir, supaya refresh/tab mati tidak menghilangkan set. */
export function useAutosave() {
  const session = useWorkoutStore((s) => s.currentSession);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!session || session.isFinished) return;
    if (!session.exercises.some((e) => e.realizedSets.some((x) => x.isCompleted || x.actualReps > 0))) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { saveProgress(supabase, session).catch((e) => console.warn('autosave gagal', e)); }, 1500);
    return () => clearTimeout(timer.current);
  }, [session]);
}

export function useSyncRealization() {
  const finish = useCallback(async (s: WorkoutSession) => {
    await finishSession(supabase, s); // sesi berikutnya dibuat lazy saat dibuka, bukan dipra-buat +3 hari
    invalidateDays(); // strip minggu & streak harus melihat sesi yang baru selesai
  }, []);

  const submitReadiness = useCallback(async (s: WorkoutSession, r: Readiness) => {
    const user = await currentUser();
    if (!user) throw new Error('Sesi login habis.');
    return applyReadiness(supabase, user.id, s, r);
  }, []);

  return { finish, submitReadiness };
}
