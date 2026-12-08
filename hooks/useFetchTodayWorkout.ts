import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { loadOrCreateToday } from '@/lib/workout/repository';
import { currentUser, dayRecords, profileBundle } from '@/lib/workout/clientData';
import { todayStatusFrom } from '@/lib/workout/schedule';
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
   * Profil, jadwal, dan riwayat hari diambil paralel dan dibagi dengan strip minggu (useSchedule).
   */
  const fetchWorkout = useCallback(async (opts: { force?: boolean } = {}): Promise<TodayResult | null> => {
    setError(null);
    setIsLoading(true);
    try {
      const user = await currentUser();
      if (!user) { router.push('/login'); return null; }
      const [{ prof, prefs }, records] = await Promise.all([profileBundle(user.id), dayRecords(user.id)]);
      if (!prof.hasProfile) { router.push('/onboarding'); return null; }
      if (!opts.force) {
        const status = todayStatusFrom(records, prefs.days, new Date());
        if (status === 'rest' || status === 'skipped') return { kind: status };
      }
      const { session, meta } = await loadOrCreateToday(supabase, user.id, new Date(), { prof, prefs });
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
