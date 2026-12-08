import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { loadLoads, loadOrCreateToday, loadSchedulePrefs, todayStatus } from '@/lib/workout/repository';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import type { WorkoutSession } from '@/types';

export type TodayResult = { kind: 'session'; session: WorkoutSession } | { kind: 'rest' | 'skipped' };

export function useFetchTodayWorkout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const setPlanMeta = useWorkoutStore((s) => s.setPlanMeta);

  /**
   * Sesi hari ini. Di hari istirahat (atau bila hari ini sudah dilewati) TIDAK membuat sesi,
   * kecuali `force` (user menekan "Tetap latihan").
   */
  const fetchWorkout = useCallback(async (opts: { force?: boolean } = {}): Promise<TodayResult | null> => {
    setError(null);
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return null; }
      const prof = await loadLoads(supabase, user.id);
      if (!prof.hasProfile) { router.push('/onboarding'); return null; }
      if (!opts.force) {
        const { days } = await loadSchedulePrefs(supabase, user.id, prof.daysPerWeek);
        const status = await todayStatus(supabase, user.id, days);
        if (status === 'rest' || status === 'skipped') return { kind: status };
      }
      const { session, meta } = await loadOrCreateToday(supabase, user.id);
      setPlanMeta(meta);
      return { kind: 'session', session };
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
