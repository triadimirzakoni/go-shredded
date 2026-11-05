import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { loadLoads, loadOrCreateToday } from '@/lib/workout/repository';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import type { WorkoutSession } from '@/types';

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const setPlanMeta = useWorkoutStore((s) => s.setPlanMeta);

  const fetchWorkout = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return null; }
      const { hasProfile } = await loadLoads(supabase, user.id);
      if (!hasProfile) { router.push('/onboarding'); return null; }
      const { session, meta } = await loadOrCreateToday(supabase, user.id);
      setPlanMeta(meta);
      return session;
    } catch (e: any) {
      console.error(e);
      setError(`Gagal memuat latihan: ${e?.message ?? 'cek koneksi / login'}`);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [router, setPlanMeta]);

  return { fetchWorkout, isLoading, error };
}
